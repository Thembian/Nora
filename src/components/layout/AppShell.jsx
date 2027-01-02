import React, { useEffect, useRef } from 'react';
import { HelpCircle, Search } from 'lucide-react';
import { GUIDED_TOUR_STEPS, TITLES } from '../../data/config.js';
import { useNora } from '../../state/NoraContext.jsx';
import { AgentTrace } from '../agent/AgentTrace.jsx';
import { Dashboard } from '../dashboard/Dashboard.jsx';
import { ExecutiveDashboard } from '../dashboard/ExecutiveDashboard.jsx';
import { CrmHandback } from '../handback/CrmHandback.jsx';
import { CrmIntake } from '../intake/CrmIntake.jsx';
import { DisputesQueue } from '../queue/DisputesQueue.jsx';
import { RulesPolicy } from '../rules/RulesPolicy.jsx';
import { CaseWorkspace } from '../workspace/CaseWorkspace.jsx';
import { ModalHost } from './Modals.jsx';
import { Sidebar } from './Sidebar.jsx';
import { PartnerLogo } from '../shared/PartnerLogo.jsx';

export function AppShell() {
  const {
    state,
    toasts,
    patchState,
    startTour,
    nextTourStep,
    closeTour
  } = useNora();

  const viewRootRef = useRef(null);
  const searchInputRef = useRef(null);

  const [title] = TITLES[state.view] || TITLES.dashboard;
  const tourStep = GUIDED_TOUR_STEPS[state.tourStep];
  const sectionLabel = state.view === 'rules' ? 'Governance' : 'Workspace';

  useEffect(() => {
    const onKeyDown = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className="app" id="appShell">
        <Sidebar />

        <div className="main">
          <header className="topbar">
            <div className="topbar-inner">
              <div className="topbar-crumb">
                <span className="topbar-crumb-root">{sectionLabel}</span>
                <span className="topbar-crumb-sep" aria-hidden="true">/</span>
                <h1 id="pageTitle">{title}</h1>
              </div>

              <div className="topbar-actions">
                <div className="top-search">
                  <Search size={14} strokeWidth={1.9} aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    id="globalSearch"
                    aria-label="Search by case ID, CRM reference, or dispute"
                    type="text"
                    placeholder="Search cases or CRM IDs"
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
                  <span className="top-search-kbd" aria-hidden="true">Ctrl K</span>
                </div>

                <div className="topbar-tools">
                  <button
                    type="button"
                    className="topbar-icon-btn"
                    title="Workflow walkthrough"
                    aria-label="Workflow walkthrough"
                    onClick={startTour}
                  >
                    <HelpCircle size={16} strokeWidth={1.85} aria-hidden="true" />
                  </button>
                  <span
                    aria-hidden="true"
                    style={{ width: 1, height: 22, background: 'var(--border, #E2E6F0)', margin: '0 4px', flexShrink: 0 }}
                  />
                  <PartnerLogo height={30} variant="light" />
                </div>
              </div>
            </div>
          </header>

          {state.tourActive && tourStep && (
            <div id="tourRoot" style={{ width: '100%', marginTop: 14, padding: '0 28px' }}>
              <div className="tour-banner">
                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em', opacity: .8 }}>
                    Workflow Guide · Step {state.tourStep + 1} of {GUIDED_TOUR_STEPS.length}
                  </div>
                  <h4>{tourStep.title}</h4>
                  <p>{tourStep.body}</p>
                </div>
                <div className="tour-actions">
                  {state.tourStep > 0 && (
                    <button type="button" className="btn sm" onClick={() => nextTourStep(-1)}>← Back</button>
                  )}
                  <button type="button" className="btn sm amb" onClick={() => nextTourStep(1)}>
                    {state.tourStep === GUIDED_TOUR_STEPS.length - 1 ? 'Done ✓' : 'Next →'}
                  </button>
                  <button type="button" className="btn sm" onClick={closeTour}>Close</button>
                </div>
              </div>
            </div>
          )}

          <main className="content" id="viewRoot" ref={viewRootRef} tabIndex={-1} key={state.view}>
            {state.view === 'executive' && <ExecutiveDashboard />}
            {state.view === 'dashboard' && <Dashboard />}
            {state.view === 'queue' && <DisputesQueue />}
            {state.view === 'workspace' && <CaseWorkspace />}
            {state.view === 'handback' && <CrmHandback />}
            {state.view === 'rules' && <RulesPolicy />}
            {state.view === 'intake' && state.role === 'RULES' && <CrmIntake />}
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
