import { useEffect, useState } from "react";
import { NavLink, Outlet, useMatch } from "react-router-dom";
import { GitHubIcon } from "./GitHubIcon";

export const REPO_TABS = [
  ["", "Overview"], ["explorer", "Explorer"], ["graph", "Graph"], ["trace", "Trace"],
  ["impact", "Impact"], ["contracts", "API contracts"], ["chat", "Ask"],
] as const;

function useTheme() {
  const [theme, setTheme] = useState<string>(() => { try { return localStorage.getItem("theme") ?? "dark"; } catch { return "dark"; } });
  useEffect(() => {
    if (theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch { /* private mode */ }
  }, [theme]);
  return [theme, setTheme] as const;
}

export function Layout() {
  const inRepo = useMatch("/repo/:id/*");
  const id = inRepo?.params.id;
  const [theme, setTheme] = useTheme();
  return (
    <div className="shell">
      <header className="app-header">
        <NavLink to="/" className="brand">
          <GitHubIcon className="brand-icon" />
          RepoMind
        </NavLink>
        <label className="field theme-control">
          Theme
          <select value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
      </header>
      <aside className="sidebar">
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Repositories</NavLink>
          {id && (
            <>
              <div className="nav-label">Current repository</div>
              {REPO_TABS.map(([path, label]) => (
                <NavLink key={path} to={`/repo/${encodeURIComponent(id)}${path ? `/${path}` : ""}`} end={path === ""}>{label}</NavLink>
              ))}
            </>
          )}
        </nav>
      </aside>
      <main className="main"><div className="content"><Outlet /></div></main>
    </div>
  );
}
