"""The five scoring models, from the original to the final Model 5."""
import numpy as np
from config import QIDS, WEIGHTS, THRESHOLDS, ANSWER_SCALES, COMPLIANCE_POINTS, DATA_CLASS_POINTS


def tier(score, low_max, high_min):
    return np.where(score >= high_min, "High", np.where(score <= low_max, "Low", "Medium"))


def weighted_score(df, weights=WEIGHTS, scale="original"):
    pts = np.array(ANSWER_SCALES[scale])
    return sum(pts[df[q].to_numpy().astype(int)] * weights[q] for q in QIDS)


def addon_points(df):
    in_scope = (df["soc1"].eq("Yes") | df["soc2"].eq("Yes") | df["sox"].eq("Yes")).to_numpy()
    return in_scope * COMPLIANCE_POINTS + df["data_classification"].map(DATA_CLASS_POINTS).to_numpy()


# ---- Model 1: the original -------------------------------------------------
def model_1(df):
    """Original answer scale (0/2/3/3) x weights, 0-150. Low <= 10, Medium 11-69, High >= 70."""
    s = weighted_score(df)
    return s, tier(s, *THRESHOLDS["original"])


# ---- Model 2: change the weights ------------------------------------------
FLAT_WEIGHTS = {q: 5 for q in QIDS}  # same 0-150 range, every question equal

def model_2(df):
    """Same scale and cut-offs, but every question weighted equally (5 each).
    Tested to see if re-weighting fixes the High pile-up. It also changes what
    the questionnaire says matters most, which the team did not want."""
    s = weighted_score(df, FLAT_WEIGHTS)
    return s, tier(s, *THRESHOLDS["original"])


# ---- Model 3: original + a "count the flags" rule -------------------------
def model_3(df):
    """Model 1, and ALSO send an app to High if 3 or more questions got any
    risk answer at all (level 1+). The idea was to catch apps with many small
    issues that add up. In practice it piled even more apps into High."""
    s = weighted_score(df)
    n_flags = (df[QIDS] > 0).sum(axis=1).to_numpy()
    t = np.where(n_flags >= 3, "High", tier(s, *THRESHOLDS["original"]))
    return s, t


# ---- Model 4: keep the weights, change the scale --------------------------
def model_4(df):
    """Same weights, recalibrated answer scale (0/0.25/2/3), cut-offs Low <= 11, High >= 90."""
    s = weighted_score(df, scale="recalibrated")
    return s, tier(s, *THRESHOLDS["shifted"])


# ---- Model 5: final ---------------------------------------------------------
def model_5(df):
    """Model 4 plus context points:
       +5 if in scope for SOC 1, SOC 2, or SOX (any one, not stacked)
       +0 / +5 / +10 for General / Limited Access / Confidential data."""
    s = weighted_score(df, scale="recalibrated") + addon_points(df)
    return s, tier(s, *THRESHOLDS["shifted"])


MODELS = {
    "Model 1 - Original": model_1,
    "Model 2 - Re-weighted": model_2,
    "Model 3 - Flag-count rule": model_3,
    "Model 4 - Recalibrated scale": model_4,
    "Model 5 - Final (context points)": model_5,
}


def score_all(df):
    out = df.copy()
    for i, (name, fn) in enumerate(MODELS.items(), start=1):
        s, t = fn(df)
        out[f"m{i}_score"] = np.asarray(s)
        out[f"m{i}_tier"] = t
    return out
