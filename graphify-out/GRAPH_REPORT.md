# Graph Report - Nora  (2026-12-31)

## Corpus Check
- 32 files · ~44,829 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 18, (none) 3, .ico 1)
- WARNING: 22 of 73 files seen (30%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 183 nodes · 530 edges · 9 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7ed37d8e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useNora
- NoraContext.jsx
- CaseWorkspace.jsx
- App.jsx
- useExposureHero.js
- export-zip.mjs
- Sidebar.jsx
- rulesEngine.js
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
9. `AppShell()` - 13 edges
10. `getSentiment()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `NoraRoot()` --calls--> `LoginView()`  [EXTRACTED]
  src/App.jsx → src/components/login/LoginView.jsx
- `LoginView()` --calls--> `BackButton()`  [EXTRACTED]
  src/components/login/LoginView.jsx → src/components/shared/BackButton.jsx
- `LoginView()` --calls--> `useNora()`  [EXTRACTED]
  src/components/login/LoginView.jsx → src/state/NoraContext.jsx
- `CrmHandback()` --calls--> `money()`  [EXTRACTED]
  src/components/handback/CrmHandback.jsx → src/utils/format.js
- `CrmIntake()` --calls--> `useNora()`  [EXTRACTED]
  src/components/intake/CrmIntake.jsx → src/state/NoraContext.jsx

## Import Cycles
- None detected.

## Communities (9 total, 0 thin omitted)

### Community 0 - "useNora"
Cohesion: 0.14
Nodes (20): App(), NoraRoot(), ScrollBar(), CrmHandback(), dotStyle(), tdStyle, thStyle, AppShell() (+12 more)

### Community 1 - "NoraContext.jsx"
Cohesion: 0.12
Nodes (18): RECOVERY_META, ROLE_AVATAR_MAP, DEMO_PASSWORD, USERS, CATEGORY_RULESETS, DASH_SERIES, INITIAL_CASES, INITIAL_RULESETS (+10 more)

### Community 2 - "CaseWorkspace.jsx"
Cohesion: 0.19
Nodes (21): AgentTrace(), cleanDash(), dotStyle(), KeyValueList(), sectionCard, cleanDash(), DisputesQueue(), BackButton() (+13 more)

### Community 3 - "App.jsx"
Cohesion: 0.22
Nodes (6): LoginView(), handleSignIn(), useWebGLHero(), frame(), resize(), authenticateStaff()

### Community 4 - "useExposureHero.js"
Cohesion: 0.31
Nodes (8): cubicBezier(), CURVE_AMBER, CURVE_NAVY, NODES, samplePath(), useExposureHero(), frame(), resize()

### Community 5 - "export-zip.mjs"
Cohesion: 0.17
Nodes (7): customName, distDir, now, outDir, root, sizeMb, zipPath

### Community 6 - "Sidebar.jsx"
Cohesion: 0.14
Nodes (10): INTAKE_GROUPS, ROLE_AVATARS, GUIDED_TOUR_STEPS, L1_CHECKS, L2_ASK_OPTIONS, ROLE_NAMES, ROLE_SHORT, SENTIMENT_SCALE (+2 more)

### Community 7 - "rulesEngine.js"
Cohesion: 0.30
Nodes (15): Dashboard(), CrmIntake(), RulesPolicy(), STATUS_META, buildTenSampleDisputes(), RAW_TEMPLATES, buildRuleTrace(), classifyBucket() (+7 more)

### Community 15 - "package.json"
Cohesion: 0.10
Nodes (24): dependencies, lucide-react@^1.98.0, react@^19.1.0, react-dom@^19.1.0, devDependencies, vite@^6.3.5, vite-plugin-singlefile@^2.0.3, @vitejs/plugin-react@^4.5.2 (+16 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `package.json` to `useNora`, `NoraContext.jsx`, `CaseWorkspace.jsx`, `App.jsx`, `useExposureHero.js`, `Sidebar.jsx`, `rulesEngine.js`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **Should `useNora` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `useNora()` connect `useNora` to `NoraContext.jsx`, `CaseWorkspace.jsx`, `App.jsx`, `Sidebar.jsx`, `rulesEngine.js`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `NoraContext.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12043010752688173 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `package.json` to `useNora`, `NoraContext.jsx`, `CaseWorkspace.jsx`, `Sidebar.jsx`, `rulesEngine.js`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Sidebar.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14166666666666666 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09971509971509972 - nodes in this community are weakly interconnected._