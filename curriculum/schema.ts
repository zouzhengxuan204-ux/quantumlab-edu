import { z } from "zod";
import katex from "katex";
import { registered } from "./models";
const text = z.string().trim().min(1),
  id = text.regex(/^[A-Za-z0-9-]+$/);
const localized = z.object({ en: text, "zh-CN": text, ms: text });
const named = z.object({ id, title: localized });
const reference = z.object({
  id,
  name: text,
  url: z.url().startsWith("https://"),
});
const path = named.extend({ modules: z.array(id).min(1) });
const mod = named.extend({ track: z.enum(["core", "elective", "advanced"]) });
const lesson = named.extend({
  id: text.regex(/^QC-\d{2}-\d{3}$/),
  module: id,
  legacy: z.number().int().min(0).max(15).optional(),
  objective: localized,
  concept: z.object({ id, summary: localized }),
  prerequisites: z.array(z.object({ id, concept: id })),
  formulas: z.array(z.object({ id, tex: text })).min(1),
  visualization: z.object({ id, model: text.refine(registered) }),
  experiments: z
    .array(
      z.object({
        id,
        guide: localized,
        lab: z
          .enum([
            "Superposition",
            "Double H",
            "Bell pair",
            "Phase flip",
            "Grover search",
            "noise",
            "Teleportation",
            "BB84",
            "PQC",
            "kem",
            "dsa",
            "bench",
          ])
          .optional(),
      }),
    )
    .min(1),
  exercise: z.object({ id, example: text, python: text }),
  questions: z
    .array(z.object({ id, text: localized, answer: z.number() }))
    .min(1),
  misconception: z.object({ id, correction: localized }),
  academic: z.array(id).min(1),
  github: z.array(id).min(1),
});
export const progressSchema = z.object({
  lesson: id,
  answer: text.max(64),
  version: z.literal(1),
  at: z.number(),
});
export type LearningProgress = z.infer<typeof progressSchema>;
export type LearningPath = z.infer<typeof path>;
export type Module = z.infer<typeof mod>;
export type Lesson = z.infer<typeof lesson>;
export type Concept = Lesson["concept"];
export type Prerequisite = Lesson["prerequisites"][number];
export type Formula = Lesson["formulas"][number];
export type Visualization = Lesson["visualization"];
export type Experiment = Lesson["experiments"][number];
export type Exercise = Lesson["exercise"];
export type Question = Lesson["questions"][number];
export type Misconception = Lesson["misconception"];
export type AcademicReference = z.infer<typeof reference>;
export type OpenSourceReference = AcademicReference;
export type Translation = z.infer<typeof localized>;
const schema = z.object({
  schemaVersion: z.literal(1),
  paths: z.array(path).min(1),
  modules: z.array(mod).min(1),
  lessons: z.array(lesson).min(1),
  academic: z.array(reference),
  github: z.array(reference),
});
export function validate(data: unknown) {
  const c = schema.parse(data),
    seen = new Set<string>(),
    done = new Set<string>(),
    active = new Set<string>();
  function check(ok: boolean, why: string) {
    if (!ok) throw Error(why);
  }
  function unique(row: { id: string }) {
    check(!seen.has(row.id), "Duplicate " + row.id);
    seen.add(row.id);
  }
  const all = [
    ...c.paths,
    ...c.modules,
    ...c.academic,
    ...c.github,
    ...c.lessons,
  ];
  all.forEach(unique);
  for (const p of c.paths) {
    check(
      new Set(p.modules).size === p.modules.length,
      "Repeated module in " + p.id,
    );
    for (const m of p.modules)
      check(
        c.modules.some((r) => r.id === m),
        "Unknown module " + m,
      );
  }
  for (const m of c.modules)
    check(
      c.lessons.some((r) => r.module === m.id) &&
        c.paths.some((p) => p.modules.includes(m.id)),
      "Unreachable or empty " + m.id,
    );
  const map = new Map(c.lessons.map((l) => [l.concept.id, l]));
  function visit(l: Lesson) {
    if (done.has(l.id)) return;
    check(!active.has(l.id), "Cycle at " + l.id);
    active.add(l.id);
    for (const e of l.prerequisites) {
      const dep = map.get(e.concept);
      if (!dep) throw Error("Unknown concept " + e.concept);
      visit(dep);
    }
    active.delete(l.id);
    done.add(l.id);
  }
  for (const l of c.lessons) {
    [
      l.concept,
      l.visualization,
      l.exercise,
      l.misconception,
      ...l.prerequisites,
      ...l.formulas,
      ...l.experiments,
      ...l.questions,
    ].forEach(unique);
    if (l.legacy !== undefined) {
      unique({ id: "legacy-" + l.legacy });
      check(
        l.id === "QC-01-" + String(l.legacy + 1).padStart(3, "0"),
        "Legacy answer would move to " + l.id,
      );
    }
    check(
      new Set(l.prerequisites.map((p) => p.concept)).size ===
        l.prerequisites.length,
      "Repeated prerequisite in " + l.id,
    );
    check(
      l.module === "M" + l.id.slice(3, 5) &&
        c.modules.some((m) => m.id === l.module),
      "Missing module " + l.id,
    );
    for (const type of ["academic", "github"] as const)
      check(
        l[type].every((k) => c[type].some((r) => r.id === k)),
        "Broken reference " + l.id,
      );
    for (const f of l.formulas)
      katex.renderToString(f.tex, { throwOnError: true, trust: false });
    visit(l);
  }
  return c;
}
