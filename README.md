# RepoMind

**Repository intelligence for dependency mapping, change-impact analysis, and code Q&A with source citations.**

RepoMind helps developers understand unfamiliar repositories and review changes before shipping them. It builds an evidence-backed dependency graph from source code, traces flows across files, estimates change impact, and answers repository questions with source citations.

Use the web interface for exploration, the CLI for repeatable analysis, and the FastAPI endpoints for integration.

<a href="assets/readme/repositories.png"><img src="assets/readme/repositories.png" width="720" alt="RepoMind frontend showing the repository dashboard and import options"></a>

## What you can do

| Feature | How it helps |
| --- | --- |
| Repository analysis | Import a public GitHub repository, a local folder, or a ZIP archive. Review language coverage, detected components, and unresolved references. |
| Source explorer | Browse files and detected entities, then open the original code at the relevant lines. |
| Dependency graph | Switch between file and entity views. Filter by language, relationship, or confidence, and inspect the evidence behind a connection. |
| Execution tracing | Follow a statically resolved path between components, such as a form, an API request, and its backend handler. |
| Change impact | Check a selected component or Git diff for direct and transitive effects, affected entry points, and suggested tests. |
| API contract analysis | Inspect the request and response keys the analyzer can recover and review which clients may be affected by a change. |
| Repository Q&A | Ask about architecture, components, or change impact and follow the citations back to the source. Offline answers work without an API key. |

## Frontend screenshots

| Dependency graph | Change impact | Repository Q&A |
| :---: | :---: | :---: |
| <a href="assets/readme/dependency-graph.png"><img src="assets/readme/dependency-graph.png" width="235" alt="RepoMind dependency graph with relationship filters and a selected file"></a> | <a href="assets/readme/change-impact.png"><img src="assets/readme/change-impact.png" width="235" alt="RepoMind change-impact report with risk and affected entry points"></a> | <a href="assets/readme/repository-qa.png"><img src="assets/readme/repository-qa.png" width="235" alt="RepoMind repository Q&A with source citations and a code preview"></a> |

The screenshots use the bundled Notes sample. Select an image to view it at full size.

## Tech stack

| Layer | Technologies | Role |
| --- | --- | --- |
| Frontend | React 18, TypeScript, Vite, React Router | Web interface, build tooling, and page navigation |
| Graph visualization | Cytoscape.js | Interactive dependency graph with node selection and filters |
| Backend | Python, FastAPI, Uvicorn, Pydantic | REST API, server, and request and response validation |
| Source analysis | Python AST, Tree-sitter, GitPython | Parse source code, resolve links, and work with Git repositories and diffs |
| Graph and storage | NetworkX, local JSON | Traverse relationships and persist analysis results |
| Retrieval and Q&A | TF-IDF and offline templates, with optional Sentence Transformers and OpenRouter | Retrieve source evidence and generate cited answers |
| Testing | pytest, Vitest, React Testing Library, Playwright | Backend, frontend, and browser verification |

## Getting started

### Requirements

- Python 3.11 or newer. Python 3.13 is recommended.
- Node.js and npm to build or develop the React frontend.
- Git to clone public repositories or analyze changes against a Git ref.

### Install and run on Windows

Run these commands from the repository root in PowerShell.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
$env:PYTHONPATH = 'backend'

npm --prefix frontend ci
npm --prefix frontend run build

python -m repomind.cli serve
```

Open [RepoMind](http://127.0.0.1:8000) or [the API documentation](http://127.0.0.1:8000/docs). Select **Explore demo repository** to start with the sample, or analyze your own repository. The original interface is available at `/legacy` and serves as the fallback when the React build is missing.

On macOS or Linux, create the environment with `python3 -m venv .venv`, activate it with `source .venv/bin/activate`, and use `export PYTHONPATH=backend` before running the remaining commands.

### Frontend development

Keep the API running in one terminal. In a second terminal, run:

```powershell
npm --prefix frontend run dev
```

Open [the Vite development server](http://localhost:5173). It forwards `/api` requests to `http://127.0.0.1:8000`. Set `REPOMIND_API` in the frontend terminal if the API uses a different address.

## CLI examples

Run the CLI from the repository root with the virtual environment and `PYTHONPATH` set as above.

```text
python -m repomind.cli analyze test_apps/login_app
python -m repomind.cli ask test_apps/login_app "How does the login flow work?"
python -m repomind.cli trace test_apps/login_app --source "#login-form" --target UserRepository.find_by_username
python -m repomind.cli impact test_apps/login_app --target UserRepository.find_by_username
python -m repomind.cli graph test_apps/login_app --format graphml -o graph.graphml
```

To inspect changed code in a Git checkout, run `python -m repomind.cli impact . --since HEAD~1`. Use `python -m repomind.cli --help` for the full command list.

## Architecture

1. **Ingestion** discovers supported source files and applies ignore rules and size limits.
2. **Analysis** extracts entities and candidate relationships from Python, JavaScript, HTML, and CSS using Python AST and Tree-sitter.
3. **Resolution** links candidates across files and languages. Relationships record source evidence and confidence. Unresolved references retain a reason.
4. **Graph and analysis services** use NetworkX for graph traversal and export, change-impact analysis, and retrieval for cited Q&A.
5. **Interfaces** expose the results through FastAPI, a Python CLI, and a React, TypeScript, and Vite frontend with Cytoscape.js.

| Path | Purpose |
| --- | --- |
| `backend/repomind/` | Ingestion, analyzers, resolution, graph services, retrieval, API, and CLI |
| `frontend/src/` | React pages, components, and API client |
| `backend/tests/` | Backend unit and integration tests |
| `backend/e2e/` | Browser checks |
| `test_apps/` | Sample repositories and evaluation fixtures |

## Configuration and privacy

Copy [the environment template](.env.example) to `.env` if you need to override the defaults.

| Setting | Purpose |
| --- | --- |
| `REPOMIND_WORKSPACE` | Workspace directory for local analysis data. Defaults to `workspace`. |
| `REPOMIND_LLM_PROVIDER` | Defaults to `template` for offline answers. Use `openrouter` with `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` for optional LLM phrasing. |
| `REPOMIND_ALLOW_EXTERNAL_LLM` | Set to `0` to prevent external LLM requests. |
| `REPOMIND_RETRIEVAL_MODE` | Defaults to offline `tfidf`. Dense and hybrid retrieval require the optional `sentence-transformers` dependency. |
| `REPOMIND_ALLOW_LOCAL_PATHS` | Set to `0` to disable local-folder imports. |

RepoMind analyzes source without executing it. External LLM providers may receive retrieved source excerpts if you enable them. Keep credentials in your local `.env` and run the API on a trusted machine. The API has no built-in authentication.

## Testing and evaluation

```powershell
python -m pytest -c backend/pytest.ini backend/tests
npm --prefix frontend test
npm --prefix frontend run typecheck
python backend/evaluate_ground_truth.py
python backend/benchmark_performance.py
```

For the browser check, build the frontend, install Python Playwright, and run `python backend/e2e/ui_react.py` with Microsoft Edge installed.

Static analysis can miss runtime dispatch, dynamically built routes, or framework-specific behavior. The frontend is written in TypeScript, while repository analysis currently targets Python, JavaScript, HTML, and CSS. Treat inferred paths and impact findings as evidence to review during engineering decisions.

See [Evaluation](EVALUATION.md) for benchmarks and methodology and [Technical handover](HANDOVER.md) for architecture details, design decisions, and limitations.

## Authors

- Anshika Agrawal
- Aman Rai
