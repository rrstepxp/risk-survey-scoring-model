"""Generate a fake portfolio of 2,000 applications answering the 10 risk questions.

Answers are correlated through a hidden 'true risk' profile, so the data
behaves like a real portfolio: most apps are moderate, a minority are
genuinely risky, and a single scary answer (e.g. personal data) is common
even on otherwise well-controlled apps.
"""
import numpy as np
import pandas as pd
from config import QUESTIONS, QIDS, N_APPS, SEED

BUSINESS_UNITS = ["Global Markets", "Asset Servicing", "Investment Management", "Corporate Finance",
                  "Human Resources", "Technology Infrastructure", "Client Reporting", "Compliance & Legal"]
HOSTING = ["In-house developed", "Third-party vendor"]

# How likely each question is to get a high-risk answer, per true-risk profile.
# Base propensity (0..3 mean) by profile: low, moderate, elevated, critical
PROFILE_MIX = {"low": 0.25, "moderate": 0.33, "elevated": 0.29, "critical": 0.13}
PROFILE_MEAN = {"low": -0.15, "moderate": 1.3, "elevated": 2.0, "critical": 2.4}
PROFILE_SD = {"low": 0.45, "moderate": 0.7, "elevated": 0.7, "critical": 0.6}

# Some questions skew high across the whole portfolio (a bank handles a lot of personal data)
QUESTION_SHIFT = {"Q1": 0.9, "Q2": 0.2, "Q3": 0.0, "Q4": 0.1, "Q5": -0.3,
                  "Q6": -0.3, "Q7": 0.1, "Q8": 0.3, "Q9": 0.0, "Q10": 0.4}


def generate(n=N_APPS, seed=SEED):
    rng = np.random.default_rng(seed)
    profiles = rng.choice(list(PROFILE_MIX), size=n, p=list(PROFILE_MIX.values()))
    rows = []
    for i, prof in enumerate(profiles):
        base = PROFILE_MEAN[prof]
        row = {
            "app_id": f"APP-{10001 + i}",
            "app_name": f"App {chr(65 + i % 26)}{i // 26 + 1:02d}",
            "business_unit": rng.choice(BUSINESS_UNITS),
            "hosting": rng.choice(HOSTING, p=[0.55, 0.45]),
        }
        for qid in QIDS:
            mean = base + QUESTION_SHIFT[qid]
            row[qid] = int(np.clip(np.rint(rng.normal(mean, PROFILE_SD[prof])), 0, 3))
        # Compliance scope and data classification, correlated with risk
        p_scope = {"low": 0.10, "moderate": 0.25, "elevated": 0.50, "critical": 0.75}[prof]
        row["soc1"] = "Yes" if rng.random() < p_scope * 0.6 else "No"
        row["soc2"] = "Yes" if rng.random() < p_scope * 0.7 else "No"
        row["sox"] = "Yes" if rng.random() < p_scope * 0.8 else "No"
        cls_p = {"low": [0.75, 0.20, 0.05], "moderate": [0.40, 0.45, 0.15],
                 "elevated": [0.15, 0.45, 0.40], "critical": [0.05, 0.25, 0.70]}[prof]
        row["data_classification"] = rng.choice(["General", "Limited Access", "Confidential"], p=cls_p)
        row["_hidden_true_profile"] = prof  # kept only to evaluate models; a real team would not have this
        rows.append(row)
    return pd.DataFrame(rows)


def question_bank():
    out = []
    for qid, name, w, text, opts in QUESTIONS:
        out.append({"question_id": qid, "short_name": name, "weight": w, "question": text,
                    **{f"answer_{k}": o for k, o in enumerate(opts)}})
    return pd.DataFrame(out)


if __name__ == "__main__":
    df = generate()
    print(df.head())
