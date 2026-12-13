"""Run the whole project end to end: data -> models -> stress test -> charts -> workbook.

    python src/run_all.py
"""
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from config import TIERS, THRESHOLDS, N_SIMULATIONS
from generate_data import generate, question_bank
from models import score_all, MODELS
from monte_carlo import run as monte_carlo

ROOT = Path(__file__).resolve().parents[1]
DATA, OUT, CHARTS = ROOT / "data", ROOT / "outputs", ROOT / "outputs" / "charts"
for d in (DATA, OUT, CHARTS):
    d.mkdir(parents=True, exist_ok=True)

COLORS = {"Low": "#2A9D8F", "Medium": "#E0A526", "High": "#B8432F"}
INK, MUTED, GRID = "#1F2933", "#616E7C", "#E4E7EB"
SHORT = {name: f"Model {i}" for i, name in enumerate(MODELS, 1)}
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11, "axes.edgecolor": GRID,
                     "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": MUTED,
                     "axes.spines.top": False, "axes.spines.right": False})


def comparison_table(scored):
    truth_high = scored["_hidden_true_profile"].isin(["elevated", "critical"])
    rows = []
    for i, name in enumerate(MODELS, 1):
        t = scored[f"m{i}_tier"]
        n_high = (t == "High").sum()
        rows.append({
            "model": name,
            **{f"{tr.lower()}_apps": int((t == tr).sum()) for tr in TIERS},
            **{f"pct_{tr.lower()}": round((t == tr).mean() * 100, 1) for tr in TIERS},
            "high_flags_that_were_truly_risky_pct": round(truth_high[t == "High"].mean() * 100, 1),
            "truly_risky_apps_caught_pct": round((t[truth_high] == "High").mean() * 100, 1),
        })
    return pd.DataFrame(rows)


def chart_tier_mix(comp):
    fig, ax = plt.subplots(figsize=(9, 4.6))
    labels = [SHORT[m] for m in comp["model"]]
    left = np.zeros(len(comp))
    for tr in TIERS:
        vals = comp[f"pct_{tr.lower()}"].to_numpy()
        ax.barh(labels, vals, left=left, color=COLORS[tr], edgecolor="white", linewidth=2, label=tr)
        for y, (l, v) in enumerate(zip(left, vals)):
            if v >= 6:
                ax.text(l + v / 2, y, f"{v:.0f}%", ha="center", va="center", color="white" if tr != "Medium" else INK, fontsize=10)
        left += vals
    ax.invert_yaxis(); ax.set_xlim(0, 100); ax.set_xlabel("Share of 2,000 applications (%)")
    ax.legend(ncol=3, frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0))
    ax.grid(axis="x", color=GRID); ax.set_axisbelow(True)
    fig.tight_layout(); fig.savefig(CHARTS / "tier_mix_by_model.png", dpi=180); plt.close(fig)


def chart_scores(scored):
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharey=True)
    for ax, col, (lo, hi), title in [(axes[0], "m1_score", THRESHOLDS["original"], "Model 1: High starts at 70"),
                                     (axes[1], "m5_score", THRESHOLDS["shifted"], "Model 5: High starts at 90")]:
        bins = np.arange(0, 166, 5)
        ax.hist(scored[col], bins=bins, color="#7B8794", edgecolor="white", linewidth=1)
        ax.axvspan(hi, 165, color=COLORS["High"], alpha=0.10)
        ax.axvline(hi, color=COLORS["High"], lw=2); ax.axvline(lo, color=COLORS["Low"], lw=2)
        ax.text(hi + 2, ax.get_ylim()[1] * 0.9, f"High ≥ {hi}", color=COLORS["High"], fontsize=10)
        ax.set_title(title, color=INK, loc="left", fontsize=12); ax.set_xlabel("Risk score")
    axes[0].set_ylabel("Applications")
    fig.tight_layout(); fig.savefig(CHARTS / "score_distribution_m1_vs_m5.png", dpi=180); plt.close(fig)


def chart_monte_carlo(mix):
    fig, ax = plt.subplots(figsize=(9, 4.4))
    data = [mix.loc[mix.model == m, "pct_high"] for m in MODELS]
    bp = ax.boxplot(data, orientation="horizontal", widths=0.5, patch_artist=True, showfliers=False,
                    medianprops=dict(color=INK, lw=2))
    for b in bp["boxes"]:
        b.set(facecolor="#F2D0C9", edgecolor=COLORS["High"])
    ax.set_yticks(range(1, len(MODELS) + 1), [SHORT[m] for m in MODELS]); ax.invert_yaxis()
    ax.set_xlabel(f"% of apps rated High across {N_SIMULATIONS:,} simulated survey cycles")
    ax.grid(axis="x", color=GRID); ax.set_axisbelow(True)
    fig.tight_layout(); fig.savefig(CHARTS / "monte_carlo_high_share.png", dpi=180); plt.close(fig)


def main():
    apps = generate()
    qb = question_bank()
    public = apps.drop(columns=["_hidden_true_profile"])
    public.to_csv(DATA / "app_risk_survey_responses_FAKE.csv", index=False)
    apps[["app_id", "_hidden_true_profile"]].rename(columns={"_hidden_true_profile": "reviewer_judgment_FAKE"}) \
        .to_csv(DATA / "reviewer_judgment_FAKE.csv", index=False)
    qb.to_csv(DATA / "survey_questions.csv", index=False)

    scored = score_all(apps)
    scored.drop(columns=["_hidden_true_profile"]).to_csv(OUT / "scored_apps_all_models.csv", index=False)
    comp = comparison_table(scored)
    comp.to_csv(OUT / "model_comparison.csv", index=False)

    mix, mc_summary = monte_carlo(apps)
    mc_summary.to_csv(OUT / "monte_carlo_summary.csv", index=False)
    mix.to_csv(OUT / "monte_carlo_runs.csv", index=False)

    chart_tier_mix(comp); chart_scores(scored); chart_monte_carlo(mix)

    with pd.ExcelWriter(OUT / "risk_scoring_model_workbook.xlsx") as xw:
        pd.DataFrame({"About": [
            "FAKE DATA. Portfolio recreation of an application risk-survey scoring model.",
            "No real company data, applications, weights, or thresholds are used.",
            "Sheets: Questions, Survey_Responses, Scored_All_Models, Model_Comparison, Monte_Carlo_Summary."]}) \
            .to_excel(xw, sheet_name="README", index=False)
        qb.to_excel(xw, sheet_name="Questions", index=False)
        public.to_excel(xw, sheet_name="Survey_Responses", index=False)
        scored.drop(columns=["_hidden_true_profile"]).to_excel(xw, sheet_name="Scored_All_Models", index=False)
        comp.to_excel(xw, sheet_name="Model_Comparison", index=False)
        mc_summary.to_excel(xw, sheet_name="Monte_Carlo_Summary", index=False)

    pd.set_option("display.width", 200, "display.max_columns", 20)
    print(comp.to_string(index=False)); print(); print(mc_summary.to_string(index=False))


if __name__ == "__main__":
    main()
