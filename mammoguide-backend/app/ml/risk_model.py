"""
Risk Assessment ML Pipeline.
Trained on TWO real datasets merged:
  1. UCI Breast Cancer Wisconsin Diagnostic Dataset (tumor cell features, 569 samples)
  2. Breast Cancer Screening Dataset by haithemhermessi (clinical/lifestyle screening data)
Uses RandomForest + XGBoost ensemble with StandardScaler.
"""
import os
import numpy as np
import pandas as pd
import joblib
from typing import List, Tuple
from loguru import logger

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../ml_models")
RF_PATH    = os.path.join(MODEL_PATH, "rf_model.joblib")
XGB_PATH   = os.path.join(MODEL_PATH, "xgb_model.joblib")
SCALER_PATH = os.path.join(MODEL_PATH, "scaler.joblib")

WISCONSIN_CSV  = os.path.join(MODEL_PATH, "breast_cancer_wisconsin.csv")
SCREENING_CSV  = os.path.join(MODEL_PATH, "breast_cancer_screening.csv")

SYMPTOM_LIST = [
    "breast_lump", "underarm_lump", "breast_pain",
    "shape_change", "redness", "nipple_discharge", "swelling",
    "skin_dimpling", "nipple_inversion", "lymph_node_swelling",
]

WISCONSIN_FEATURES = [
    "radius_mean", "texture_mean", "perimeter_mean", "area_mean",
    "smoothness_mean", "compactness_mean", "concavity_mean",
    "concave points_mean", "symmetry_mean", "fractal_dimension_mean",
    "radius_se", "texture_se", "perimeter_se", "area_se",
    "smoothness_se", "compactness_se", "concavity_se",
    "concave points_se", "symmetry_se", "fractal_dimension_se",
    "radius_worst", "texture_worst", "perimeter_worst", "area_worst",
    "smoothness_worst", "compactness_worst", "concavity_worst",
    "concave points_worst", "symmetry_worst", "fractal_dimension_worst",
]

# Shared normalized feature set used across both datasets after standardization
SHARED_FEATURES = [
    "age_norm", "bmi_norm", "family_history", "smoking", "alcohol",
    "activity_low", "activity_moderate", "activity_high",
    "symptom_count", "high_symptom_count",
    # Wisconsin-derived stats (mean/worst cell features normalized)
    "radius_mean_norm", "texture_mean_norm", "concavity_mean_norm",
    "area_worst_norm", "concave_points_worst_norm",
]


# ── Dataset Download ───────────────────────────────────────────────────────

def _download_file(urls: list, dest: str, name: str) -> str:
    import urllib.request
    if os.path.exists(dest):
        logger.info(f"{name} already cached.")
        return dest
    os.makedirs(MODEL_PATH, exist_ok=True)
    for url in urls:
        try:
            logger.info(f"Downloading {name} from: {url}")
            urllib.request.urlretrieve(url, dest)
            logger.info(f"{name} downloaded successfully.")
            return dest
        except Exception as e:
            logger.warning(f"Failed from {url}: {e}")
    raise RuntimeError(
        f"Could not download {name}. Please manually place the CSV at: {dest}"
    )


def _download_wisconsin() -> str:
    return _download_file(
        urls=[
            "https://raw.githubusercontent.com/pkmklong/Breast-Cancer-Wisconsin-Diagnostic-DataSet/master/data.csv",
        ],
        dest=WISCONSIN_CSV,
        name="Wisconsin dataset",
    )


def _download_screening() -> str:
    return _download_file(
        urls=[
            "https://raw.githubusercontent.com/haithemhermessi/breast-cancer-screening/main/breast_cancer_screening.csv",
            "https://raw.githubusercontent.com/haithemhermessi/breast-cancer-screening-dataset/main/data.csv",
        ],
        dest=SCREENING_CSV,
        name="Screening dataset",
    )


# ── Dataset Loaders & Normalizers ──────────────────────────────────────────

def _load_wisconsin(path: str) -> Tuple[np.ndarray, np.ndarray]:
    """
    Load Wisconsin CSV → (X, y).
    Builds SHARED_FEATURES by normalizing tumor measurements.
    Target: M=1 (malignant), B=0 (benign).
    """
    df = pd.read_csv(path)
    df.drop(columns=[c for c in df.columns if "id" in c.lower() or "unnamed" in c.lower()], inplace=True)
    df["diagnosis"] = (df["diagnosis"] == "M").astype(int)

    avail = [f for f in WISCONSIN_FEATURES if f in df.columns]
    feat_df = df[avail].copy()

    # Normalize to 0-1 per column using dataset min/max for alignment
    norm = (feat_df - feat_df.min()) / (feat_df.max() - feat_df.min() + 1e-9)

    # Build SHARED_FEATURES vector (fill missing screening fields with 0)
    X = pd.DataFrame()
    X["age_norm"]                  = 0.45   # Wisconsin has no age; use mid-range default
    X["bmi_norm"]                  = 0.35
    X["family_history"]            = 0.0
    X["smoking"]                   = 0.0
    X["alcohol"]                   = 0.0
    X["activity_low"]              = 0.0
    X["activity_moderate"]         = 1.0
    X["activity_high"]             = 0.0
    X["symptom_count"]             = norm.get("concavity_mean", pd.Series(0, index=df.index))
    X["high_symptom_count"]        = norm.get("concave points_mean", pd.Series(0, index=df.index))
    X["radius_mean_norm"]          = norm.get("radius_mean", pd.Series(0, index=df.index))
    X["texture_mean_norm"]         = norm.get("texture_mean", pd.Series(0, index=df.index))
    X["concavity_mean_norm"]       = norm.get("concavity_mean", pd.Series(0, index=df.index))
    X["area_worst_norm"]           = norm.get("area_worst", pd.Series(0, index=df.index))
    X["concave_points_worst_norm"] = norm.get("concave points_worst", pd.Series(0, index=df.index))

    # Fix scalar assignments
    for col in ["age_norm", "bmi_norm", "family_history", "smoking", "alcohol",
                "activity_low", "activity_moderate", "activity_high"]:
        X[col] = float(X[col]) if not hasattr(X[col], '__len__') else X[col]

    X = X.reset_index(drop=True)
    y = df["diagnosis"].values
    logger.info(f"Wisconsin: {X.shape[0]} samples — Malignant={y.sum()}, Benign={(y==0).sum()}")
    return X.values.astype(float), y


def _load_screening(path: str) -> Tuple[np.ndarray, np.ndarray]:
    """
    Load breast cancer screening CSV → (X, y).
    Adapts whatever columns are available to SHARED_FEATURES.
    """
    df = pd.read_csv(path)
    df.columns = [c.lower().strip().replace(" ", "_") for c in df.columns]
    logger.info(f"Screening dataset columns: {list(df.columns)}")

    # Try to find target column
    target_col = None
    for candidate in ["diagnosis", "cancer", "result", "label", "class", "target", "malignant"]:
        if candidate in df.columns:
            target_col = candidate
            break

    if target_col is None:
        # Try partial match
        for col in df.columns:
            if any(k in col for k in ["diagnos", "cancer", "result", "label", "class"]):
                target_col = col
                break

    if target_col is None:
        logger.warning("Screening dataset: could not detect target column. Skipping.")
        return np.empty((0, len(SHARED_FEATURES))), np.empty(0)

    # Encode target
    col_vals = df[target_col].astype(str).str.strip().str.upper()
    if col_vals.isin(["M", "B"]).any():
        y = (col_vals == "M").astype(int).values
    elif col_vals.isin(["1", "0"]).any():
        y = col_vals.astype(int).values
    elif col_vals.isin(["YES", "NO"]).any():
        y = (col_vals == "YES").astype(int).values
    elif col_vals.isin(["POSITIVE", "NEGATIVE"]).any():
        y = (col_vals == "POSITIVE").astype(int).values
    else:
        # Try numeric
        try:
            y = df[target_col].astype(float).astype(int).values
        except Exception:
            logger.warning(f"Cannot encode target column '{target_col}'. Skipping screening dataset.")
            return np.empty((0, len(SHARED_FEATURES))), np.empty(0)

    df = df.drop(columns=[target_col])

    def _col(*names):
        for n in names:
            if n in df.columns:
                return df[n]
        return pd.Series(0, index=df.index)

    def _norm_col(*names, lo=None, hi=None):
        s = _col(*names).fillna(0)
        try:
            s = s.astype(float)
            lo_ = lo if lo is not None else s.min()
            hi_ = hi if hi is not None else s.max()
            return ((s - lo_) / (hi_ - lo_ + 1e-9)).clip(0, 1)
        except Exception:
            return pd.Series(0.0, index=df.index)

    def _binary(*names):
        s = _col(*names).astype(str).str.strip().str.upper()
        return s.isin(["1", "YES", "TRUE", "Y", "POSITIVE", "M"]).astype(float)

    X = pd.DataFrame(index=df.index)
    X["age_norm"]                  = _norm_col("age", lo=0, hi=100)
    X["bmi_norm"]                  = _norm_col("bmi", lo=10, hi=60)
    X["family_history"]            = _binary("family_history", "family_cancer", "hereditary")
    X["smoking"]                   = _binary("smoking", "smoke", "smoker")
    X["alcohol"]                   = _binary("alcohol", "drinking", "alcohol_use")
    act = _col("physical_activity", "activity", "exercise").astype(str).str.lower()
    X["activity_low"]              = (act == "low").astype(float)
    X["activity_moderate"]         = (act == "moderate").astype(float)
    X["activity_high"]             = (act == "high").astype(float)
    X["symptom_count"]             = _norm_col("symptom_count", "num_symptoms", "symptoms", lo=0, hi=10)
    X["high_symptom_count"]        = _norm_col("high_priority_symptoms", "serious_symptoms", lo=0, hi=5)
    X["radius_mean_norm"]          = _norm_col("radius_mean", "tumor_size", lo=0, hi=30)
    X["texture_mean_norm"]         = _norm_col("texture_mean", lo=0, hi=40)
    X["concavity_mean_norm"]       = _norm_col("concavity_mean", lo=0, hi=1)
    X["area_worst_norm"]           = _norm_col("area_worst", lo=0, hi=4000)
    X["concave_points_worst_norm"] = _norm_col("concave points_worst", "concave_points_worst", lo=0, hi=0.3)

    X = X.reset_index(drop=True)
    logger.info(f"Screening: {X.shape[0]} samples — Positive={y.sum()}, Negative={(y==0).sum()}")
    return X.values.astype(float), y


# ── Training ───────────────────────────────────────────────────────────────

def _train_and_save_models():
    from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
    from sklearn.preprocessing import StandardScaler
    from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
    from sklearn.metrics import accuracy_score, roc_auc_score, classification_report
    import xgboost as xgb

    os.makedirs(MODEL_PATH, exist_ok=True)

    # ── Load both datasets ──────────────────────────────────────────────
    w_path = _download_wisconsin()
    X_w, y_w = _load_wisconsin(w_path)

    try:
        s_path = _download_screening()
        X_s, y_s = _load_screening(s_path)
    except Exception as e:
        logger.warning(f"Screening dataset unavailable ({e}). Training on Wisconsin only.")
        X_s, y_s = np.empty((0, len(SHARED_FEATURES))), np.empty(0)

    # ── Merge ───────────────────────────────────────────────────────────
    if X_s.shape[0] > 0:
        X_all = np.vstack([X_w, X_s])
        y_all = np.concatenate([y_w, y_s])
        logger.info(f"Merged dataset: {X_all.shape[0]} total samples")
    else:
        X_all, y_all = X_w, y_w
        logger.info("Using Wisconsin dataset only.")

    X_train, X_test, y_train, y_test = train_test_split(
        X_all, y_all, test_size=0.2, random_state=42, stratify=y_all
    )

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    # ── RandomForest ────────────────────────────────────────────────────
    rf = RandomForestClassifier(
        n_estimators=300, max_depth=12, min_samples_leaf=2,
        class_weight="balanced", random_state=42, n_jobs=-1
    )
    rf.fit(X_train_s, y_train)
    rf_acc = accuracy_score(y_test, rf.predict(X_test_s))
    rf_auc = roc_auc_score(y_test, rf.predict_proba(X_test_s)[:, 1])
    logger.info(f"RandomForest  — Accuracy: {rf_acc:.4f}  AUC: {rf_auc:.4f}")

    # ── XGBoost ─────────────────────────────────────────────────────────
    neg, pos = (y_all == 0).sum(), y_all.sum()
    xgb_model = xgb.XGBClassifier(
        n_estimators=300, max_depth=6, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8,
        scale_pos_weight=neg / pos,
        eval_metric="auc", verbosity=0, random_state=42,
    )
    xgb_model.fit(X_train_s, y_train)
    xgb_acc = accuracy_score(y_test, xgb_model.predict(X_test_s))
    xgb_auc = roc_auc_score(y_test, xgb_model.predict_proba(X_test_s)[:, 1])
    logger.info(f"XGBoost       — Accuracy: {xgb_acc:.4f}  AUC: {xgb_auc:.4f}")
    logger.info(f"\n{classification_report(y_test, xgb_model.predict(X_test_s), target_names=['Benign','Malignant'])}")

    joblib.dump(rf, RF_PATH)
    joblib.dump(xgb_model, XGB_PATH)
    joblib.dump(scaler, SCALER_PATH)

    # Save feature stats for proxy generation at inference
    stats = {
        "feature_names": SHARED_FEATURES,
        "rf_accuracy": rf_acc,
        "xgb_accuracy": xgb_acc,
        "rf_auc": rf_auc,
        "xgb_auc": xgb_auc,
        "n_samples": int(X_all.shape[0]),
        "n_malignant": int(y_all.sum()),
        "n_benign": int((y_all == 0).sum()),
    }
    joblib.dump(stats, os.path.join(MODEL_PATH, "model_stats.joblib"))
    logger.info("All models and stats saved successfully.")
    return stats


def load_models():
    if not all(os.path.exists(p) for p in [RF_PATH, XGB_PATH, SCALER_PATH]):
        logger.info("Models not found — training now...")
        _train_and_save_models()
    return joblib.load(RF_PATH), joblib.load(XGB_PATH), joblib.load(SCALER_PATH)


def get_model_stats() -> dict:
    stats_path = os.path.join(MODEL_PATH, "model_stats.joblib")
    if os.path.exists(stats_path):
        return joblib.load(stats_path)
    return {}


# ── Inference Feature Builder ──────────────────────────────────────────────

def build_inference_features(
    age: int,
    bmi: float,
    family_history: bool,
    smoking: bool,
    alcohol: bool,
    physical_activity: str,
    symptoms: List[str],
) -> np.ndarray:
    """
    Convert user inputs into SHARED_FEATURES vector for model inference.
    Tumor-level features are estimated from symptom severity.
    """
    high_priority = {"breast_lump", "underarm_lump", "skin_dimpling", "nipple_inversion"}
    medium_priority = {"nipple_discharge", "lymph_node_swelling", "shape_change"}
    symptom_set = set(symptoms)

    high_count   = len(symptom_set & high_priority)
    medium_count = len(symptom_set & medium_priority)
    total_count  = len(symptom_set)

    # Alpha: how far toward malignant feature range to push
    if high_count >= 3:   alpha = 0.92
    elif high_count == 2: alpha = 0.78
    elif high_count == 1: alpha = 0.58
    elif medium_count >= 2: alpha = 0.38
    elif medium_count == 1: alpha = 0.22
    else:                   alpha = 0.04

    features = [
        age / 100.0,                                          # age_norm
        (bmi - 10) / 50.0,                                   # bmi_norm
        float(family_history),                               # family_history
        float(smoking),                                      # smoking
        float(alcohol),                                      # alcohol
        1.0 if physical_activity == "low" else 0.0,         # activity_low
        1.0 if physical_activity == "moderate" else 0.0,    # activity_moderate
        1.0 if physical_activity == "high" else 0.0,        # activity_high
        min(total_count / 10.0, 1.0),                        # symptom_count
        min(high_count / 4.0, 1.0),                          # high_symptom_count
        # Tumor proxies interpolated between benign/malignant means
        _lerp(0.34, 0.65, alpha),   # radius_mean_norm
        _lerp(0.37, 0.52, alpha),   # texture_mean_norm
        _lerp(0.07, 0.36, alpha),   # concavity_mean_norm
        _lerp(0.10, 0.48, alpha),   # area_worst_norm
        _lerp(0.08, 0.42, alpha),   # concave_points_worst_norm
    ]
    return np.array(features, dtype=float).reshape(1, -1)


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


# ── ML Prediction ──────────────────────────────────────────────────────────

def ml_malignancy_probability(
    age: int, bmi: float, family_history: bool,
    smoking: bool, alcohol: bool,
    physical_activity: str, symptoms: List[str],
) -> float:
    """Returns malignancy probability (0.0–1.0) from ensemble."""
    try:
        rf, xgb_model, scaler = load_models()
        X = build_inference_features(age, bmi, family_history, smoking, alcohol, physical_activity, symptoms)
        X_s = scaler.transform(X)
        rf_p  = rf.predict_proba(X_s)[0][1]
        xgb_p = xgb_model.predict_proba(X_s)[0][1]
        return round(float(0.45 * rf_p + 0.55 * xgb_p), 4)
    except Exception as e:
        logger.warning(f"ML inference failed: {e}")
        return 0.0


# ── Utility ────────────────────────────────────────────────────────────────

def get_risk_level(score: float) -> str:
    if score < 30:  return "Low"
    if score < 60:  return "Medium"
    return "High"


def get_recommendation(risk_level: str) -> str:
    return {
        "Low":    "Continue monthly self-examinations. Schedule a clinical breast exam every 1–3 years. Maintain a healthy lifestyle.",
        "Medium": "Schedule a clinical breast exam within 3 months. Consider a mammogram if over 40. Monitor any symptom changes closely.",
        "High":   "Schedule a mammogram urgently within 30 days. Consult an oncologist immediately. Do not delay screening.",
    }.get(risk_level, "")


def get_next_steps(risk_level: str) -> List[str]:
    return {
        "Low":    ["Perform monthly breast self-examination", "Schedule annual clinical exam", "Maintain healthy BMI", "Avoid smoking and limit alcohol"],
        "Medium": ["Book clinical breast exam within 3 months", "Discuss mammogram eligibility with your doctor", "Enable screening reminders", "Report any new symptoms immediately"],
        "High":   ["Schedule mammogram within 30 days URGENTLY", "Book an oncology consultation immediately", "Enable all reminders (email + calendar + voice)", "Find nearest certified breast cancer screening center"],
    }.get(risk_level, [])
