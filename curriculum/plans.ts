import { z } from "zod";
import { byId, lessons, paths, prerequisites } from "./index";
import type { Lesson } from "./schema";
const sequence = z
  .array(z.string().refine((id) => byId.has(id)))
  .min(1)
  .max(lessons.length)
  .refine((ids) => new Set(ids).size === ids.length);
export const portablePlan = z
  .object({
    version: z.literal(1),
    title: z.string().trim().min(1).max(80),
    steps: sequence,
  })
  .strict();
export const planSchema = portablePlan.extend({ id: z.uuid() });
export type Plan = z.infer<typeof planSchema>;
export type Route = { id: string; label: string; order: Lesson[] };
export function routes(
  plans: Plan[],
  translate: (title: Lesson["title"]) => string,
): Route[] {
  return [
    ...paths.map((p) => ({
      id: p.id,
      label: translate(p.title),
      order: p.modules.flatMap((m) => lessons.filter((l) => l.module === m)),
    })),
    ...plans.map((p) => ({
      id: p.id,
      label: "★ " + p.title,
      order: p.steps.map((id) => byId.get(id)!),
    })),
  ];
}
// Keep the selected order where possible. Each missing ancestor precedes its first dependent.
export function completeSequence(ids: string[]) {
  const done = new Set<string>();
  function visit(l: Lesson) {
    if (done.has(l.id)) return;
    prerequisites(l).forEach(visit);
    done.add(l.id);
  }
  ids.forEach((id) => visit(byId.get(id)!));
  return [...done];
}
export function move(ids: string[], i: number, delta: number) {
  const j = i + delta;
  if (i < 0 || i >= ids.length || j < 0 || j >= ids.length) return ids;
  const copy = ids.slice();
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}
function key(owner: string) {
  if (!owner) throw Error("Authentication required");
  return "ql:plans:v1:" + owner;
}
export function loadPlans(owner: string): Plan[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key(owner)) || "[]");
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    return data.flatMap((item) => {
      const result = planSchema.safeParse(item);
      if (!result.success || seen.has(result.data.id)) return [];
      seen.add(result.data.id);
      return [result.data];
    });
  } catch {
    return [];
  }
}
export function storePlan(owner: string, plan: Plan) {
  const row = planSchema.parse(plan);
  const plans = [row, ...loadPlans(owner).filter((p) => p.id !== row.id)];
  localStorage.setItem(key(owner), JSON.stringify(plans));
  return plans;
}
