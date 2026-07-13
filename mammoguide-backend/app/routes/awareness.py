from fastapi import APIRouter, Query
from typing import Optional

router = APIRouter(prefix="/api", tags=["Symptoms & Awareness"])

SYMPTOMS = [
    {"id": "breast_lump", "name": "Breast Lump", "severity": "high", "emoji": "🔴",
     "description": "A new lump or mass in the breast tissue, the most common sign of breast cancer.",
     "recommendation": "Consult a doctor immediately for clinical evaluation and imaging."},
    {"id": "underarm_lump", "name": "Underarm Lump", "severity": "high", "emoji": "🔴",
     "description": "Swollen lymph nodes or lumps in the underarm (axillary) area.",
     "recommendation": "Seek immediate medical evaluation – may indicate lymph node involvement."},
    {"id": "breast_pain", "name": "Breast Pain", "severity": "medium", "emoji": "🟡",
     "description": "Persistent, unexplained pain in the breast or chest area not related to menstrual cycle.",
     "recommendation": "Monitor for 2–3 weeks. If persistent, schedule a clinical breast exam."},
    {"id": "shape_change", "name": "Change in Breast Shape", "severity": "medium", "emoji": "🟡",
     "description": "Noticeable change in the shape or contour of one or both breasts.",
     "recommendation": "Report to a healthcare provider if persistent for more than 2 weeks."},
    {"id": "skin_dimpling", "name": "Skin Dimpling", "severity": "high", "emoji": "🔴",
     "description": "Skin that looks puckered, dimpled, or resembles an orange peel (peau d'orange).",
     "recommendation": "Requires urgent clinical evaluation – may indicate inflammatory breast cancer."},
    {"id": "nipple_discharge", "name": "Nipple Discharge", "severity": "medium", "emoji": "🟡",
     "description": "Fluid leaking from the nipple, especially if bloody or clear and spontaneous.",
     "recommendation": "Bloody or spontaneous discharge requires immediate medical evaluation."},
    {"id": "redness", "name": "Redness / Warmth", "severity": "medium", "emoji": "🟡",
     "description": "Redness, warmth, or thickening of the breast skin without obvious infection.",
     "recommendation": "Consult a doctor if redness persists without infection."},
    {"id": "swelling", "name": "Swelling", "severity": "medium", "emoji": "🟡",
     "description": "Swelling of all or part of a breast, even without a distinct lump.",
     "recommendation": "Monitor for a week. If persistent or worsening, see a doctor."},
    {"id": "lymph_node_swelling", "name": "Swollen Lymph Nodes", "severity": "medium", "emoji": "🟡",
     "description": "Swollen lymph nodes near the breast, armpit, or collar bone.",
     "recommendation": "Persistent swelling for more than 2 weeks should be medically evaluated."},
    {"id": "nipple_inversion", "name": "Nipple Inversion", "severity": "high", "emoji": "🔴",
     "description": "Nipple turning inward or retracting when it was not previously inverted.",
     "recommendation": "Requires prompt medical evaluation to rule out underlying mass."},
    {"id": "bloody_discharge", "name": "Bloody Nipple Discharge", "severity": "high", "emoji": "🔴",
     "description": "Blood-stained or dark discharge from the nipple without breastfeeding.",
     "recommendation": "Seek immediate medical attention – high-priority warning sign."},
    {"id": "irritation", "name": "Persistent Breast Irritation", "severity": "low", "emoji": "🟢",
     "description": "Persistent mild skin irritation or eczema-like changes on the breast skin.",
     "recommendation": "If not responding to standard treatment, consult a dermatologist or oncologist."},
]

PROCEDURES = [
    {"id": "self_exam", "name": "Breast Self Examination", "emoji": "🤲",
     "recommended_age": "20+ years", "frequency": "Monthly",
     "description": "A monthly self-check performed at home to detect unusual changes in breast tissue.",
     "steps": ["Stand in front of a mirror with shoulders straight", "Look for size, shape, or symmetry changes", "Raise arms and repeat visual inspection", "Lie down and use finger pads in circular motion", "Cover entire breast area and armpit", "Check nipple for discharge"],
     "video_url": "/videos/self-exam"},
    {"id": "clinical_exam", "name": "Clinical Breast Examination", "emoji": "🩺",
     "recommended_age": "25–39 years", "frequency": "Every 1–3 years",
     "description": "A physical breast examination conducted by a trained healthcare professional.",
     "steps": ["Schedule appointment with gynecologist", "Remove clothing from waist up", "Doctor visually inspects both breasts", "Palpation of all four breast quadrants", "Lymph node check under arms and neck", "Discussion of findings and next steps"],
     "video_url": "/videos/clinical-exam"},
    {"id": "mammography", "name": "Mammography", "emoji": "📡",
     "recommended_age": "40+ years", "frequency": "Annually",
     "description": "A low-dose X-ray imaging study of the breast to detect early-stage cancer.",
     "steps": ["Avoid deodorant/perfume on exam day", "Stand in front of X-ray machine", "Technologist positions breast on platform", "Breast is compressed by paddle for clarity", "Two images taken per breast", "Radiologist analyzes and reports results"],
     "video_url": "/videos/mammography"},
    {"id": "ultrasound", "name": "Ultrasound", "emoji": "🔊",
     "recommended_age": "All ages (as needed)", "frequency": "When recommended",
     "description": "Sound wave imaging used to evaluate breast masses and differentiate cysts from solid tumors.",
     "steps": ["No special preparation needed", "Lie on exam table, expose breast area", "Gel applied to skin for transmission", "Transducer moved over breast", "Real-time images viewed on monitor", "Procedure takes 15–30 minutes"],
     "video_url": "/videos/ultrasound"},
    {"id": "mri", "name": "Breast MRI", "emoji": "🧲",
     "recommended_age": "30+ high-risk women", "frequency": "Annually (high risk)",
     "description": "Magnetic resonance imaging for detailed breast tissue visualization, especially for high-risk patients.",
     "steps": ["Inform doctor of metal implants", "IV contrast dye administered", "Lie face-down on padded platform", "Platform slides into MRI machine", "Remain still for 30–60 minutes", "Radiologist reviews detailed images"],
     "video_url": "/videos/mri"},
    {"id": "biopsy", "name": "Biopsy", "emoji": "🔬",
     "recommended_age": "Any age (when needed)", "frequency": "When suspicious area found",
     "description": "Removal of breast tissue sample for laboratory examination to confirm or rule out cancer.",
     "steps": ["Local anesthesia administered", "Needle or small incision used", "Tissue sample collected", "Procedure completed in under 1 hour", "Sample sent to pathology lab", "Results available in 3–5 business days"],
     "video_url": "/videos/biopsy"},
]

AWARENESS_CONTENT = [
    {"id": "1", "title": "Understanding Breast Cancer", "type": "article", "content": "Breast cancer is one of the most common cancers among women worldwide. Early detection through regular screening significantly improves survival rates. Most breast cancers are detected at early stages when treatment is most effective.", "category": "general"},
    {"id": "2", "title": "Know Your Risk Factors", "type": "article", "content": "Key risk factors include age (40+), family history, genetic mutations (BRCA1/BRCA2), dense breast tissue, early menstruation, late menopause, obesity, alcohol consumption, and hormone therapy.", "category": "risk_factors"},
    {"id": "3", "title": "Prevention Strategies", "type": "article", "content": "Maintain healthy weight, exercise regularly (150 min/week), limit alcohol, avoid smoking, breastfeed if possible, and discuss hormone therapy risks with your doctor.", "category": "prevention"},
]

PREVENTION_TIPS = [
    {"tip": "Maintain a healthy BMI (18.5–24.9)", "impact": "Reduces risk by 20–40%"},
    {"tip": "Exercise at least 150 minutes per week", "impact": "Reduces risk by 10–20%"},
    {"tip": "Limit alcohol to 1 drink per day or less", "impact": "Each additional drink increases risk by 7–10%"},
    {"tip": "Avoid smoking", "impact": "Reduces overall cancer risk significantly"},
    {"tip": "Breastfeed if possible", "impact": "Each year of breastfeeding reduces risk by ~4%"},
    {"tip": "Limit hormone therapy duration", "impact": "Reduces combined HRT-related risk"},
    {"tip": "Perform monthly self-examinations", "impact": "Enables early detection of changes"},
]

RISK_FACTORS = [
    {"factor": "Age > 45", "weight": 20, "modifiable": False, "description": "Risk increases with age"},
    {"factor": "Family History", "weight": 30, "modifiable": False, "description": "First-degree relatives with breast cancer"},
    {"factor": "BRCA1/BRCA2 Mutations", "weight": 35, "modifiable": False, "description": "Genetic mutations significantly raise lifetime risk"},
    {"factor": "Obesity (BMI > 30)", "weight": 15, "modifiable": True, "description": "Excess fat tissue increases estrogen production"},
    {"factor": "Alcohol Consumption", "weight": 10, "modifiable": True, "description": "Even moderate drinking increases risk"},
    {"factor": "Smoking", "weight": 10, "modifiable": True, "description": "Associated with increased cancer risk"},
    {"factor": "Low Physical Activity", "weight": 10, "modifiable": True, "description": "Regular exercise is protective"},
    {"factor": "Dense Breast Tissue", "weight": 12, "modifiable": False, "description": "Makes detection harder and increases risk"},
]


@router.get("/symptoms")
async def get_symptoms(severity: Optional[str] = Query(None)):
    if severity:
        return [s for s in SYMPTOMS if s["severity"] == severity]
    return SYMPTOMS


@router.get("/procedures")
async def get_procedures(age_group: Optional[str] = Query(None)):
    return PROCEDURES


@router.get("/awareness")
async def get_awareness(category: Optional[str] = Query(None)):
    if category:
        return [a for a in AWARENESS_CONTENT if a["category"] == category]
    return AWARENESS_CONTENT


@router.get("/prevention")
async def get_prevention():
    return PREVENTION_TIPS


@router.get("/risk-factors")
async def get_risk_factors():
    return RISK_FACTORS
