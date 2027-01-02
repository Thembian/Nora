# Graph Report - Nora  (2027-01-02)

## Corpus Check
- 33 files · ~46,312 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 18, (none) 3, .ico 1)
- WARNING: 22 of 75 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 189 nodes · 553 edges · 9 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5145fb8f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useNora
- NoraContext.jsx
- CaseWorkspace.jsx
- AppShell.jsx
- useExposureHero.js
- export-zip.mjs
- Sidebar.jsx
- intakePersistence.test.js
- package.json

## God Nodes (most connected - your core abstractions)
1. `useNora()` - 29 edges
2. `evalRule()` - 22 edges
3. `money()` - 22 edges
4. `react` - 22 edges
5. `CaseWorkspace()` - 20 edges
6. `AgentTrace()` - 18 edges
7. `classifyBucket()` - 17 edges
8. `effectiveQueue()` - 15 edges
9. `AppShell()` - 14 edges
10. `getSentiment()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Sidebar()` --calls--> `classifyBucket()`  [EXTRACTED]
  src/components/layout/Sidebar.jsx → src/engine/rulesEngine.js
- `Sidebar()` --calls--> `effectiveQueue()`  [EXTRACTED]
  src/components/layout/Sidebar.jsx → src/engine/rulesEngine.js
- `Sidebar()` --calls--> `useNora()`  [EXTRACTED]
  src/components/layout/Sidebar.jsx → src/state/NoraContext.jsx
- `CrmHandback()` --calls--> `money()`  [EXTRACTED]
  src/components/handback/CrmHandback.jsx → src/utils/format.js
- `AppShell()` --calls--> `CrmHandback()`  [EXTRACTED]
  src/components/layout/AppShell.jsx → src/components/handback/CrmHandback.jsx

## Import Cycles
- None detected.

## Communities (9 total, 0 thin omitted)

### Community 0 - "useNora"
Cohesion: 0.18
Nodes (16): CrmHandback(), dotStyle(), tdStyle, thStyle, HandoffModal(), IngestOverlayModal(), inputBase, labelBase (+8 more)

### Community 1 - "NoraContext.jsx"
Cohesion: 0.08
Nodes (21): dependencies, lucide-react@^1.98.0, react@^19.1.0, react-dom@^19.1.0, react, react-dom, App(), NoraRoot() (+13 more)

### Community 2 - "CaseWorkspace.jsx"
Cohesion: 0.18
Nodes (30): AgentTrace(), cleanDash(), dotStyle(), KeyValueList(), sectionCard, Dashboard(), cleanDash(), DisputesQueue() (+22 more)

### Community 3 - "AppShell.jsx"
Cohesion: 0.25
Nodes (14): lucide-react, CrmIntake(), AppShell(), Sidebar(), RulesPolicy(), STATUS_META, PARTNER_LOGO_EVENT, PARTNER_LOGO_KEY (+6 more)

### Community 4 - "useExposureHero.js"
Cohesion: 0.31
Nodes (8): cubicBezier(), CURVE_AMBER, CURVE_NAVY, NODES, samplePath(), useExposureHero(), frame(), resize()

### Community 5 - "export-zip.mjs"
Cohesion: 0.17
Nodes (7): customName, distDir, now, outDir, root, sizeMb, zipPath

### Community 6 - "Sidebar.jsx"
Cohesion: 0.14
Nodes (14): INTAKE_GROUPS, ROLE_AVATARS, GUIDED_TOUR_STEPS, ROLE_NAMES, ROLE_SHORT, SENTIMENT_SCALE, TITLES, getDefaultDashboard() (+6 more)

### Community 8 - "intakePersistence.test.js"
Cohesion: 0.24
Nodes (6): CATEGORY_RULESETS, DASH_SERIES, INITIAL_CASES, INITIAL_RULESETS, SIM_PRESETS, baseState

### Community 15 - "package.json"
Cohesion: 0.13
Nodes (17): devDependencies, vite@^6.3.5, vite-plugin-singlefile@^2.0.3, @vitejs/plugin-react@^4.5.2, name, private, scripts, build (+9 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `NoraContext.jsx` to `useNora`, `CaseWorkspace.jsx`, `AppShell.jsx`, `useExposureHero.js`, `Sidebar.jsx`, `package.json`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **Should `NoraContext.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08097165991902834 - nodes in this community are weakly interconnected._
- **Why does `useNora()` connect `useNora` to `NoraContext.jsx`, `CaseWorkspace.jsx`, `AppShell.jsx`, `Sidebar.jsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Sidebar.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1380952380952381 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `AppShell.jsx` to `useNora`, `NoraContext.jsx`, `CaseWorkspace.jsx`, `Sidebar.jsx`, `package.json`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._