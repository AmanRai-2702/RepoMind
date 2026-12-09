import { api } from "../api/client";
import { Link } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { Async, Bars, Badge, Stat } from "../components/ui";
import { useRepo } from "./RepoLayout";

export function OverviewPage() {
  const { id, repo } = useRepo();
  const overview = useAsync(() => api.overview(id), [id]);
  const unresolved = Object.values(repo.unresolved_counts_by_reason).reduce((a, b) => a + b, 0);
  return (
    <div className="stack">
      <header className="repo-hero">
        <div className="eyebrow">Repository overview</div>
        <h1>{repo.name}</h1>
        <p className="mono" title={repo.origin}>{repo.origin}</p>
        <Link className="btn" to="graph">Explore graph <span aria-hidden="true">↗</span></Link>
        <svg className="hero-graph" viewBox="0 0 330 240" aria-hidden="true">
          <g fill="none" stroke="#ad95ff" strokeWidth="1.4" opacity=".72">
            <path d="M39 120H83L124 70H185L227 38H295M83 120H186L227 92H302M83 120L124 173H185L227 203H301M186 120L227 147H302M185 70V120M185 173V120" />
          </g>
          <g fill="#272040" stroke="#aa96ff" strokeWidth="1.5">
            <rect x="25" y="106" width="28" height="28" rx="8" /><rect x="66" y="103" width="34" height="34" rx="9" />
            <rect x="113" y="59" width="22" height="22" rx="6" /><rect x="113" y="162" width="22" height="22" rx="6" />
            <rect x="173" y="107" width="26" height="26" rx="7" />
          </g>
          <g fill="#75e4da">
            <circle cx="295" cy="38" r="4" /><circle cx="302" cy="92" r="4" />
            <circle cx="302" cy="147" r="4" /><circle cx="301" cy="203" r="4" />
          </g>
        </svg>
      </header>
      <div className="grid cols-4">
        <Stat label="Source files" value={repo.source_file_count} hint={`${repo.file_count} files in total`} />
        <Stat label="Entities" value={repo.entity_count.toLocaleString()} />
        <Stat label="Relationships" value={repo.relationship_count.toLocaleString()} />
        <Stat label="Unresolved links" value={unresolved.toLocaleString()} hint="calls RepoMind could not connect" />
      </div>

      {repo.analysis_errors.length > 0 && (
        <div className="notice" role="alert">
          <b>{repo.analysis_errors.length} file(s) could not be fully analysed:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{repo.analysis_errors.slice(0, 5).map((e) => <li key={e} className="mono small">{e}</li>)}</ul>
        </div>
      )}

      <div className="grid cols-2">
        <div className="card"><h2>Source languages</h2><Bars data={repo.language_counts} /></div>
        <div className="card">
          <h2>Where to start</h2>
          <Link className="workspace-link" to="graph"><span><strong>Dependency graph</strong><small>See how files and entities connect</small></span><span aria-hidden="true">↗</span></Link>
          <Link className="workspace-link" to="impact"><span><strong>Change impact</strong><small>See what a code change could affect</small></span><span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <div className="grid cols-2">
        <div className="card"><h2>Entities by type</h2><Bars data={repo.entity_counts_by_type} /></div>
        <div className="card">
          <h2>Relationships by type</h2><Bars data={repo.relationship_counts_by_type} />
        </div>
        <div className="card">
          <h2>How sure is each link?</h2>
          <Bars data={repo.relationship_counts_by_kind} />
          <p className="small muted" style={{ marginBottom: 0 }}>
            <Badge tone="detected">detected</Badge> read directly from code · <Badge tone="inferred">inferred</Badge> resolved by rules · <Badge tone="heuristic">heuristic</Badge> a labelled guess.
          </p>
        </div>
      </div>

      <div className="card">
        <h2>What this repository is</h2>
        <Async state={overview}>
          {(o) => (
            <>
              {o.headline && <p><b>{o.headline}</b></p>}
              <ol style={{ paddingLeft: 20, margin: 0 }}>
                {o.facts.map((f, i) => (
                  <li key={i} style={{ marginBottom: 8 }}>
                    {f.text} {f.citation && <span className="cite">{f.citation}</span>}
                    {f.snippet && <div className="snippet" style={{ marginTop: 4 }}>{f.snippet}</div>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </Async>
      </div>
    </div>
  );
}
