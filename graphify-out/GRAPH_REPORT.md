# Graph Report - Nora  (2027-01-02)

## Corpus Check
- 34 files · ~50,796 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 18, (none) 3, .ico 1)
- WARNING: 22 of 77 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 198 nodes · 586 edges · 10 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c41ea112`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useNora
- LoginView.jsx
- CaseWorkspace.jsx
- App.jsx
- useExposureHero.js
- export-zip.mjs
- CrmIntake.jsx
- rulesEngine.js
- LoginView.jsx
- package.json

## God Nodes (most connected - your core abstractions)
1. `useNora()` - 31 edges
2. `money()` - 24 edges
3. `react` - 23 edges
4. `evalRule()` - 21 edges
5. `CaseWorkspace()` - 20 edges
6. `classifyBucket()` - 19 edges
7. `AgentTrace()` - 18 edges
8. `effectiveQueue()` - 17 edges
9. `AppShell()` - 15 edges
10. `getSentiment()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `ExecutiveDashboard()` --calls--> `useNora()`  [EXTRACTED]
  src/components/dashboard/ExecutiveDashboard.jsx → src/state/NoraContext.jsx
- `ExecutiveDashboard()` --calls--> `money()`  [EXTRACTED]
  src/components/dashboard/ExecutiveDashboard.jsx → src/utils/format.js
- `AppShell()` --calls--> `ExecutiveDashboard()`  [EXTRACTED]
  src/components/layout/AppShell.jsx → src/components/dashboard/ExecutiveDashboard.jsx
- `CrmIntake()` --calls--> `classifyBucket()`  [EXTRACTED]
  src/components/intake/CrmIntake.jsx → src/engine/rulesEngine.js
- `CrmIntake()` --calls--> `evalRule()`  [EXTRACTED]
  src/components/intake/CrmIntake.jsx → src/engine/rulesEngine.js

## Import Cycles
- None detected.

## Communities (10 total, 0 thin omitted)

### Community 0 - "useNora"
Cohesion: 0.17
Nodes (23): lucide-react, Dashboard(), CrmHandback(), dotStyle(), tdStyle, thStyle, AppShell(), HandoffModal() (+15 more)

### Community 1 - "LoginView.jsx"
Cohesion: 0.15
Nodes (17): buildL2DirectDisputes(), CATEGORY_RULESETS, L2_DIRECT_TEMPLATES, RAW_TEMPLATES, DASH_SERIES, INITIAL_CASES, INITIAL_RULESETS, roleCanAct() (+9 more)

### Community 2 - "CaseWorkspace.jsx"
Cohesion: 0.22
Nodes (16): AgentTrace(), cleanDash(), dotStyle(), KeyValueList(), sectionCard, BackButton(), computeHeatScore(), SentimentBadge() (+8 more)

### Community 3 - "App.jsx"
Cohesion: 0.11
Nodes (15): dependencies, lucide-react@^1.98.0, react@^19.1.0, react-dom@^19.1.0, react, react-dom, App(), NoraRoot() (+7 more)

### Community 4 - "useExposureHero.js"
Cohesion: 0.31
Nodes (8): cubicBezier(), CURVE_AMBER, CURVE_NAVY, NODES, samplePath(), useExposureHero(), frame(), resize()

### Community 5 - "export-zip.mjs"
Cohesion: 0.17
Nodes (7): customName, distDir, now, outDir, root, sizeMb, zipPath

### Community 6 - "CrmIntake.jsx"
Cohesion: 0.44
Nodes (6): CrmIntake(), PARTNER_LOGO_EVENT, PARTNER_LOGO_KEY, PartnerLogo(), readStoredPartnerLogo(), buildTenSampleDisputes()

### Community 7 - "rulesEngine.js"
Cohesion: 0.28
Nodes (16): DonutChart(), ExecutiveDashboard(), GaugeRing(), LEDGER_TABS, RS_STATUS, Sidebar(), cleanDash(), DisputesQueue() (+8 more)

### Community 8 - "LoginView.jsx"
Cohesion: 0.09
Nodes (15): INTAKE_GROUPS, ROLE_AVATARS, RECOVERY_META, ROLE_AVATAR_MAP, GUIDED_TOUR_STEPS, L1_CHECKS, L2_ASK_OPTIONS, PARTNER_BRAND (+7 more)

### Community 15 - "package.json"
Cohesion: 0.13
Nodes (17): devDependencies, vite@^6.3.5, vite-plugin-singlefile@^2.0.3, @vitejs/plugin-react@^4.5.2, name, private, scripts, build (+9 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.jsx` to `useNora`, `LoginView.jsx`, `CaseWorkspace.jsx`, `useExposureHero.js`, `CrmIntake.jsx`, `rulesEngine.js`, `LoginView.jsx`, `package.json`?**
  _High betweenness centrality (0.205) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._
- **Why does `useNora()` connect `useNora` to `LoginView.jsx`, `CaseWorkspace.jsx`, `App.jsx`, `CrmIntake.jsx`, `rulesEngine.js`, `LoginView.jsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `LoginView.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09401709401709402 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `useNora` to `CaseWorkspace.jsx`, `App.jsx`, `CrmIntake.jsx`, `rulesEngine.js`, `LoginView.jsx`, `package.json`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._