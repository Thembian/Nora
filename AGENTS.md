# Working on NORA

## Mandatory workflow

- Use Graphify before exploring the codebase. Start with `graphify query "<task>"` and add `--seed <symbol>`, `--depth 1`, or `--budget 600` to keep the result focused. If the graph is missing, run the initial build in the [README](README.md#graphify) first.
- Load only the files, line ranges, and design context relevant to the task. Use the graph’s source locations and the README folder map. Follow a named screen to its matching stylesheet and `NORA.actions` handler when needed. Avoid whole-repository scans and full graph dumps for scoped changes.
- Use the applicable sections of [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) for UI development and review.
- Run `graphify update .` from the project root after code or structural changes, including file moves, deletions, and changes to screen, component, or controller boundaries. Verify a query for the affected area.
- Preserve the existing architecture, design language, and functionality. Keep the mockup opening directly from disk and preserve role behavior, workflows, and motion unless the task explicitly changes them.
- **Zero Customer / Core Banking Data:** NORA must never store, display, or simulate a customer PII directory, live bank accounts, cardholder profiles, or core-banking transaction tables. Disputes arrive solely with opaque CRM reference IDs (`rawId`, `caseId`) and CRM intake tags (`accountCategory`, `cardType`, `amount`, `crmVerified`, `channel`). Do not include customer names, emails, or customer-facing portals unless explicitly requested.
- **Strict Brand Color Theme:** All UI surfaces, primary actions, active navigation pills, charts, and highlights must strictly follow the NORA / Thembian logo palette defined in [DESIGN.md](DESIGN.md) and `components/login/styles/base.css`: Deep Navy (`#04163d`), Primary Navy (`#072462`), and Warm Amber/Gold (`#f6a64c` / `#fff8eb`) on clean neutral surfaces (`#f4f5f7` / `#ffffff`). Do not replace primary Navy/Amber controls or active states with generic black (`#111827`) or off-brand primary colors.

## Code conventions

- Keep page renderers and screen-specific styles in their folders under `components/`. Workspace state and shared workflow actions live in `prototype/js/state.js` and `prototype/js/actions.js`. Rules live in `prototype/js/rules-engine.js` and seed cases and rule defaults in `prototype/js/data.js`.
- Maintain direct opening of `nora_app_mockup.html` from disk. Load deferred scripts in dependency order before `prototype/js/app.js`. Keep the sign-in integration on `NORA.actions` and follow existing handler conventions in the workspace. Use kebab-case filenames and keep asset paths relative to the HTML or stylesheet that reads them.
- Extend shared styles for reusable UI and use page styles for screen-specific rules. Keep the simulation stage transition, scroll progress, and reduced-motion styles working when changing layouts.
- When changing routing or case rebuilding, check first-match rule order, role-dependent controls, and whether edited drafts, version, outbox status, and customer feedback survive re-rendering.
- Verify the affected screen in a desktop browser at 1100 CSS pixels or wider. For cross-cutting changes, check sign-in for each role, simulation playback and stepping, queue search and filters, rule previews and saves, dialog dismissal and submission, CRM handback, feedback, and sign-out.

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
