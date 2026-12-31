# Graph Report - Nora  (2026-12-31)

## Corpus Check
- 31 files · ~45,282 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 18, (none) 3, .ico 1)
- WARNING: 22 of 72 files seen (31%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 169 nodes · 517 edges · 9 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6e57869d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- rulesEngine.js
- NoraContext.jsx
- CaseWorkspace.jsx
- App.jsx
- useExposureHero.js
- AppShell.jsx
- Sidebar.jsx
- useNora
- package.json

## God Nodes (most connected - your core abstractions)
1. `useNora()` - 29 edges
2. `money()` - 22 edges
3. `evalRule()` - 21 edges
4. `react` - 21 edges
5. `CaseWorkspace()` - 20 edges
6. `AgentTrace()` - 18 edges
7. `classifyBucket()` - 17 edges
8. `effectiveQueue()` - 15 edges
9. `getSentiment()` - 13 edges
10. `AppShell()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `HandoffModal()` --calls--> `money()`  [EXTRACTED]
  src/components/layout/Modals.jsx → src/utils/format.js
- `RuleEditorModal()` --calls--> `getRulesetById()`  [EXTRACTED]
  src/components/layout/Modals.jsx → src/engine/rulesEngine.js
- `AppShell()` --calls--> `ModalHost()`  [EXTRACTED]
  src/components/layout/AppShell.jsx → src/components/layout/Modals.jsx
- `CrmIntake()` --calls--> `classifyBucket()`  [EXTRACTED]
  src/components/intake/CrmIntake.jsx → src/engine/rulesEngine.js
- `CrmIntake()` --calls--> `useNora()`  [EXTRACTED]
  src/components/intake/CrmIntake.jsx → src/state/NoraContext.jsx

## Import Cycles
- None detected.

## Communities (9 total, 0 thin omitted)

### Community 0 - "rulesEngine.js"
Cohesion: 0.34
Nodes (12): CrmIntake(), RulesPolicy(), STATUS_META, buildTenSampleDisputes(), RAW_TEMPLATES, buildRuleTrace(), evalRule(), evalSingleRule() (+4 more)

### Community 1 - "NoraContext.jsx"
Cohesion: 0.17
Nodes (15): CATEGORY_RULESETS, DASH_SERIES, INITIAL_CASES, INITIAL_RULESETS, SIM_PRESETS, roleCanAct(), getDefaultDashboard(), loadWorkspaceState() (+7 more)

### Community 2 - "CaseWorkspace.jsx"
Cohesion: 0.23
Nodes (19): react, AgentTrace(), cleanDash(), dotStyle(), KeyValueList(), sectionCard, BackButton(), computeHeatScore() (+11 more)

### Community 3 - "App.jsx"
Cohesion: 0.09
Nodes (15): react-dom@^19.1.0, react-dom, App(), NoraRoot(), ScrollBar(), LoginView(), handleSignIn(), RECOVERY_META (+7 more)

### Community 4 - "useExposureHero.js"
Cohesion: 0.31
Nodes (8): cubicBezier(), CURVE_AMBER, CURVE_NAVY, NODES, samplePath(), useExposureHero(), frame(), resize()

### Community 5 - "AppShell.jsx"
Cohesion: 0.30
Nodes (11): Dashboard(), CrmHandback(), dotStyle(), tdStyle, thStyle, AppShell(), Sidebar(), cleanDash() (+3 more)

### Community 6 - "Sidebar.jsx"
Cohesion: 0.16
Nodes (9): INTAKE_GROUPS, ROLE_AVATARS, GUIDED_TOUR_STEPS, L1_CHECKS, L2_ASK_OPTIONS, ROLE_NAMES, ROLE_SHORT, SENTIMENT_SCALE (+1 more)

### Community 13 - "useNora"
Cohesion: 0.25
Nodes (12): CSAT_LABELS, HandoffModal(), IngestOverlayModal(), inputBase, labelBase, ModalHost(), RULE_FIELD_OPTIONS, RuleEditorModal() (+4 more)

### Community 15 - "package.json"
Cohesion: 0.12
Nodes (20): dependencies, lucide-react@^1.98.0, react@^19.1.0, devDependencies, vite@^6.3.5, vite-plugin-singlefile@^2.0.3, @vitejs/plugin-react@^4.5.2, name (+12 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `CaseWorkspace.jsx` to `rulesEngine.js`, `NoraContext.jsx`, `App.jsx`, `useExposureHero.js`, `AppShell.jsx`, `Sidebar.jsx`, `useNora`, `package.json`?**
  _High betweenness centrality (0.243) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09425287356321839 - nodes in this community are weakly interconnected._
- **Why does `useNora()` connect `useNora` to `rulesEngine.js`, `NoraContext.jsx`, `CaseWorkspace.jsx`, `App.jsx`, `AppShell.jsx`, `Sidebar.jsx`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11688311688311688 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `package.json` to `rulesEngine.js`, `CaseWorkspace.jsx`, `App.jsx`, `AppShell.jsx`, `Sidebar.jsx`, `useNora`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._