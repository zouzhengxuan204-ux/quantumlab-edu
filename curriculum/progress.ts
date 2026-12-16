import { useEffect, useState } from "react";
import { db } from "../session";
import { lessons, byId } from "./index";
import { progressSchema, type LearningProgress } from "./schema";
type Results = Record<string, LearningProgress>;
export const correct = (id: string, a: string) => {
  const l = byId.get(id);
  return (
    !!l && !!a.trim() && Math.abs(Number(a) - l.questions[0].answer) < 1e-7
  );
};
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
function local(owner: string) {
  const data: Results = {};
  for (const l of lessons) {
    const parsed = progressSchema.safeParse(
      read("ql:answer:" + owner + ":" + l.id),
    );
    if (parsed.success && parsed.data.lesson === l.id) data[l.id] = parsed.data;
  }
  return data;
}
export function useProgress(owner: string) {
  const [rows, set] = useState(() => local(owner)),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    Promise.all([
      db!.from("foundation_answers").select("topic,answer").eq("owner", owner),
      db!
        .from("curriculum_answers")
        .select("lesson,answer,version,updated_at")
        .eq("owner", owner),
    ]).then(([legacy, current]) => {
      if (!active) return;
      fail(!!current.error || !!legacy.error);
      set((old) => {
        const data = { ...old };
        for (const x of legacy.data || []) {
          const l = lessons.find((l) => l.legacy === x.topic);
          if (l && !data[l.id])
            data[l.id] = { lesson: l.id, answer: x.answer, version: 1, at: 0 };
        }
        for (const x of current.data || []) {
          const p = progressSchema.safeParse({
            ...x,
            at: Date.parse(x.updated_at),
          });
          if (
            p.success &&
            byId.has(x.lesson) &&
            (!data[x.lesson] || p.data.at >= data[x.lesson].at)
          )
            data[x.lesson] = p.data;
        }
        return data;
      });
    });
    return () => {
      active = false;
    };
  }, [owner]);
  async function save(lesson: string, answer: string) {
    const row = progressSchema.parse({
      lesson,
      answer,
      at: Date.now(),
      version: 1,
    });
    set((old) => ({ ...old, [lesson]: row }));
    try {
      localStorage.setItem(
        "ql:answer:" + owner + ":" + lesson,
        JSON.stringify(row),
      );
    } catch {}
    const { error } = await db!.from("curriculum_answers").upsert(
      {
        owner,
        lesson,
        answer,
        version: 1,
        updated_at: new Date(row.at).toISOString(),
      },
      { onConflict: "owner,lesson" },
    );
    fail(!!error);
    return !error;
  }
  const done = new Set(
    Object.values(rows)
      .filter((r) => correct(r.lesson, r.answer))
      .map((r) => r.lesson),
  );
  return { rows, save, done, failed };
}
