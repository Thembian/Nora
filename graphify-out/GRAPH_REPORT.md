# Graph Report - Nora  (2026-12-31)

## Corpus Check
- 19 files · ~18,416 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 20 file(s) not represented in the graph (top: .css 18, (none) 2)
- WARNING: 20 of 46 files seen (43%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 128 nodes · 166 edges · 19 communities (11 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- dashboard.js
- initWebGLHero
- controller.js
- namespace.js
- simulator.js
- agent-mode.js
- actions.js
- app.js
- js/rules-engine.js
- state.js
- config.js
- data.js

## God Nodes (most connected - your core abstractions)
1. `renderDashCommandBar()` - 6 edges
2. `renderDashboard()` - 6 edges
3. `render()` - 6 edges
4. `stopAgentTimer()` - 5 edges
5. `analyzeSimInput()` - 5 edges
6. `renderDashboardCommand()` - 5 edges
7. `initWebGLHero()` - 5 edges
8. `evalSingleRule()` - 5 edges
9. `renderSimPreview()` - 4 edges
10. `frame()` - 4 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (19 total, 8 thin omitted)

### Community 0 - "dashboard.js"
Cohesion: 0.47
Nodes (9): dashAreaSvg(), dashSparkSvg(), renderDashboard(), renderDashboardAiQuality(), renderDashboardCommand(), renderDashboardCustomerCx(), renderDashboardFinancialRisk(), renderDashboardTriageOps() (+1 more)

### Community 1 - "initWebGLHero"
Cohesion: 0.53
Nodes (5): initWebGLHero(), frame(), makeRandomTrace(), resize(), tracePoint()

### Community 2 - "controller.js"
Cohesion: 0.70
Nodes (4): mount(), renderCurrentLogin(), selectLoginRole(), syncSession()

### Community 6 - "simulator.js"
Cohesion: 0.39
Nodes (6): analyzeSimInput(), nextIntakeCaseId(), refreshSimPreview(), renderSimPreview(), renderSimulator(), submitIntakeToQueue()

### Community 7 - "agent-mode.js"
Cohesion: 0.52
Nodes (5): resetAgentTrace(), runAgentWorkflow(), stepAgent(), stopAgentTimer(), toggleAgentPause()

### Community 26 - "actions.js"
Cohesion: 0.10
Nodes (6): approveToHandback(), forkRulesetDraft(), nextRulesetId(), openHandoffModal(), saveRuleInDraft(), updateDraftParam()

### Community 27 - "app.js"
Cohesion: 0.33
Nodes (7): closeTour(), loginAs(), logout(), nextTourStep(), render(), renderTour(), startTour()

### Community 28 - "js/rules-engine.js"
Cohesion: 0.29
Nodes (12): buildRuleTrace(), classifyBucket(), effectiveQueue(), evalRule(), evalSingleRule(), getActiveRuleset(), getReputationalRisk(), getRulesetById() (+4 more)

### Community 29 - "state.js"
Cohesion: 0.22
Nodes (7): advanceClock(), getDefaultDashboard(), loadState(), resetDemo(), setDefaultDashboard(), STATE, toast()

### Community 33 - "config.js"
Cohesion: 0.22
Nodes (8): GUIDED_TOUR_STEPS, ICONS, L1_CHECKS, L2_ASK_OPTIONS, ROLE_NAMES, ROLE_SHORT, SENTIMENT_SCALE, TITLES

### Community 37 - "data.js"
Cohesion: 0.40
Nodes (4): DASH_SERIES, INITIAL_CASES, INITIAL_RULESETS, SIM_PRESETS

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `actions.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09782608695652174 - nodes in this community are weakly interconnected._