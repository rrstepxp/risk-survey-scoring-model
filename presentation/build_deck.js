const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
// applyTheme comes from the pptx skill toolkit; optional. Without it the deck uses Office default theme colors.
let applyTheme = async () => {};
try { ({ applyTheme } = require(process.env.APPLY_THEME_PATH || "./apply_theme.js")); } catch (e) {}

const ROOT = process.argv[2];
const OUTFILE = path.join(ROOT, "presentation", "Risk_Scoring_Model_Journey.pptx");
function csv(f) {
  const [h, ...rows] = fs.readFileSync(path.join(ROOT, "outputs", f), "utf8").trim().split("\n");
  const keys = h.split(",");
  return rows.map(r => Object.fromEntries(r.split(",").map((v, i) => [keys[i], isNaN(+v) ? v : +v])));
}
const comp = csv("model_comparison.csv"), mc = csv("monte_carlo_summary.csv");
const M = i => comp[i - 1], MC = i => mc[i - 1];
const N = comp[0].low_apps + comp[0].medium_apps + comp[0].high_apps;
const r0 = v => Math.round(v);
const n = v => Number(v).toLocaleString("en-US");

const THEME = { name: "Risk Journey", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "1F2933", lt1: "FFFFFF", dk2: "243B53", lt2: "F0F4F8", accent1: "2A9D8F", accent2: "E0A526",
            accent3: "B8432F", accent4: "7B8794", accent5: "486581", accent6: "D9E2EC", hlink: "2A9D8F", folHlink: "486581" } };
const HEX = { low: "2A9D8F", med: "E0A526", high: "B8432F", gray: "7B8794", ink: "1F2933", muted: "52606D", grid: "E4E7EB", navy: "243B53" };

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Fixing the Risk Score: Model 1 to Model 5";
pres.author = "Roshane Stephenson";
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: "DARK", background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.5, w: 8.8, h: 1.5, fontSize: 40, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 3.15, w: 8.8, h: 1.2, fontSize: 18, color: C.accent6, valign: "top", margin: 0 }, text: "" } },
  ] });
pres.defineSlideMaster({ title: "CONTENT", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9, h: 0.75, fontSize: 28, bold: true, color: C.text2, valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "Fake data · portfolio recreation", options: { x: 0.5, y: 5.25, w: 4, h: 0.25, fontSize: 9, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: 9.0, y: 5.25, w: 0.5, h: 0.25, fontSize: 9, color: "7B8794", align: "right" } });

const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 15, color: C.text1, valign: "top" }, o));
const card = (s, x, y, w, h, fill, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill || C.background2 }, line: { type: "none" }, objectName: name });
const stat = (s, x, y, w, big, small, color, name, h = 1.45) => {
  card(s, x, y, w, h, C.background2, name);
  T(s, big, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.7, fontSize: 36, bold: true, color: color, fontFace: "Cambria" });
  T(s, small, { x: x + 0.2, y: y + 0.85, w: w - 0.4, h: h - 0.9, fontSize: 12, color: C.text1 });
};
const axis = () => ({ catAxisLabelColor: HEX.muted, valAxisLabelColor: HEX.muted, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  dataLabelFontFace: "+mn-lt", catAxisLabelFontSize: 11, valAxisLabelFontSize: 10, dataLabelFontSize: 11, dataLabelColor: HEX.ink,
  valGridLine: { color: HEX.grid, size: 0.75 }, catGridLine: { style: "none" }, catAxisLineShow: false, valAxisLineShow: false });

// 1. Title
pres.addSection({ title: "Intro" });
let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Intro" });
s.addText("Fixing the Risk Score", { placeholder: "title" });
s.addText("How five versions of a scoring model turned a smoke alarm that went off for toast into one that rings for real fires", { placeholder: "body" });
T(s, `Application risk survey scoring · ${n(N)} apps · fake data recreation. Company names and internal details are left out on purpose.`, { x: 0.6, y: 4.7, w: 8.8, h: 0.5, fontSize: 12, color: C.accent6 });
s.addNotes("This is a recreation of a real project using made-up data. The goal: make the risk score fair, so an app is only called High risk when it really is.");

// 2. Problem
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Intro" });
s.addText("The problem: too many apps were called High risk", { placeholder: "title" });
stat(s, 0.5, 1.35, 2.85, `${r0(M(1).pct_high)}%`, `of all ${n(N)} apps were rated High (${n(M(1).high_apps)})`, HEX.high, "Stat High share");
stat(s, 3.575, 1.35, 2.85, "2 in 5", "High ratings were false alarms when a reviewer checked", HEX.high, "Stat false alarms");
stat(s, 6.65, 1.35, 2.85, `${n(M(1).low_apps)}`, `apps out of ${n(N)} were rated Low`, HEX.high, "Stat low");
card(s, 0.5, 3.15, 9, 1.75, C.background2, "Analogy card");
T(s, "Think of a smoke alarm", { x: 0.75, y: 3.3, w: 8.5, h: 0.4, fontSize: 18, bold: true, color: C.text2, fontFace: "Cambria" });
T(s, "If it goes off every time you make toast, people stop listening. Our risk score was doing that: it labeled so many apps High that the truly risky ones got lost in the noise, and teams wasted time on apps that were fine.", { x: 0.75, y: 3.75, w: 8.5, h: 1.05, fontSize: 15 });
s.addNotes("Three numbers tell the story. Three out of four apps were High risk, two in five of those were false alarms, and almost nothing was Low. When everything is High, nothing is.");

// 3. How the survey works
pres.addSection({ title: "How scoring works" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "How scoring works" });
s.addText("How the survey score works", { placeholder: "title" });
const steps = [["1", "Answer 10 questions", "Each app owner answers questions like: does the app hold personal data? Is it on the internet?"],
               ["2", "Each answer earns points", "The safest answer earns 0. Riskier answers earn more, up to 3."],
               ["3", "Multiply by the weight", "Questions that matter more count more. Personal data has the biggest weight, 9."],
               ["4", "Add it up and sort", "The total runs from 0 to 150. Cut-off lines sort it into Low, Medium, or High."]];
steps.forEach(([n, h, b], i) => {
  const y = 1.25 + i * 0.95;
  s.addShape(pres.shapes.OVAL, { x: 0.5, y: y + 0.05, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `Step ${n} circle` });
  T(s, n, { x: 0.5, y: y + 0.05, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
  T(s, h, { x: 1.2, y: y, w: 3.6, h: 0.32, fontSize: 16, bold: true, color: C.text2 });
  T(s, b, { x: 1.2, y: y + 0.33, w: 3.6, h: 0.55, fontSize: 12, color: C.text1 });
});
s.addChart(pres.charts.BAR, [{ name: "Weight", labels: ["Personal data", "Financial transactions", "External sharing", "Internet exposure", "Authentication", "Open vulnerabilities", "Encryption", "Third-party hosting", "Access reviews", "User base size"], values: [9, 7, 6, 5, 5, 5, 4, 3, 3, 3] }],
  Object.assign(axis(), { x: 5.1, y: 1.15, w: 4.4, h: 3.95, barDir: "bar", chartColors: [HEX.navy], catAxisOrientation: "maxMin", showValue: true, dataLabelPosition: "outEnd",
    valAxisHidden: true, valGridLine: { style: "none" }, showTitle: true, title: "Question weights (higher = matters more)", titleFontSize: 12, titleColor: HEX.ink, titleFontFace: "+mn-lt", barGapWidthPct: 45, objectName: "Weights chart" }));
s.addNotes("Example: an app that holds client personal data gets the riskiest answer on that question. 3 points times weight 9 is 27 points from just that one question.");

// 4. Model 1
pres.addSection({ title: "The journey" });
const scale = (s, lo, hi, maxv, y, label) => {
  const x0 = 0.5, W = 9, px = v => x0 + (v / maxv) * W;
  [[0, lo, HEX.low, "Low"], [lo, hi, HEX.med, "Medium"], [hi, maxv, HEX.high, "High"]].forEach(([a, b, col, nm]) => {
    s.addShape(pres.shapes.RECTANGLE, { x: px(a), y, w: px(b) - px(a), h: 0.45, fill: { color: col }, line: { color: "FFFFFF", width: 1.5 }, objectName: `${label} ${nm} band` });
    T(s, nm, { x: px(a), y, w: px(b) - px(a), h: 0.45, fontSize: 12, bold: true, color: nm === "Medium" ? HEX.ink : "FFFFFF", align: "center", valign: "middle" });
  });
  [0, lo, hi, maxv].forEach(v => T(s, String(v), { x: px(v) - 0.3, y: y + 0.5, w: 0.6, h: 0.25, fontSize: 11, color: C.accent4, align: "center" }));
};
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The journey" });
s.addText("Model 1, the original: High starts at 70", { placeholder: "title" });
T(s, "Original cut-off lines on the 0 to 150 score. Answer points: 0, 2, 3, 3.", { x: 0.5, y: 1.2, w: 9, h: 0.3, fontSize: 13, color: C.accent4 });
scale(s, 10, 70, 150, 1.55, "M1");
card(s, 0.5, 2.7, 4.35, 2.2, C.background2, "M1 what happened");
T(s, "What happened", { x: 0.7, y: 2.85, w: 4, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
T(s, [{ text: `${n(M(1).high_apps)} of ${n(N)} apps landed in High (${r0(M(1).pct_high)}%).`, options: { bullet: true, breakLine: true } },
      { text: `Only ${n(M(1).low_apps)} apps were Low.`, options: { bullet: true, breakLine: true } },
      { text: "The High line sat less than halfway up the scale.", options: { bullet: true } }],
  { x: 0.7, y: 3.25, w: 4, h: 1.55, fontSize: 13, paraSpaceAfter: 6 });
card(s, 5.15, 2.7, 4.35, 2.2, C.background2, "M1 why it matters");
T(s, "Why it matters", { x: 5.35, y: 2.85, w: 4, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
T(s, [{ text: "A minor answer earned 2 of 3 points, almost as much as the worst answer.", options: { bullet: true, breakLine: true } },
      { text: "Like losing almost full marks on a test for a typo. A few small issues added up to High.", options: { bullet: true } }],
  { x: 5.35, y: 3.25, w: 4, h: 1.55, fontSize: 13, paraSpaceAfter: 6 });
s.addNotes("The cut-off for High was 70 out of 150, and even small issues earned nearly full points. So apps with a handful of minor answers crossed 70 and got the same label as apps with real problems.");

// 5. Models 2 and 3 (tried and rejected)
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The journey" });
s.addText("Models 2 and 3: two ideas that did not work", { placeholder: "title" });
const tried = [[2, "Change the weights", "Make every question count the same (5 each).", [`High stayed at ${n(M(2).high_apps)} apps (${r0(M(2).pct_high)}%).`, "Personal data lost its extra weight, which is the opposite of what a bank needs."]],
               [3, "Count the flags", "Also send an app to High if 3 or more questions had any risk answer.", [`High went up to ${n(M(3).high_apps)} apps (${r0(M(3).pct_high)}%).`, "Small issues still counted like big ones, so it made things worse."]]];
tried.forEach(([n, h, idea, res], i) => {
  const x = 0.5 + i * 4.65;
  card(s, x, 1.25, 4.35, 3.65, C.background2, `Model ${n} card`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: 1.45, w: 0.6, h: 0.6, fill: { color: C.accent4 }, line: { type: "none" }, objectName: `Model ${n} badge` });
  T(s, String(n), { x: x + 0.25, y: 1.45, w: 0.6, h: 0.6, fontSize: 20, bold: true, color: C.background1, align: "center", valign: "middle" });
  T(s, h, { x: x + 1.0, y: 1.5, w: 3.2, h: 0.5, fontSize: 18, bold: true, color: C.text2, valign: "middle", fontFace: "Cambria" });
  T(s, "The idea", { x: x + 0.25, y: 2.25, w: 3.9, h: 0.3, fontSize: 12, bold: true, color: C.accent4 });
  T(s, idea, { x: x + 0.25, y: 2.55, w: 3.9, h: 0.6, fontSize: 14 });
  T(s, "What happened", { x: x + 0.25, y: 3.25, w: 3.9, h: 0.3, fontSize: 12, bold: true, color: C.accent3 });
  T(s, res.map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < res.length - 1 } })), { x: x + 0.25, y: 3.55, w: 3.9, h: 1.25, fontSize: 13, paraSpaceAfter: 4 });
});
s.addNotes("Lesson from these two: the questions and their weights were right. Changing them broke what the survey was supposed to measure. The problem was the ruler, not the questions.");

// 6. Model 4
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The journey" });
s.addText("Model 4: keep the weights, change the scale", { placeholder: "title" });
T(s, "New answer points: 0, 0.25, 2, 3, so minor answers barely count. New lines: Low up to 11, High from 90.", { x: 0.5, y: 1.2, w: 9, h: 0.3, fontSize: 13, color: C.accent4 });
scale(s, 11, 90, 150, 1.55, "M4");
stat(s, 0.5, 2.75, 2.85, `${r0(M(4).pct_high)}%`, `rated High (${n(M(4).high_apps)}), down from ${r0(M(1).pct_high)}%`, HEX.low, "M4 stat high");
stat(s, 3.575, 2.75, 2.85, `${r0(M(4).high_flags_that_were_truly_risky_pct)}%`, "of High ratings were truly risky", HEX.low, "M4 stat precise");
stat(s, 6.65, 2.75, 2.85, `${r0(M(4).truly_risky_apps_caught_pct)}%`, "of truly risky apps caught. Some slipped.", HEX.high, "M4 stat caught");
T(s, `Much better balance, but ${r0(100 - M(4).truly_risky_apps_caught_pct)}% of truly risky apps slipped down into Medium.`, { x: 0.5, y: 4.4, w: 9, h: 0.5, fontSize: 15, italic: true, color: C.text2 });
s.addNotes("Changing how much a minor answer counts, and moving the High line to 90, fixed most of the false alarms. But it missed some apps that were risky because of things the 10 questions did not capture.");

// 7. Model 5
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The journey" });
s.addText("Model 5, final: add context points", { placeholder: "title" });
T(s, "Same 10 questions and scale as Model 4, plus two facts about the app:", { x: 0.5, y: 1.2, w: 9, h: 0.35, fontSize: 15 });
card(s, 0.5, 1.7, 4.35, 1.85, C.background2, "Compliance card");
T(s, "Audit scope", { x: 0.75, y: 1.9, w: 3.9, h: 0.35, fontSize: 17, bold: true, color: C.text2, fontFace: "Cambria" });
T(s, "+5 points if the app is in scope for SOC 1, SOC 2, or SOX (any one, not stacked).", { x: 0.75, y: 2.3, w: 3.9, h: 0.65, fontSize: 14 });
T(s, "Auditors are watching it, so a gap costs more.", { x: 0.75, y: 2.95, w: 3.9, h: 0.45, fontSize: 12, italic: true, color: C.accent4 });
card(s, 5.15, 1.7, 4.35, 1.85, C.background2, "Classification card");
T(s, "Data classification", { x: 5.4, y: 1.9, w: 3.9, h: 0.35, fontSize: 17, bold: true, color: C.text2, fontFace: "Cambria" });
const cls = [["General", "+0", HEX.low], ["Limited Access", "+5", HEX.med], ["Confidential", "+10", HEX.high]];
cls.forEach(([n, p, col], i) => {
  const y = 2.25 + i * 0.4;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.4, y, w: 0.75, h: 0.34, rectRadius: 0.06, fill: { color: col }, line: { type: "none" }, objectName: `Class ${n} pill` });
  T(s, p, { x: 5.4, y, w: 0.75, h: 0.34, fontSize: 13, bold: true, color: n === "Limited Access" ? HEX.ink : "FFFFFF", align: "center", valign: "middle" });
  T(s, n, { x: 6.3, y, w: 3, h: 0.34, fontSize: 14, valign: "middle" });
});
stat(s, 0.5, 3.75, 2.85, `${r0(M(5).pct_high)}%`, `rated High (${n(M(5).high_apps)} apps)`, HEX.low, "M5 stat high", 1.3);
stat(s, 3.575, 3.75, 2.85, `${r0(M(5).high_flags_that_were_truly_risky_pct)}%`, "of High ratings truly risky", HEX.low, "M5 stat precise", 1.3);
stat(s, 6.65, 3.75, 2.85, `${r0(M(5).truly_risky_apps_caught_pct)}%`, `of risky apps caught, up from ${r0(M(4).truly_risky_apps_caught_pct)}%`, HEX.low, "M5 stat caught", 1.3);
s.addNotes("The context points act like a tie-breaker. Two apps can answer the survey the same way, but the one holding confidential data under a SOX audit deserves more attention.");

// 8. Side by side
pres.addSection({ title: "Results" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
s.addText("All five models side by side", { placeholder: "title" });
const labels = ["Model 1", "Model 2", "Model 3", "Model 4", "Model 5"];
s.addChart(pres.charts.BAR, [
  { name: "Low", labels, values: comp.map(r => r.pct_low) },
  { name: "Medium", labels, values: comp.map(r => r.pct_medium) },
  { name: "High", labels, values: comp.map(r => r.pct_high) }],
  Object.assign(axis(), { x: 0.5, y: 1.15, w: 6.0, h: 3.85, barDir: "bar", barGrouping: "percentStacked", chartColors: [HEX.low, HEX.med, HEX.high], catAxisOrientation: "maxMin",
    showValue: true, dataLabelPosition: "ctr", dataLabelFormatCode: "0\"%\"", dataLabelColor: "FFFFFF", showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 11, legendColor: HEX.ink,
    valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40, objectName: "Tier mix chart" }));
card(s, 6.8, 1.15, 2.7, 3.85, C.background2, "Takeaway card");
T(s, "The takeaway", { x: 7.0, y: 1.3, w: 2.3, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
T(s, [{ text: "Models 1 to 3 put three out of four apps or more in High.", options: { bullet: true, breakLine: true } },
      { text: "Model 4 balanced it but let some risky apps slip.", options: { bullet: true, breakLine: true } },
      { text: "Model 5 is balanced: High is still the biggest group, Medium is close behind, and Low is real.", options: { bullet: true } }],
  { x: 7.0, y: 1.75, w: 2.3, h: 3.1, fontSize: 13, paraSpaceAfter: 8 });
s.addNotes(`Each bar is the whole portfolio of ${n(N)} apps, split by tier.`);

// 9. Stress test
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
s.addText("Stress test: replaying the survey 1,000 times", { placeholder: "title" });
T(s, "A Monte Carlo test is like replaying a season 1,000 times with small random changes to see if the result holds.", { x: 0.5, y: 1.15, w: 9, h: 0.55, fontSize: 14 });
T(s, [{ text: "Each run, 10% of answers moved one step up or down, like an owner misreading a question.", options: { bullet: true, breakLine: true } },
      { text: "5% of data classifications were recorded one level off.", options: { bullet: true, breakLine: true } },
      { text: `The ${n(N)} apps were reshuffled so every run saw a different mix.`, options: { bullet: true } }],
  { x: 0.5, y: 1.8, w: 4.3, h: 1.9, fontSize: 13, paraSpaceAfter: 8 });
s.addChart(pres.charts.BAR, [{ name: "Average % of apps rated High", labels, values: mc.map(r => r.high_mean) }],
  Object.assign(axis(), { x: 5.1, y: 1.8, w: 4.4, h: 2.6, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [HEX.gray, HEX.gray, HEX.gray, HEX.gray, HEX.low], invertedColors: [HEX.gray], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0\"%\"",
    valAxisHidden: true, valGridLine: { style: "none" }, showTitle: true, title: "Average % of apps rated High across 1,000 runs", titleFontSize: 12, titleColor: HEX.ink, titleFontFace: "+mn-lt", barGapWidthPct: 45, objectName: "High share chart" }));
T(s, `Model 5 held up: its High share stayed between ${r0(MC(5).high_p5)}% and ${r0(MC(5).high_p95)}% in 90% of runs. Small mistakes did not swing the results.`, { x: 0.5, y: 4.5, w: 9, h: 0.55, fontSize: 14, italic: true, color: C.text2 });
s.addNotes(`Model 1 looks steady too, but only because it calls almost everything High, like a clock stuck at noon. Model 5 is steady and balanced. On average only ${MC(5).avg_tier_flip_rate_pct}% of apps changed tier because of small answer mistakes.`);

// 10. Before / after
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
s.addText("Before and after", { placeholder: "title" });
const rows = [["", "Model 1 (original)", "Model 5 (final)"],
  ["Apps rated High", `${n(M(1).high_apps)} (${r0(M(1).pct_high)}%)`, `${n(M(5).high_apps)} (${r0(M(5).pct_high)}%)`],
  ["Apps rated Medium", `${n(M(1).medium_apps)} (${r0(M(1).pct_medium)}%)`, `${n(M(5).medium_apps)} (${r0(M(5).pct_medium)}%)`],
  ["Apps rated Low", `${n(M(1).low_apps)} (${r0(M(1).pct_low)}%)`, `${n(M(5).low_apps)} (${r0(M(5).pct_low)}%)`],
  ["High ratings that were false alarms", `${r0(100 - M(1).high_flags_that_were_truly_risky_pct)}% (2 in 5)`, `${r0(100 - M(5).high_flags_that_were_truly_risky_pct)}% (1 in 20)`]];
s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: {
  bold: i === 0 || j === 0, fontSize: 15, color: i === 0 ? "FFFFFF" : (j === 2 ? HEX.low : HEX.ink),
  fill: { color: i === 0 ? HEX.navy : (i % 2 ? "F0F4F8" : "FFFFFF") }, align: j === 0 ? "left" : "center", valign: "middle", margin: [0, 0.15, 0, 0.15] } }))),
  { x: 0.5, y: 1.3, w: 9, colW: [4.2, 2.4, 2.4], rowH: 0.55, border: { type: "solid", pt: 0.75, color: HEX.grid }, objectName: "Before after table" });
T(s, "Fewer false alarms means review teams spend their time on the apps that actually need it.", { x: 0.5, y: 4.55, w: 9, h: 0.45, fontSize: 15, italic: true, color: C.text2 });
s.addNotes(`Same ${n(N)} apps in both columns. The trade-off: Model 1 caught every risky app only because it called almost everything High. Model 5 still catches ${r0(M(5).truly_risky_apps_caught_pct)}% of them with far fewer false alarms.`);

// 11. Method
pres.addSection({ title: "How it was built" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "How it was built" });
s.addText("How it was built", { placeholder: "title" });
const flow = [["Data", `${n(N)} apps answer 10 risk questions`],
              ["Models", "Score every app five ways"],
              ["Checks", "Compare to reviewer judgment"],
              ["Stress test", "1,000 Monte Carlo runs"],
              ["Story", "Explain it in this deck"]];
flow.forEach(([h, b], i) => {
  const x = 0.5 + i * 1.84;
  card(s, x, 1.35, 1.66, 2.1, C.background2, `Flow ${h}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.53, y: 1.5, w: 0.6, h: 0.6, fill: { color: C.text2 }, line: { type: "none" }, objectName: `Flow ${h} badge` });
  T(s, String(i + 1), { x: x + 0.53, y: 1.5, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
  T(s, h, { x: x + 0.1, y: 2.2, w: 1.46, h: 0.35, fontSize: 15, bold: true, color: C.text2, align: "center" });
  T(s, b, { x: x + 0.12, y: 2.6, w: 1.42, h: 0.8, fontSize: 13, align: "left" });
});
T(s, "Tools: Python (pandas, NumPy), Excel / Google Sheets, and AI prompts (Claude, Copilot) to draft the analysis and the deck.", { x: 0.5, y: 3.8, w: 9, h: 0.6, fontSize: 15 });
s.addNotes("Every number in this deck comes from the code in the GitHub repo, and it can be re-run with one command.");

// 12. Closing
pres.addSection({ title: "Close" });
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Close" });
s.addText("The lesson: fix the ruler, not the questions", { placeholder: "title" });
s.addText("Test every idea against real answers, stress test the winner, and explain it so anyone can follow it.", { placeholder: "body" });
s.addNotes("Close on the principle. The survey questions were sound. The cut-off lines and missing context were the real problem.");

pres.writeFile({ fileName: OUTFILE }).then(async f => { await applyTheme(f, THEME); console.log("wrote", f); });
