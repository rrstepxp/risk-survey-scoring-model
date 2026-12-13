# Prompts used to build this project

These are the AI prompts behind the project, rewritten for the fake-data version.
In the original work the same approach ran in Claude and Microsoft Copilot against
an internal survey export. Here they run against `data/app_risk_survey_responses_FAKE.csv`.

---

## 1. Model comparison prompt (the core one)

```text
You are a risk analytics assistant helping an information security risk team
recalibrate an application risk survey score.

INPUT
- A table of applications. Each row has: app_id, business_unit, hosting, answers
  Q1-Q10 (answer level 0-3, where 0 is the lowest-risk answer and 3 the highest),
  soc1 / soc2 / sox (Yes/No), and data_classification (General, Limited Access,
  Confidential).
- A question bank with the weight of each question. Do NOT change the weights
  unless a model below explicitly says so.

TASK
Score every application under each model below, assign a tier (Low / Medium /
High), and compare the models.

  Model 1 (original): answer points 0/2/3/3 for levels 0/1/2/3.
                      score = sum(points x weight), 0-150.
                      Low <= 10, Medium 11-69, High >= 70.
  Model 2 (re-weighted): every question weight = 5, same points and cut-offs as Model 1.
  Model 3 (flag-count rule): Model 1, but also High if 3+ questions got any
                             answer above level 0.
  Model 4 (recalibrated scale): Model 1 weights, answer points 0/0.25/2/3.
                                Low <= 11, Medium 12-89, High >= 90.
  Model 5 (context points): Model 4 plus +5 if in scope for ANY of SOC 1, SOC 2, or
                            SOX (do not stack), plus data classification points:
                            General +0, Limited Access +5, Confidential +10.

FOR EACH MODEL, REPORT
1. Count and % of apps in Low / Medium / High.
2. If a reviewer-judgment column is provided, the % of High ratings that the
   reviewer also considered high risk, and the % of reviewer-high apps the model
   rated High.

RULES
- Show your formulas so a reviewer can re-calculate any app by hand.
- Do not invent data. If a field is blank, list the app under "Needs human review"
  instead of guessing an answer.
- Flag any model where more than 30% of apps land in High, or fewer than 50% land in
  Medium, as "unbalanced".
- End with a plain-language recommendation of which model to adopt and why, in
  5 sentences or fewer.

OUTPUT
A summary table (one row per model), then the app-level scores as a downloadable table.
```

## 2. Monte Carlo stress test prompt

```text
Write Python (pandas, NumPy) that stress tests the five scoring models above with a
Monte Carlo simulation of 1,000 runs on 2,000 applications. In each run:
- move each survey answer one level up or down with 10% probability (clip to 0-3),
- move data classification one level with 5% probability,
- bootstrap-resample the 2,000 applications with replacement.
For every model record the % Low / Medium / High per run and how often each app's
tier differs from its baseline tier. Output: mean, 5th and 95th percentile of the
% High per model, and the average tier flip rate. Use a fixed random seed so results
are reproducible.
```

## 3. Fake data prompt

```text
Generate a realistic but entirely fictional portfolio of 2,000 business applications
for a large financial services firm. Each app answers 10 risk questions on a 0-3
scale (personal data, financial transactions, external sharing, internet exposure,
authentication, encryption, open vulnerabilities, third-party hosting, privileged
access review, user base size). Make answers correlated through a hidden risk
profile (about 25% low, 33% moderate, 29% elevated, 13% critical), and make
personal data more common than other risk factors, as it is at a bank. Add SOC 1,
SOC 2, SOX scope flags and a data classification that rise with the hidden profile.
No real company, application, or person names, and no employer-internal terms.
```

## 4. Presentation prompt

```text
Turn these model results into a 12-slide presentation that tells the journey from
the original model to Model 5. Write it so a high school student could follow it:
one idea per slide, plain words, an everyday analogy for the problem (a smoke alarm
that goes off for toast), and an analogy for Monte Carlo (replaying a season 1,000
times). Show the before/after numbers for Model 1 vs Model 5, explain why Models 2
and 3 were rejected, and close with the lesson: fix the ruler, not the questions.
Leave out all company names and internal details.
```
