import React, { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { GUIDED_TOUR_STEPS, ROLE_NAMES, TITLES } from '../../data/config.js';
import { useNora } from '../../state/NoraContext.jsx';
import { AgentTrace } from '../agent/AgentTrace.jsx';
import { Dashboard } from '../dashboard/Dashboard.jsx';
import { CrmHandback } from '../handback/CrmHandback.jsx';
import { CrmIntake } from '../intake/CrmIntake.jsx';
import { DisputesQueue } from '../queue/DisputesQueue.jsx';
import { RulesPolicy } from '../rules/RulesPolicy.jsx';
import { CaseWorkspace } from '../workspace/CaseWorkspace.jsx';
import { ModalHost } from './Modals.jsx';
import { Sidebar } from './Sidebar.jsx';

export function AppShell() {
  const {
    state,
    toasts,
    patchState,
    go,
    toggleDemoMenu,
    startTour,
    nextTourStep,
    closeTour,
    openAgentInspect,
    advanceClock,
    resetDemo,
    toast
  } = useNora();

  const viewRootRef = useRef(null);
  const demoWrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = e => {
      if (state.demoMenuOpen && demoWrapRef.current && !demoWrapRef.current.contains(e.target)) {
        toggleDemoMenu(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [state.demoMenuOpen, toggleDemoMenu]);

  const [title, sub] = TITLES[state.view] || TITLES.dashboard;
  const tourStep = GUIDED_TOUR_STEPS[state.tourStep];

  return (
    <>
      <div className="app" id="appShell">
        <Sidebar />

        <div className="main">
          <header className="topbar">
            <div>
              <h1 id="pageTitle">{title}</h1>
            </div>
            <span className="sub" id="pageSub">{sub}</span>
            <div className="top-search">
              <Search size={15} strokeWidth={2} aria-hidden="true" />
              <input
                id="globalSearch"
                aria-label="Search by case ID, CRM reference, or dispute"
                type="text"
                placeholder="Search cases or CRM references"
                value={state.search}
                onChange={e => {
                  const val = e.target.value;
                  patchState(prev => ({
                    ...prev,
                    search: val,
                    view: val && prev.view !== 'queue' ? 'queue' : prev.view
                  }));
                }}
              />
            </div>
            <span className="user-header-pill" id="headerUserPill">Signed in as: {ROLE_NAMES[state.role] || state.role}</span>

            <div className="demo-menu-wrap" ref={demoWrapRef}>
              <button type="button" className="btn sm" onClick={() => toggleDemoMenu()}>Demo Controls ▾</button>
              {state.demoMenuOpen && (
                <div id="demoMenuPopover" className="demo-popover">
                  <div className="demo-popover-title">Quick Persona Switch</div>
                  <select
                    id="roleSelect"
                    aria-label="Switch User"
                    value={state.role}
                    onChange={e => {
                      const nextRole = e.target.value;
                      patchState({ role: nextRole });
                      toast(`Switched persona to ${ROLE_NAMES[nextRole] || nextRole}`);
                    }}
                  >
                    <option value="L1">Sam Rivera (L1 Analyst)</option>
                    <option value="L2">Priya Nair (L2 Manager)</option>
                    <option value="RULES">David Chen (Rules Admin)</option>
                    <option value="TECH">Alex Rivera (Tech Ops)</option>
                    <option value="BUYER">Claire Vance (Executive)</option>
                  </select>
                  <div className="demo-popover-actions">
                    <button type="button" className="btn sm" onClick={() => { startTour(); toggleDemoMenu(false); }}>Nora's Tour</button>
                    <button type="button" className="btn sm" onClick={() => { openAgentInspect(state.activeCaseId, 0); toggleDemoMenu(false); }}>Nora Summary</button>
                    <button type="button" className="btn sm" onClick={() => advanceClock(30)}>+30m Clock</button>
                    <button type="button" className="btn sm bad" onClick={resetDemo}>Reset Demo</button>
                  </div>
                </div>
              )}
            </div>
          </header>

          {state.tourActive && tourStep && (
            <div id="tourRoot">
              <div className="tour-banner">
                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em', opacity: .8 }}>
                    Guided Walkthrough · Step {state.tourStep + 1} of {GUIDED_TOUR_STEPS.length}
                  </div>
                  <h4>{tourStep.title}</h4>
                  <p>{tourStep.body}</p>
                </div>
                <div className="tour-actions">
                  {state.tourStep > 0 && (
                    <button type="button" className="btn sm" onClick={() => nextTourStep(-1)}>← Back</button>
                  )}
                  <button type="button" className="btn sm amb" onClick={() => nextTourStep(1)}>
                    {state.tourStep === GUIDED_TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →'}
                  </button>
                  <button type="button" className="btn sm" onClick={closeTour}>Exit</button>
                </div>
              </div>
            </div>
          )}

          <main className="content" id="viewRoot" ref={viewRootRef} tabIndex={-1} key={state.view}>
            {state.view === 'dashboard' && <Dashboard />}
            {state.view === 'queue' && <DisputesQueue />}
            {state.view === 'workspace' && <CaseWorkspace />}
            {state.view === 'handback' && <CrmHandback />}
            {state.view === 'rules' && <RulesPolicy />}
            {state.view === 'simulator' && <CrmIntake />}
            {state.view === 'agent' && <AgentTrace />}
          </main>
        </div>
      </div>

      <div id="toasts" role="status" aria-live="polite">
        {toasts.map(t => <div className="toast" key={t.id}>{t.msg}</div>)}
      </div>
      <ModalHost />
    </>
  );
}
