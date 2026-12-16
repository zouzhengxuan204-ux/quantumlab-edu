import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { lang, tr } from "./language";
import { init, useAuth, remember, logout } from "./session";
import Login from "./login";
import "./education.css";
import "./style.css";
import "./mobile.css";
const Studio = lazy(() => import("./studio")),
  Labs = lazy(() => import("./labs")),
  Classroom = lazy(() => import("./classroom")),
  Admin = lazy(() => import("./admin"));
function Redirect() {
  const loc = useLocation();
  useEffect(() => remember(loc.pathname + loc.search), [loc]);
  return <Navigate replace to="/login" />;
}
function Loading() {
  return (
    <div role="status" className="authLoading">
      ◈ QuantumLab ·{" "}
      {tr("Verifying session…", "正在验证登录状态…", "Mengesahkan sesi…")}
    </div>
  );
}
function App() {
  const auth = useAuth();
  if (auth.status === "busy") return <Loading />;
  const ready = auth.status === "ready" && !!auth.owner;
  const denied = (
    <article role="alert">
      {tr("Access denied", "无权访问", "Akses ditolak")}{" "}
      <NavLink to="/">{tr("Laboratory", "实验室", "Makmal")}</NavLink>
    </article>
  );
  return (
    <HashRouter key={auth.owner || "login"}>
      <header className={ready ? "" : "authHeader"}>
        <strong>◈ QuantumLab</strong>
        {ready && (
          <nav>
            <NavLink to="/Classroom">
              {tr("Classroom", "课堂", "Kelas")}
            </NavLink>
            {["Laboratory", "Academy", "BB84", "PQC", "Progress"].map(
              (x, i) => (
                <NavLink key={x} to={i ? "/" + x : "/"}>
                  {tr(
                    x,
                    ["实验室", "学院", "BB84", "PQC", "进度"][i],
                    ["Makmal", "Akademi", "BB84", "PQC", "Kemajuan"][i],
                  )}
                </NavLink>
              ),
            )}
            {auth.role === "administrator" && (
              <NavLink to="/admin">{tr("Admin", "管理", "Admin")}</NavLink>
            )}
          </nav>
        )}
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
        {ready && (
          <>
            <button onClick={() => document.body.classList.toggle("large")}>
              {tr("Present", "演示", "Bentang")}
            </button>
            <button data-testid="logout" onClick={logout}>
              {tr("Logout", "退出", "Log keluar")}
            </button>
          </>
        )}
      </header>
      <Suspense fallback={<Loading />}>
        {ready ? (
          <Routes>
            <Route
              path="/lecturer/:page"
              element={
                auth.role === "lecturer" || auth.role === "administrator" ? (
                  <Classroom />
                ) : (
                  denied
                )
              }
            />
            <Route
              path="/admin"
              element={auth.role === "administrator" ? <Admin /> : denied}
            />
            <Route path="/Classroom" element={<Classroom />} />
            <Route path="/" element={<Studio />} />
            {["Academy", "BB84", "PQC", "Progress"].map((x) => (
              <Route key={x} path={"/" + x} element={<Labs lab={x} />} />
            ))}
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/login" element={<Login issue={auth.issue} />} />
            <Route path="*" element={<Redirect />} />
          </Routes>
        )}
      </Suspense>
    </HashRouter>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
init();
