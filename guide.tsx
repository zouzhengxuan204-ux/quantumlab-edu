import type { Lesson, Translation } from "./curriculum/schema";
import { tr } from "./language";
export function translate(s: Translation) {
  return tr(s.en, s["zh-CN"], s.ms);
}
export function Guide({ lesson, level }: { lesson: Lesson; level: number }) {
  return (
    <div className="guide">
      <small>
        {tr("Goal", "目标", "Objektif")} · {translate(lesson.objective)}
      </small>
      {level > 0 && (
        <p>
          {tr("Worked example", "例题", "Contoh")} ·{" "}
          <code>{lesson.exercise.example}</code>
        </p>
      )}
      {level === 2 && <pre>{lesson.exercise.python}</pre>}
    </div>
  );
}
