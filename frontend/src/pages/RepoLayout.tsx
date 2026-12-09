import { Link, NavLink, Outlet, useMatch, useOutletContext, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { RepoSummary } from "../api/types";
import { useAsync } from "../hooks/useAsync";
import { Async } from "../components/ui";

export interface RepoCtx { id: string; repo: RepoSummary }
export const useRepo = () => useOutletContext<RepoCtx>();

const DEMO_STEPS = [
  ["Inspect the feature", "explorer", { file: "static/js/notes.js" }],
  ["Trace note creation", "trace", { source: "html:static/index.html:#note-form", target: "python:repositories/note_repository.py:NoteRepository.insert" }],
  ["Review change impact", "impact", { target: "python:services/note_service.py:NoteService._validate" }],
] as const;

function DemoWalkthrough({ base }: { base: string }) {
  const route = useMatch("/repo/:id/:view");
  const view = route?.params.view;
  return (
    <section className="card demo-guide" aria-label="Notes demo walkthrough">
      <h2>Demo walkthrough · Create a note</h2>
      <nav className="row" aria-label="Demo steps">
        {DEMO_STEPS.map(([label, path, params], index) => (
          <NavLink key={path} className="btn secondary small" to={`${base}/${path}?${new URLSearchParams(params)}`} end>
            {index + 1}. {label}
          </NavLink>
        ))}
      </nav>
      {view === "explorer" && <p>Find <code>addNote</code> in the browser code and see where it sends the note.</p>}
      {view === "trace" && <p>Click <strong>Trace</strong> to follow the form submission through JavaScript and the API to the repository that stores the note.</p>}
      {view === "impact" && <p>See what could be affected if you change how <code>NoteService._validate</code> checks a note title.</p>}
    </section>
  );
}

/** Loads the repository once; every tab below receives it through the outlet context. */
export function RepoLayout() {
  const { id = "" } = useParams();
  const overview = useMatch("/repo/:id");
  const state = useAsync(() => api.repository(id), [id]);
  return (
    <Async state={state}>
      {(repo) => (
        <>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Repositories</Link><span aria-hidden="true">/</span>
            {overview ? <span aria-current="page">{repo.name}</span> : <Link to={`/repo/${encodeURIComponent(id)}`}>{repo.name}</Link>}
          </nav>
          {!overview && <div className="repo-context muted small mono" title={repo.origin}>{repo.origin}</div>}
          {id === "repomind-demo-notes" && <DemoWalkthrough base={`/repo/${encodeURIComponent(id)}`} />}
          <Outlet context={{ id, repo } satisfies RepoCtx} />
        </>
      )}
    </Async>
  );
}
