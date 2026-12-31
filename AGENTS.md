# Working on NORA

## Mandatory workflow

- Use Graphify before exploring the codebase. Start with `graphify query "<task>"` and add `--seed <symbol>`, `--depth 1`, or `--budget 600` to keep the result focused. If the graph is missing, run the initial build in the [README](README.md#graphify) first.
- Load only the files, line ranges, and design context relevant to the task. Use the graph’s source locations and the README folder map. Follow a named screen to its matching stylesheet and component under `src/`. Avoid whole-repository scans and full graph dumps for scoped changes.
- Before designing, changing, or reviewing UI, read [DESIGN.md](docs/DESIGN.md) and the applicable sections of [PRODUCT.md](docs/PRODUCT.md). Treat the Thembian design system as the source of truth for visual design, components, interface copy, and generated artwork. Apply its NORA guidance and review checks before handing off.
- Run `graphify update .` from the project root after code or structural changes, including file moves, deletions, and changes to screen, component, or controller boundaries. Verify a query for the affected area.
- Preserve the existing architecture, design language, and functionality. Keep `dist/index.html` opening directly from disk via `vite-plugin-singlefile` and preserve role behavior, workflows, and motion unless the task explicitly changes them.
- **Zero Customer / Core Banking Data:** NORA must never store, display, or simulate a customer PII directory, live bank accounts, cardholder profiles, or core-banking transaction tables. Disputes arrive solely with opaque CRM reference IDs (`rawId`, `caseId`) and CRM intake tags (`accountCategory`, `cardType`, `amount`, `crmVerified`, `channel`). Do not include customer names, emails, or customer-facing portals unless explicitly requested.
- **Strict Brand Color Theme:** Use the semantic light and dark tokens in [DESIGN.md](docs/DESIGN.md#3-tokens) for UI surfaces, actions, navigation, charts, highlights, and status indicators. Add needed aliases to the applicable shared token stylesheet and use them in components. The design system takes precedence over legacy prototype values when updating a screen.

## Code conventions

- Keep React components (`.jsx`, no TypeScript) organized under `src/components/` (`login/`, `layout/`, `dashboard/`, `queue/`, `workspace/`, `handback/`, `rules/`, `intake/`, `agent/`, `shared/`).
- Workspace state and shared workflow actions live in `src/state/NoraContext.jsx`. Rules live in `src/engine/rulesEngine.js`, and seed cases, config, and demo users live in `src/data/`.
- Styles live in `src/styles/login/` and `src/styles/workspace/` (kept isolated via `?inline` switching in `src/App.jsx`). Use kebab-case filenames and keep asset paths relative to the file that reads them.
- Extend shared styles for reusable UI and use page styles for screen-specific rules. Keep the scroll progress and reduced-motion styles working when changing layouts.
- When changing routing or case rebuilding, check first-match rule order, role-dependent controls, and whether edited drafts, version, outbox status, and customer feedback survive re-rendering.
- Verify changes with `npm test` and `npm run build`, and verify the affected screen in a desktop browser at 1100 CSS pixels or wider.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Workspace Skills (`.agents/skills/`)

Project-scoped skills are installed in `.agents/skills/` and locked in [skills-lock.json](skills-lock.json). Read the relevant `SKILL.md` before starting a matching task:

- **Coding discipline & React:** `karpathy-guidelines`, `vercel-react-best-practices`, `code-simplification`, `incremental-implementation`, `code-review-and-quality`
- **UI, design & accessibility:** `web-design-guidelines`, `frontend-design`, `frontend-ui-engineering`, `impeccable`, `accessibility-engineering`
- **Testing, debugging & planning:** `test-driven-development`, `debugging-and-error-recovery`, `browser-testing-with-devtools`, `planning-and-task-breakdown`, `spec-driven-development`, `security-and-hardening` (plus full engineering suite under `.agents/skills/`)

