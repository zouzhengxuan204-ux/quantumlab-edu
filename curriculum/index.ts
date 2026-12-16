import raw from "./catalog.json";
import { validate, type Lesson } from "./schema";
export const catalog = validate(raw);
export const { lessons, modules, paths } = catalog;
export const byId = new Map(lessons.map((l) => [l.id, l]));
export function prerequisites(l: Lesson) {
  return l.prerequisites.map((p) =>
    lessons.find((x) => x.concept.id === p.concept)!,
  );
}
export function recommend(
  l: Lesson,
  done: Set<string>,
  order = lessons,
): Lesson | undefined {
  const visited = new Set<string>();
  function missing(x: Lesson): Lesson | undefined {
    if (visited.has(x.id)) return;
    visited.add(x.id);
    for (const parent of prerequisites(x)) {
      const y = missing(parent);
      if (y) return y;
    }
    return done.has(x.id) ? undefined : x;
  }
  for (const p of prerequisites(l)) {
    const y = missing(p);
    if (y) return y;
  }
  visited.add(l.id);
  const n = order.findIndex((x) => x.id === l.id);
  for (const x of [...order.slice(n + 1), ...order.slice(0, n)]) {
    const y = missing(x);
    if (y) return y;
  }
  // After a completed path, continue with an unmet concept in the catalogue.
  if (done.has(l.id)) {
    for (const x of lessons) {
      const y = missing(x);
      if (y) return y;
    }
  }
}
export function search(q: string) {
  const terms = q.toLowerCase().trim().split(/\s+/);
  return lessons.filter((l) => {
    const m = modules.find((x) => x.id === l.module)!;
    const source = [...catalog.academic, ...catalog.github].filter(
      (x) => l.academic.includes(x.id) || l.github.includes(x.id),
    );
    const haystack = [
      l.id,
      l.concept.id,
      l.visualization.model,
      ...Object.values(l.title),
      ...Object.values(m.title),
      ...Object.values(l.concept.summary),
      ...l.formulas.map((f) => f.tex),
      ...source.map((x) => x.name),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}
