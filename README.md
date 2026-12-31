# NORA — Northbridge Dispute Operations

React + Vite (JavaScript) desktop demo for bank dispute workflows. Run `npm run dev` for local development, or `npm run build` to generate a self-contained `dist/index.html` (via `vite-plugin-singlefile`) that opens directly from disk.

On the sign-in screen, use **Demo access** in the footer to fill demo credentials for a staff role and sign in. Workspace changes persist in `localStorage`. Use **Demo Controls → Reset Demo** to restore the sample cases and rules.

```powershell
npm install
npm run dev
npm test
npm run build
```

| Path | What belongs here |
| --- | --- |
| `index.html`, `vite.config.js` | Vite entry shell and single-file build configuration |
| `src/components/` | React UI screens (`login/`, `layout/`, `dashboard/`, `queue/`, `workspace/`, `handback/`, `rules/`, `intake/`, `agent/`, `shared/`) |
| `src/state/NoraContext.jsx` | Centralized workspace state, `localStorage` persistence, and workflow actions |
| `src/engine/rulesEngine.js` | Deterministic first-match routing engine and risk/sentiment helpers |
| `src/data/` | Demo users, UI config, and seed cases/rulesets |
| `src/styles/` | Isolated `login/` and `workspace/` stylesheets |
| `src/assets/`, `public/` | Brand mark and login imagery |
| `docs/` | [DESIGN.md](docs/DESIGN.md) (Thembian design system) and [PRODUCT.md](docs/PRODUCT.md) |
| `tests/` | Node unit tests (`npm test`) |
| `.agents/skills/` | Project-scoped AI agent skills (`karpathy-guidelines`, `vercel-react-best-practices`) |

## Agent tools

- **Graphify**: Query `graphify-out/` before exploring source files, and run `graphify update .` after code or structural changes. See [AGENTS.md](AGENTS.md) and [GRAPH_REPORT.md](graphify-out/GRAPH_REPORT.md).
- **Skills**: Project skills are installed in `.agents/skills/`.
