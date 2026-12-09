import { Children, type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { api } from "../api/client";
import type { Answer } from "../api/types";
import { CodeView } from "../components/CodeView";
import { Badge, ErrorNotice, Spinner, parseCitation } from "../components/ui";
import { useRepo } from "./RepoLayout";

type Turn = { role: "user"; text: string } | { role: "assistant"; answer: Answer };

const SUGGESTIONS = ["What is the purpose of this repository?", "Explain the architecture", "Which technologies does it use?", "What happens when the user clicks login?"];

function AnswerView({ repoId, a }: { repoId: string; a: Answer }) {
  const [open, setOpen] = useState<string | null>(null);
  const cite = open ? parseCitation(open) : null;

  function renderReferences(children: ReactNode) {
    return Children.map(children, (child) => {
      if (typeof child !== "string") return child;
      return child.split(/(\[[^\[\]\n]+:\d+(?:-\d+)?\])/g).map((part, index) => {
        const reference = part.slice(1, -1);
        if (index % 2 === 0 || !a.citations.includes(reference)) return part;
        return <button key={index} type="button" className="inline-cite" onClick={() => setOpen(reference)}>{reference}</button>;
      });
    });
  }

  return (
    <div className={`msg answer-message${cite ? " source-open" : ""}`} aria-label="Answer">
      <div className="answer-body">
        {!a.grounded && <Badge tone="warn">not grounded</Badge>}
        <div className="answer">
          <Markdown skipHtml disallowedElements={["img"]} components={{
            p: ({ children }) => <p>{renderReferences(children)}</p>,
            li: ({ children }) => <li>{renderReferences(children)}</li>,
            strong: ({ children }) => <strong>{renderReferences(children)}</strong>,
            em: ({ children }) => <em>{renderReferences(children)}</em>,
          }}>{a.answer}</Markdown>
        </div>
        {a.warnings.map((w) => <div key={w} className="notice small" style={{ marginTop: 8 }}>{w}</div>)}
      </div>
      {a.citations.length > 0 && (
        <aside className="answer-sources" aria-label="Answer sources">
          <div className="source-header">
            <h2>Sources</h2>
            {cite && <button type="button" className="btn secondary small" onClick={() => setOpen(null)}>Close source</button>}
          </div>
          <div className="source-list">
            {a.citations.map((c) => <button key={c} type="button" className="cite" aria-pressed={open === c} onClick={() => setOpen(open === c ? null : c)}>{c}</button>)}
          </div>
          {cite && <CodeView key={open} repoId={repoId} file={cite.file} start={Math.max(1, cite.start - 2)} end={cite.end + 2} highlight={[cite.start, cite.end]} />}
        </aside>
      )}
    </div>
  );
}

export function ChatPage() {
  const { id } = useRepo();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { setTurns([]); setError(null); }, [id]);                 // a new repository starts a new conversation
  useEffect(() => { end.current?.scrollIntoView?.({ block: "end" }); }, [turns, busy]);

  async function send(question: string) {
    if (!question.trim() || busy) return;
    setTurns((t) => [...t, { role: "user", text: question }]); setText(""); setBusy(true); setError(null);
    try { const answer = await api.ask(id, question); setTurns((t) => [...t, { role: "assistant", answer }]); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    finally { setBusy(false); }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void send(text); };

  return (
    <div className="chat">
      <div><h1>Ask about this repository</h1>
        <div className="muted">Answers are built from facts found in the code and cite their sources. If nothing relevant is found, RepoMind says so instead of guessing.</div></div>
      {turns.length === 0 && <div className="chips">{SUGGESTIONS.map((s) => <button key={s} className="chip" onClick={() => void send(s)}>{s}</button>)}</div>}
      {turns.map((t, i) => t.role === "user" ? <div key={i} className="msg user">{t.text}</div> : <AnswerView key={i} repoId={id} a={t.answer} />)}
      {busy && <div className="row muted"><Spinner /> Thinking…</div>}
      {error && <ErrorNotice message={error} />}
      <form className="row" onSubmit={submit} style={{ position: "sticky", bottom: 0, background: "var(--bg)", padding: "8px 0" }}>
        <input type="text" className="grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question, e.g. “What breaks if I change get_user?”" aria-label="Question" maxLength={2000} />
        <button className="btn" disabled={busy || !text.trim()}>Ask</button>
      </form>
      <div ref={end} />
    </div>
  );
}
