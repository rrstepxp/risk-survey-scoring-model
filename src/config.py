"""Question bank, weights, and model settings.

All values are invented for this portfolio recreation. They are NOT the
weights or thresholds used by any real organization.
"""

# Each question is answered at one of four levels:
#   0 = lowest risk answer ... 3 = highest risk answer.
# Each level earns POINTS on an answer scale, and points x weight = the
# question's score. Weights sum to 50, so scores run from 0 to 150.
QUESTIONS = [
    # id,   short name,              weight, question text, answer options (0..3)
    ("Q1", "Personal data", 9, "Does the application store or process personal data?",
     ["No personal data", "Employee directory data only", "Employee HR/payroll data", "Client personal or financial data"]),
    ("Q2", "Financial transactions", 7, "Does the application initiate or approve financial transactions?",
     ["No", "Reporting only", "Internal transfers", "Client money movement"]),
    ("Q3", "External data sharing", 6, "Is data shared with parties outside the company?",
     ["No", "Approved vendors, anonymized", "Approved vendors, identifiable", "Unrestricted or unknown"]),
    ("Q4", "Internet exposure", 5, "Is the application reachable from the internet?",
     ["Internal only", "Internal via VPN", "Internet, behind SSO", "Internet, public login"]),
    ("Q5", "Authentication", 5, "How do users sign in?",
     ["SSO with MFA", "SSO without MFA", "Local accounts with MFA", "Local passwords only"]),
    ("Q6", "Encryption", 4, "Is data encrypted at rest and in transit?",
     ["Both", "In transit only", "At rest only", "Neither or unknown"]),
    ("Q7", "Open vulnerabilities", 5, "What is the highest open vulnerability finding?",
     ["None", "Low", "Medium", "High or critical"]),
    ("Q8", "Third-party hosting", 3, "Who hosts and operates the application?",
     ["In-house, on premises", "In-house, private cloud", "Vendor-managed SaaS", "Vendor with subcontractors"]),
    ("Q9", "Privileged access review", 3, "How often is privileged access reviewed?",
     ["Quarterly, automated", "Quarterly, manual", "Annually", "Never or unknown"]),
    ("Q10", "User base size", 3, "How many people use the application?",
     ["Under 50", "50 to 500", "500 to 5,000", "Over 5,000"]),
]

QIDS = [q[0] for q in QUESTIONS]
WEIGHTS = {q[0]: q[2] for q in QUESTIONS}
MAX_RAW = 3 * sum(WEIGHTS.values())  # 150

# Answer scales: points earned per answer level 0, 1, 2, 3
ANSWER_SCALES = {
    # Original: even a minor (level 1) answer earned 2 of 3 points
    "original": [0, 2, 3, 3],
    # Recalibrated: minor answers barely count, serious answers count in full.
    # Weights are NOT changed - only the scale the answers are measured on.
    "recalibrated": [0, 0.25, 2, 3],
}

# Model 5 add-ons
COMPLIANCE_POINTS = 5            # +5 if the app is in scope for SOC 1, SOC 2, or SOX (any one)
DATA_CLASS_POINTS = {"General": 0, "Limited Access": 5, "Confidential": 10}

# Tier cut-offs: score <= low_max is Low, score >= high_min is High, else Medium
THRESHOLDS = {
    "original": (10, 70),   # Models 1-3
    "shifted":  (11, 90),   # Models 4-5
}

TIERS = ["Low", "Medium", "High"]
SEED = 2026
N_APPS = 2000
N_SIMULATIONS = 1000
