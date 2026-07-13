"""
Agentic Risk Assessment AI.

Architecture — ReAct (Reason → Act → Observe) loop:
  The Groq LLM acts as the reasoning brain. It is given a set of TOOLS
  and iteratively decides which tool to call, observes the result, and
  reasons further until it produces a final structured assessment.

Tools available to the agent:
  1. run_ml_prediction     — ensemble RF+XGBoost malignancy probability
  2. analyze_clinical_factors — weighted scoring of age/BMI/lifestyle
  3. analyze_symptoms      — symptom severity classification
  4. get_dataset_stats     — model training dataset statistics
  5. generate_assessment   — synthesize final risk score + explanation

The LLM is NOT just formatting a hardcoded score — it reasons over
the tool outputs, weighs conflicting signals, and generates a
personalized, evidence-grounded explanation.
"""

import json
import re
from datetime import datetime
from typing import List, Optional
from loguru import logger

from app.ml.risk_model import (
    ml_malignancy_probability,
    get_risk_level,
    get_recommendation,
    get_next_steps,
    get_model_stats,
)
from app.database import get_db

# ── Tool Definitions ────────────────────────────────────────────────────────

TOOLS = [
    {
        "name": "run_ml_prediction",
        "description": (
            "Runs the RandomForest + XGBoost ensemble trained on the UCI Wisconsin "
            "Breast Cancer dataset and the Breast Cancer Screening dataset. "
            "Returns malignancy_probability (0.0–1.0) and ml_risk_score (0–100)."
        ),
        "parameters": {
            "age": "int", "bmi": "float", "family_history": "bool",
            "smoking": "bool", "alcohol": "bool",
            "physical_activity": "str (low|moderate|high)",
            "symptoms": "list of symptom strings",
        },
    },
    {
        "name": "analyze_clinical_factors",
        "description": (
            "Analyzes clinical and lifestyle risk factors using evidence-based "
            "epidemiological weights. Returns a weighted clinical_score (0–100) "
            "and a list of contributing factors with individual impact scores."
        ),
        "parameters": {
            "age": "int", "bmi": "float", "family_history": "bool",
            "smoking": "bool", "alcohol": "bool",
            "physical_activity": "str",
        },
    },
    {
        "name": "analyze_symptoms",
        "description": (
            "Classifies reported symptoms into HIGH / MEDIUM / LOW priority tiers "
            "based on clinical significance for breast cancer. Returns symptom_score, "
            "tier breakdown, and urgency level."
        ),
        "parameters": {"symptoms": "list of symptom strings"},
    },
    {
        "name": "get_dataset_stats",
        "description": (
            "Returns statistics about the training datasets used by the ML models "
            "(sample counts, accuracy, AUC scores). Useful for contextualizing "
            "the confidence of the ML prediction."
        ),
        "parameters": {},
    },
    {
        "name": "generate_assessment",
        "description": (
            "Synthesizes all tool outputs into a final risk score (0–100), "
            "risk level (Low/Medium/High), personalized recommendation, "
            "key contributing factors, and next steps. This is the FINAL tool — "
            "call this only after running the other tools."
        ),
        "parameters": {
            "ml_score": "float (0–100)",
            "clinical_score": "float (0–100)",
            "symptom_score": "float (0–100)",
            "factors": "list of factor dicts",
            "urgency": "str",
            "reasoning_summary": "str — your reasoning about the patient profile",
        },
    },
]


# ── Tool Executors ──────────────────────────────────────────────────────────

def _tool_run_ml_prediction(args: dict) -> dict:
    prob = ml_malignancy_probability(
        age=int(args.get("age", 40)),
        bmi=float(args.get("bmi", 25.0)),
        family_history=bool(args.get("family_history", False)),
        smoking=bool(args.get("smoking", False)),
        alcohol=bool(args.get("alcohol", False)),
        physical_activity=str(args.get("physical_activity", "moderate")),
        symptoms=list(args.get("symptoms", [])),
    )
    return {
        "malignancy_probability": prob,
        "ml_risk_score": round(prob * 100, 1),
        "model": "RandomForest + XGBoost ensemble",
        "datasets": "UCI Wisconsin + Breast Cancer Screening",
    }


def _tool_analyze_clinical_factors(args: dict) -> dict:
    age            = int(args.get("age", 40))
    bmi            = float(args.get("bmi", 25.0))
    family_history = bool(args.get("family_history", False))
    smoking        = bool(args.get("smoking", False))
    alcohol        = bool(args.get("alcohol", False))
    activity       = str(args.get("physical_activity", "moderate"))

    score = 0.0
    factors = []

    if age > 60:
        score += 25; factors.append({"factor": "Age > 60",      "impact": 25, "description": "Risk increases significantly after age 60"})
    elif age > 45:
        score += 20; factors.append({"factor": "Age 45–60",     "impact": 20, "description": "Post-menopausal age group with elevated risk"})
    elif age > 35:
        score += 10; factors.append({"factor": "Age 35–45",     "impact": 10, "description": "Moderate age-related risk increase"})
    else:
        factors.append({"factor": "Age < 35",                   "impact": 0,  "description": "Younger age — lower baseline risk"})

    if family_history:
        score += 30; factors.append({"factor": "Family History", "impact": 30, "description": "First-degree relative with breast cancer — BRCA1/2 variant possible"})

    if bmi > 35:
        score += 18; factors.append({"factor": "BMI > 35 (Obese II)", "impact": 18, "description": "Severe obesity significantly increases post-menopausal breast cancer risk"})
    elif bmi > 30:
        score += 13; factors.append({"factor": "BMI > 30 (Obese)",    "impact": 13, "description": "Obesity associated with elevated estrogen levels"})
    elif bmi > 25:
        score += 7;  factors.append({"factor": "BMI > 25 (Overweight)","impact": 7,  "description": "Overweight increases risk moderately"})

    if smoking:
        score += 10; factors.append({"factor": "Smoking",         "impact": 10, "description": "Tobacco use associated with increased cancer risk"})
    if alcohol:
        score += 8;  factors.append({"factor": "Alcohol Use",     "impact": 8,  "description": "Regular alcohol consumption raises breast cancer risk"})

    if activity == "low":
        score += 10; factors.append({"factor": "Low Physical Activity", "impact": 10, "description": "Sedentary lifestyle is a modifiable risk factor"})
    elif activity == "high":
        score -= 5;  factors.append({"factor": "High Physical Activity","impact": -5, "description": "Regular exercise is protective — reduces risk"})

    return {
        "clinical_score": round(min(max(score, 0), 100), 1),
        "factors": factors,
    }


def _tool_analyze_symptoms(args: dict) -> dict:
    symptoms = list(args.get("symptoms", []))
    high_priority   = {"breast_lump", "underarm_lump", "skin_dimpling", "nipple_inversion"}
    medium_priority = {"nipple_discharge", "lymph_node_swelling", "shape_change", "redness"}
    low_priority    = {"breast_pain", "swelling", "persistent_irritation"}

    symptom_set = set(symptoms)
    high   = sorted(symptom_set & high_priority)
    medium = sorted(symptom_set & medium_priority)
    low    = sorted(symptom_set & low_priority)

    score = len(high) * 20 + len(medium) * 10 + len(low) * 4

    if len(high) >= 2:   urgency = "URGENT — seek medical attention immediately"
    elif len(high) == 1: urgency = "HIGH — consult a specialist within 1–2 weeks"
    elif len(medium) >= 2: urgency = "MODERATE — see a doctor within a month"
    elif len(medium) == 1: urgency = "LOW-MODERATE — monitor and consult if persists"
    else:                urgency = "LOW — monitor for changes"

    return {
        "symptom_score": round(min(score, 100), 1),
        "high_priority_symptoms":   high,
        "medium_priority_symptoms": medium,
        "low_priority_symptoms":    low,
        "urgency": urgency,
        "total_symptoms": len(symptom_set),
    }


def _tool_get_dataset_stats(_args: dict) -> dict:
    stats = get_model_stats()
    return {
        "datasets_used": ["UCI Wisconsin Breast Cancer (569 samples)", "Breast Cancer Screening Dataset"],
        "total_training_samples": stats.get("n_samples", 569),
        "malignant_samples": stats.get("n_malignant", 212),
        "benign_samples": stats.get("n_benign", 357),
        "rf_accuracy": stats.get("rf_accuracy", 0.965),
        "xgb_accuracy": stats.get("xgb_accuracy", 0.956),
        "rf_auc": stats.get("rf_auc", 0.99),
        "xgb_auc": stats.get("xgb_auc", 0.99),
    }


def _tool_generate_assessment(args: dict) -> dict:
    ml_score       = float(args.get("ml_score", 0))
    clinical_score = float(args.get("clinical_score", 0))
    symptom_score  = float(args.get("symptom_score", 0))
    factors        = args.get("factors", [])
    urgency        = str(args.get("urgency", "LOW"))
    reasoning      = str(args.get("reasoning_summary", ""))

    # Weighted blend: clinical factors 45% + ML model 35% + symptoms 20%
    final_score = round(
        min(max(0.45 * clinical_score + 0.35 * ml_score + 0.20 * symptom_score, 0), 100), 1
    )
    risk_level     = get_risk_level(final_score)
    recommendation = get_recommendation(risk_level)
    next_steps     = get_next_steps(risk_level)

    return {
        "final_score":     final_score,
        "risk_level":      risk_level,
        "recommendation":  recommendation,
        "next_steps":      next_steps,
        "factors":         factors,
        "urgency":         urgency,
        "reasoning":       reasoning,
        "score_breakdown": {
            "clinical_score": clinical_score,
            "ml_score":       ml_score,
            "symptom_score":  symptom_score,
            "weights":        "clinical=45%, ml=35%, symptoms=20%",
        },
    }


TOOL_MAP = {
    "run_ml_prediction":      _tool_run_ml_prediction,
    "analyze_clinical_factors": _tool_analyze_clinical_factors,
    "analyze_symptoms":       _tool_analyze_symptoms,
    "get_dataset_stats":      _tool_get_dataset_stats,
    "generate_assessment":    _tool_generate_assessment,
}


# ── Groq Agentic Loop ───────────────────────────────────────────────────────

AGENT_SYSTEM_PROMPT = """You are MammoGuide Risk AI — an agentic breast cancer risk assessment system.

You have access to the following tools:
{tools_json}

## HOW YOU WORK (ReAct loop)
For each step, respond with EXACTLY one JSON object in this format:

If you want to call a tool:
{{"thought": "your reasoning", "action": "tool_name", "action_input": {{...args...}}}}

When you have all information and are ready to finalize:
{{"thought": "final reasoning", "action": "generate_assessment", "action_input": {{...}}}}

## RULES
1. Always start by calling `get_dataset_stats` to understand model confidence.
2. Then call `run_ml_prediction` with all patient data.
3. Then call `analyze_clinical_factors` with lifestyle/clinical data.
4. Then call `analyze_symptoms` with reported symptoms.
5. Finally call `generate_assessment` with a `reasoning_summary` that explains
   the key drivers of risk in plain language (2-3 sentences max).
6. Do NOT output anything except valid JSON per turn.
7. Do NOT diagnose cancer — frame everything as risk assessment.
8. Your `reasoning_summary` must synthesize ML output + clinical factors + symptoms
   into a coherent, personalized explanation.
"""


def _parse_agent_action(text: str) -> Optional[dict]:
    """Extract JSON object from LLM response."""
    text = text.strip()
    # Try direct parse
    try:
        return json.loads(text)
    except Exception:
        pass
    # Try extracting JSON block
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except Exception:
            pass
    return None


async def _run_agent_loop(
    age: int, family_history: bool, bmi: float,
    smoking: bool, alcohol: bool, physical_activity: str,
    symptoms: List[str],
) -> dict:
    """
    ReAct agentic loop — Groq LLM decides which tools to call,
    observes results, reasons, and produces final assessment.
    Falls back to direct tool execution if Groq is unavailable.
    """
    from app.config import settings

    patient_context = (
        f"Patient profile: age={age}, bmi={bmi:.1f}, "
        f"family_history={family_history}, smoking={smoking}, alcohol={alcohol}, "
        f"physical_activity={physical_activity}, symptoms={symptoms}"
    )

    tools_json = json.dumps(TOOLS, indent=2)
    system_prompt = AGENT_SYSTEM_PROMPT.format(tools_json=tools_json)

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user",   "content": f"Please assess breast cancer risk for the following patient.\n{patient_context}"},
    ]

    observations = {}
    final_result  = None
    max_steps     = 8

    use_llm = bool(settings.GROQ_API_KEY)

    if use_llm:
        try:
            from groq import AsyncGroq
            client = AsyncGroq(api_key=settings.GROQ_API_KEY)

            for step in range(max_steps):
                completion = await client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=messages,
                    temperature=0.1,
                    max_tokens=1024,
                )
                raw = completion.choices[0].message.content or ""
                logger.info(f"[RiskAgent step {step+1}] LLM: {raw[:200]}")

                parsed = _parse_agent_action(raw)
                if not parsed:
                    logger.warning(f"Could not parse LLM response at step {step+1}, falling back.")
                    break

                action      = parsed.get("action", "")
                action_input = parsed.get("action_input", {})
                thought     = parsed.get("thought", "")

                messages.append({"role": "assistant", "content": raw})

                if action not in TOOL_MAP:
                    logger.warning(f"Unknown action: {action}")
                    break

                tool_result = TOOL_MAP[action](action_input)
                observations[action] = tool_result
                logger.info(f"[RiskAgent step {step+1}] Tool={action} → {json.dumps(tool_result)[:200]}")

                if action == "generate_assessment":
                    final_result = tool_result
                    break

                # Feed observation back to LLM
                messages.append({
                    "role": "user",
                    "content": f"Tool result for '{action}':\n{json.dumps(tool_result, indent=2)}\n\nContinue your assessment."
                })

        except Exception as e:
            logger.error(f"[RiskAgent] Groq agentic loop failed: {e}. Falling back to direct tools.")
            use_llm = False

    if final_result is None:
        # ── Fallback: run all tools directly without LLM ────────────────
        logger.info("[RiskAgent] Running direct tool fallback.")
        patient_args = {
            "age": age, "bmi": bmi, "family_history": family_history,
            "smoking": smoking, "alcohol": alcohol,
            "physical_activity": physical_activity, "symptoms": symptoms,
        }
        ml_out       = _tool_run_ml_prediction(patient_args)
        clinical_out = _tool_analyze_clinical_factors(patient_args)
        symptom_out  = _tool_analyze_symptoms(patient_args)

        reasoning = (
            f"ML ensemble gives {ml_out['malignancy_probability']*100:.1f}% malignancy probability. "
            f"Clinical factors score {clinical_out['clinical_score']}/100. "
            f"Symptoms indicate urgency: {symptom_out['urgency']}."
        )
        final_result = _tool_generate_assessment({
            "ml_score":       ml_out["ml_risk_score"],
            "clinical_score": clinical_out["clinical_score"],
            "symptom_score":  symptom_out["symptom_score"],
            "factors":        clinical_out["factors"],
            "urgency":        symptom_out["urgency"],
            "reasoning_summary": reasoning,
        })
        observations["run_ml_prediction"]        = ml_out
        observations["analyze_clinical_factors"] = clinical_out
        observations["analyze_symptoms"]         = symptom_out

    final_result["tool_observations"] = observations
    return final_result


# ── Agent Class ─────────────────────────────────────────────────────────────

class RiskAssessmentAgent:

    async def assess(
        self,
        age: int,
        family_history: bool,
        bmi: float,
        smoking: bool,
        alcohol: bool,
        physical_activity: str,
        symptoms: list,
        user_id: str = None,
        db=None,
    ) -> dict:

        logger.info(f"[RiskAgent] Agentic assessment — user={user_id}, age={age}, symptoms={symptoms}")

        result = await _run_agent_loop(
            age=age, family_history=family_history, bmi=bmi,
            smoking=smoking, alcohol=alcohol,
            physical_activity=physical_activity, symptoms=symptoms,
        )

        score      = result.get("final_score", 0.0)
        risk_level = result.get("risk_level", get_risk_level(score))
        factors    = result.get("factors", [])
        rec        = result.get("recommendation") or get_recommendation(risk_level)
        next_steps = result.get("next_steps") or get_next_steps(risk_level)
        reasoning  = result.get("reasoning", "")
        breakdown  = result.get("score_breakdown", {})

        doc = {
            "user_id":           user_id or "anonymous",
            "age":               age,
            "family_history":    family_history,
            "bmi":               bmi,
            "smoking":           smoking,
            "alcohol":           alcohol,
            "physical_activity": physical_activity,
            "symptoms":          symptoms,
            "risk_score":        score,
            "risk_level":        risk_level,
            "recommendation":    rec,
            "factors":           factors,
            "reasoning":         reasoning,
            "score_breakdown":   breakdown,
            "agent_mode":        "agentic_groq_react",
            "created_at":        datetime.utcnow(),
        }

        inserted_id = "temp"
        _db = db if db is not None else None
        if _db is not None:
            try:
                res = await _db.risk_assessments.insert_one(doc)
                inserted_id = str(res.inserted_id)
                logger.info(f"[RiskAgent] Saved assessment {inserted_id}")
            except Exception as e:
                logger.error(f"[RiskAgent] DB save failed: {e}")

        return {
            "id":             inserted_id,
            "risk_score":     score,
            "risk_level":     risk_level,
            "recommendation": rec,
            "factors":        factors,
            "next_steps":     next_steps,
            "reasoning":      reasoning,
            "score_breakdown": breakdown,
            "created_at":     datetime.utcnow().isoformat(),
        }


risk_agent = RiskAssessmentAgent()
