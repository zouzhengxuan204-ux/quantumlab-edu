import { useState } from "react";
import { db } from "./session";
import { tr as t } from "./language";
export default function Admin() {
  const [message, set] = useState("");
  return (
    <article className="school">
      <h1>{t("Lecturer permissions", "教师授权", "Kebenaran pensyarah")}</h1>
      <p>
        {t(
          "Enter the verified account ID. Administrator access requires a database administrator.",
          "输入已验证的账号 ID。管理员身份需由数据库管理员授予。",
          "Masukkan ID akaun disahkan. Akses pentadbir diberikan oleh pentadbir pangkalan data.",
        )}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const { error } = await db!.rpc("set_lecturer", {
            target: data.get("id"),
            enabled: data.get("role") === "lecturer",
          });
          set(
            error
              ? t(
                  "Check the ID and permissions.",
                  "请检查 ID 和权限。",
                  "Semak ID dan kebenaran.",
                )
              : t("Role updated", "角色已更新", "Peranan dikemas kini"),
          );
        }}
      >
        <label>
          {t("Account UUID", "账号 UUID", "UUID akaun")}
          <input name="id" required autoComplete="off" />
        </label>
        <select name="role" aria-label={t("Role", "角色", "Peranan")}>
          <option value="lecturer">{t("Lecturer", "教师", "Pensyarah")}</option>
          <option value="student">{t("Student", "学生", "Pelajar")}</option>
        </select>
        <button>{t("Update role", "更新角色", "Kemas kini peranan")}</button>
      </form>
      <p role="status">{message}</p>
    </article>
  );
}
