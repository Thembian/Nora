# NORA mockup

Open `nora_app_mockup.html` in a desktop browser at 1100 CSS pixels or wider. The demo runs directly from disk with no build step, package install, or backend. It opens at the NORA login on each reload and saves workspace changes in browser storage when available. Use **Demo Controls → Reset Demo** to restore the sample cases and rules. Google Fonts are optional.

| Path | What belongs here |
| --- | --- |
| `nora_app_mockup.html` | Document shell, asset loading order, and mount points |
| `index.html` | Alternate entry point that opens the mockup |
| `components/login/` | Staff sign-in scripts, styles, demo users, and background image |
| `components/sidebar/`, `components/dashboard/` | Navigation sidebar and dashboard views |
| `components/crm-intake/`, `components/disputes-queue/`, `components/case-workspace/` | Intake, queue, and case review |
| `components/crm-handback/`, `components/rules-policy/`, `components/agent-trace/` | CRM handback, policy administration, and Nora processing trace |
| `prototype/js/app.js` | Login integration, session switching, and workspace rendering |
| `prototype/js/` | Shared demo state, actions, and rule engine |
| `prototype/styles/` | Shared workspace styles and the component stylesheet imports |
| `assets/` | Shared NORA mark and favicon |

Sign in as Sam, Priya, or David to reach the Live Dashboard. Demo Controls also offers Tech Ops, Executive, and Nora’s guided walkthrough. Open CRM Intake to run a sample dispute, review the result in the queue, and inspect the routing trace. The Rules Admin can draft policy changes for L2 approval. CRM Handback shows approved replies and simulated closure feedback.

## Agent tools

These tools are for development and review. The mockup still runs directly from disk.

### Graphify

The official Python package is `graphifyy`. From the project root, install the CLI with uv and register the Codex skill locally. [Official Graphify setup](https://github.com/Graphify-Labs/graphify#install)

```powershell
uv tool install graphifyy
graphify install --project --platform codex
```

Query the included graph before opening source files. Start from a known symbol when possible. The [graph report](graphify-out/GRAPH_REPORT.md) and [interactive graph](graphify-out/graph.html) are available for architecture reviews.

```powershell
graphify query "How are dispute cases routed?" --seed evalRule --depth 1 --budget 600
graphify update .
```

To recreate the included graph, run `graphify extract . --code-only` followed by `graphify cluster-only . --no-label`. This build uses local AST extraction without an API key. It indexes JavaScript symbols and calls. CSS, image assets, and design documents are outside the graph, and some dynamic `NORA.actions` links may need a targeted source read. Use `.graphifyignore` to keep generated files and reference materials out of the next build.
