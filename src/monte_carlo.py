"""Monte Carlo stress test: 1,000 simulated survey cycles.

Each run asks: "If people answered the survey a little differently, and the
portfolio looked a little different, would the model still give a sensible,
stable split of Low / Medium / High?"

Per run:
  1. Answer noise - each answer has a 10% chance of moving one level up or down
     (people misread questions, say "not sure", or pick the wrong option).
  2. Classification noise - 5% chance an app's data classification is recorded
     one level off.
  3. Portfolio resample - draw 500 apps with replacement (bootstrap) so each run
     sees a slightly different mix of applications.
Then every model scores the run. We track the tier mix per run and, for each
app, how often its tier changed versus its baseline tier.
"""
import numpy as np
import pandas as pd
from config import QIDS, N_SIMULATIONS, SEED, TIERS
from models import MODELS

CLASSES = ["General", "Limited Access", "Confidential"]
ANSWER_NOISE = 0.10
CLASS_NOISE = 0.05


def perturb(df, rng):
    out = df.copy()
    for q in QIDS:
        move = rng.random(len(df)) < ANSWER_NOISE
        step = rng.choice([-1, 1], size=len(df))
        out[q] = np.clip(df[q] + move * step, 0, 3)
    idx = df["data_classification"].map(CLASSES.index).to_numpy()
    move = rng.random(len(df)) < CLASS_NOISE
    idx = np.clip(idx + move * rng.choice([-1, 1], size=len(df)), 0, 2)
    out["data_classification"] = [CLASSES[i] for i in idx]
    return out


def run(df, n_sims=N_SIMULATIONS, seed=SEED):
    rng = np.random.default_rng(seed + 1)
    baseline = {name: fn(df)[1] for name, fn in MODELS.items()}
    mix_rows, flips = [], {name: np.zeros(len(df)) for name in MODELS}
    for sim in range(n_sims):
        noisy = perturb(df, rng)
        sample = rng.integers(0, len(df), len(df))
        for name, fn in MODELS.items():
            t = fn(noisy)[1]
            flips[name] += (t != baseline[name])
            ts = pd.Series(t[sample])
            row = {"run": sim + 1, "model": name}
            for tier in TIERS:
                row[f"pct_{tier.lower()}"] = (ts == tier).mean() * 100
            mix_rows.append(row)
    mix = pd.DataFrame(mix_rows)
    summary = (mix.groupby("model", sort=False)
               .agg(high_mean=("pct_high", "mean"), high_p5=("pct_high", lambda x: np.percentile(x, 5)),
                    high_p95=("pct_high", lambda x: np.percentile(x, 95)),
                    medium_mean=("pct_medium", "mean"), low_mean=("pct_low", "mean"))
               .round(1))
    summary["avg_tier_flip_rate_pct"] = [round(flips[m].mean() / n_sims * 100, 1) for m in summary.index]
    return mix, summary.reset_index()
