import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route, NavLink } from "react-router-dom";
import { lazy, Suspense } from "react";
const Studio = lazy(() => import("./studio")),
  Labs = lazy(() => import("./labs")),
  Classroom = lazy(() => import("./classroom"));
import { lang, tr } from "./language";
import "./education.css";
const cloud = !!(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);
import "./style.css";
import "./mobile.css";
function App() {
  return (
    <HashRouter>
      <header>
        <strong>◈ QuantumLab</strong>
        <nav>
          {cloud && (
            <NavLink to="/Classroom">
              {tr("Classroom", "课堂", "Kelas")}
            </NavLink>
          )}
          {["Laboratory", "Academy", "BB84", "PQC", "Progress"].map((x, i) => (
            <NavLink key={x} to={i ? "/" + x : "/"}>
              {tr(
                x,
                ["实验室", "学院", "BB84", "PQC", "进度"][i],
                ["Makmal", "Akademi", "BB84", "PQC", "Kemajuan"][i],
              )}
            </NavLink>
          ))}
        </nav>
        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => {
            localStorage.setItem(
              "language",
              ["en", "zh-CN", "ms"][+e.target.value],
            );
            location.reload();
          }}
        >
          <option value="0">English</option>
          <option value="1">简体中文</option>
          <option value="2">Melayu</option>
        </select>
        <button onClick={() => document.body.classList.toggle("light")}>
          ◐ {tr("Theme", "主题", "Tema")}
        </button>
        <button onClick={() => document.body.classList.toggle("large")}>
          {tr("Present", "演示", "Bentang")}
        </button>
      </header>
      <Suspense
        fallback={
          <p role="status">{tr("Loading…", "加载中…", "Memuatkan…")}</p>
        }
      >
        <Routes>
          {cloud && <Route path="/lecturer/:page" element={<Classroom />} />}
          {cloud && <Route path="/Classroom" element={<Classroom />} />}
          <Route
            path="/"
            element={
              cloud && location.search.includes("recover=1") ? (
                <Classroom />
              ) : (
                <Studio />
              )
            }
          />
          <Route
            path="/:lab"
            element={
              cloud && location.search.includes("recover=1") ? (
                <Classroom />
              ) : (
                <Labs />
              )
            }
          />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
