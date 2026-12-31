# Graph Report - Nora  (2026-12-31)

## Corpus Check
- 25 files · ~29,356 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .css 18, (none) 3, .ico 1)
- WARNING: 22 of 62 files seen (35%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 132 nodes · 431 edges · 6 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `33e93f95`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Dashboard.jsx
- useNora
- Dashboard.jsx
- package.json
- LoginView.jsx
- NoraContext.jsx

## God Nodes (most connected - your core abstractions)
1. `useNora()` - 35 edges
2. `money()` - 20 edges
3. `react` - 18 edges
4. `evalRule()` - 17 edges
5. `classifyBucket()` - 16 edges
6. `effectiveQueue()` - 15 edges
7. `AgentTrace()` - 15 edges
8. `CaseWorkspace()` - 14 edges
9. `AppShell()` - 13 edges
10. `SentimentBadge()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `LoginView()` --calls--> `useNora()`  [EXTRACTED]
  src/components/login/LoginView.jsx → src/state/NoraContext.jsx
- `Dashboard()` --calls--> `useNora()`  [EXTRACTED]
  src/components/dashboard/Dashboard.jsx → src/state/NoraContext.jsx
- `AppShell()` --calls--> `Dashboard()`  [EXTRACTED]
  src/components/layout/AppShell.jsx → src/components/dashboard/Dashboard.jsx
- `DashboardAiQuality()` --calls--> `evalRule()`  [EXTRACTED]
  src/components/dashboard/Dashboard.jsx → src/engine/rulesEngine.js
- `DashboardAiQuality()` --calls--> `getActiveRuleset()`  [EXTRACTED]
  src/components/dashboard/Dashboard.jsx → src/engine/rulesEngine.js

## Import Cycles
- None detected.

## Communities (6 total, 0 thin omitted)

### Community 0 - "Dashboard.jsx"
Cohesion: 0.28
Nodes (16): AreaSvg(), Dashboard(), DashboardAiQuality(), DashboardCommand(), DashboardCustomerCx(), DashboardFinancialRisk(), DashboardTriageOps(), DashCommandBar() (+8 more)

### Community 13 - "useNora"
Cohesion: 0.23
Nodes (16): lucide-react, react, CrmHandback(), analyzeSimInput(), CrmIntake(), nextIntakeCaseId(), AppShell(), HandoffModal() (+8 more)

### Community 14 - "Dashboard.jsx"
Cohesion: 0.31
Nodes (17): AgentTrace(), DisputesQueue(), RulesPolicy(), CaseWorkspace(), buildRuleTrace(), classifyBucket(), effectiveQueue(), evalRule() (+9 more)

### Community 15 - "package.json"
Cohesion: 0.11
Nodes (21): dependencies, lucide-react@^1.98.0, react@^19.1.0, react-dom@^19.1.0, devDependencies, vite@^6.3.5, vite-plugin-singlefile@^2.0.3, @vitejs/plugin-react@^4.5.2 (+13 more)

### Community 16 - "LoginView.jsx"
Cohesion: 0.11
Nodes (10): App(), NoraRoot(), ScrollBar(), LoginView(), RECOVERY_META, useWebGLHero(), frame(), resize() (+2 more)

### Community 17 - "NoraContext.jsx"
Cohesion: 0.16
Nodes (15): GUIDED_TOUR_STEPS, L1_CHECKS, L2_ASK_OPTIONS, ROLE_SHORT, SENTIMENT_SCALE, TITLES, DASH_SERIES, INITIAL_CASES (+7 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useNora` to `Dashboard.jsx`, `Dashboard.jsx`, `package.json`, `LoginView.jsx`, `NoraContext.jsx`?**
  _High betweenness centrality (0.292) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11067193675889328 - nodes in this community are weakly interconnected._
- **Why does `useNora()` connect `useNora` to `LoginView.jsx`, `Dashboard.jsx`, `Dashboard.jsx`, `NoraContext.jsx`?**
  _High betweenness centrality (0.164) - this node is a cross-community bridge._
- **Should `LoginView.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11333333333333333 - nodes in this community are weakly interconnected._