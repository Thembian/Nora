import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { GUIDED_TOUR_STEPS, ROLE_SHORT } from '../data/config.js';
import { INITIAL_CASES, INITIAL_RULESETS } from '../data/seedData.js';
import {
  classifyBucket,
  getRulesetById as getRulesetByIdPure,
  roleCanAct as roleCanActPure
} from '../engine/rulesEngine.js';

const STORAGE_KEY = 'nora_prototype_crm_state_v1';
const DEFAULT_DASH_KEY = 'northbridge_default_dashboard';

const DASH_NAMES = {
  command: 'Executive Command Center',
  triage_ops: 'Triage & SLA Operations Floor',
  ai_quality: 'Nora AI & Quality Scorecard',
  financial_risk: 'Financial Exposure & Legal Risk',
  customer_cx: 'Customer Experience & Closure Pulse'
};

export function getDefaultDashboard() {
  try {
    const v = localStorage.getItem(DEFAULT_DASH_KEY);
    return ['command', 'triage_ops', 'ai_quality', 'financial_risk', 'customer_cx'].includes(v) ? v : 'command';
  } catch {
    return 'command';
  }
}

function createInitialState() {
  const base = {
    loggedIn: false,
    tourActive: false,
    tourStep: 0,
    demoMenuOpen: false,
    view: 'dashboard',
    role: 'L1',
    granularity: 'Day',
    dashMode: 'command',
    dashRadarTab: 'urgent',
    qFilter: 'all',
    qBucket: 'red',
    qConsoleTab: 'todo',
    qChan: 'all',
    qLang: 'all',
    search: '',
    activeCaseId: 'DSP-2026-8402',
    agentCaseId: 'DSP-2026-8402',
    agentStep: 5,
    agentSelected: 0,
    agentPaused: true,
    l2Threshold: 200,
    platinumCap: 300,
    timeoutDays: 15,
    rulesets: JSON.parse(JSON.stringify(INITIAL_RULESETS)),
    selectedRulesetId: 'RS-2026-001',
    ruleViewMode: 'truth_table',
    clockOffsetMins: 0,
    cases: JSON.parse(JSON.stringify(INITIAL_CASES)),
    handoffRating: 0,
    simInput: {
      rawId: 'CRM-9101',
      cardType: 'Corporate',
      channel: 'Email',
      lang: 'EN',
      amount: 38200,
      crmCriticality: 'High',
      verified: true,
      isDispute: true,
      msg: 'Our corporate operating account was debited twice for $38,200.00 for the same vendor settlement. Please reverse the duplicate entry.'
    }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.cases)) {
        Object.assign(base, saved);
        if (!Array.isArray(base.rulesets) || !base.rulesets.length) {
          base.rulesets = JSON.parse(JSON.stringify(INITIAL_RULESETS));
          base.selectedRulesetId = 'RS-2026-001';
        }
        base.loggedIn = false;
      }
    }
    base.dashMode = getDefaultDashboard();
  } catch {
    // ignore storage errors
  }
  return base;
}

const NoraContext = createContext(null);

export function NoraProvider({ children }) {
  const [state, setState] = useState(createInitialState);
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        role: state.role,
        view: state.view,
        granularity: state.granularity,
        dashMode: state.dashMode,
        activeCaseId: state.activeCaseId,
        l2Threshold: state.l2Threshold,
        platinumCap: state.platinumCap,
        timeoutDays: state.timeoutDays,
        rulesets: state.rulesets,
        selectedRulesetId: state.selectedRulesetId,
        ruleViewMode: state.ruleViewMode,
        clockOffsetMins: state.clockOffsetMins,
        cases: state.cases
      }));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const toast = useCallback((msg) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, msg }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  }, []);

  const patchState = useCallback((updater) => {
    setState(prev => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  }, []);

  const go = useCallback((view, caseId) => {
    setState(prev => ({
      ...prev,
      view,
      activeCaseId: caseId || prev.activeCaseId
    }));
  }, []);

  const loginAs = useCallback((role) => {
    const r = role || 'L1';
    setState(prev => ({
      ...prev,
      role: r,
      loggedIn: true,
      view: 'dashboard',
      demoMenuOpen: false
    }));
    toast(`Signed in as ${ROLE_SHORT[r] || r}`);
  }, [toast]);

  const logout = useCallback(() => {
    setModal(null);
    setState(prev => ({
      ...prev,
      loggedIn: false,
      demoMenuOpen: false,
      tourActive: false
    }));
    toast('Signed out.');
  }, [toast]);

  const setDefaultDashboard = useCallback((mode) => {
    try {
      localStorage.setItem(DEFAULT_DASH_KEY, mode);
    } catch {
      // ignore
    }
    toast(`Default dashboard set to "${DASH_NAMES[mode] || mode}".`);
    setState(prev => ({ ...prev, dashMode: mode }));
  }, [toast]);

  const openAgentInspect = useCallback((caseId, nodeIdx) => {
    setState(prev => ({
      ...prev,
      agentCaseId: caseId || prev.activeCaseId,
      agentStep: 5,
      agentSelected: Number.isInteger(nodeIdx) ? nodeIdx : 0,
      agentPaused: true,
      view: 'agent'
    }));
  }, []);

  const advanceClock = useCallback((mins) => {
    setState(prev => ({
      ...prev,
      clockOffsetMins: prev.clockOffsetMins + mins,
      cases: prev.cases.map(c => (
        c.status === 'open' && c.slaMinsLeft > 0
          ? { ...c, slaMinsLeft: Math.max(0, c.slaMinsLeft - mins) }
          : c
      ))
    }));
    toast(`Demo clock advanced +${mins} minutes.`);
  }, [toast]);

  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setModal(null);
    setState(prev => ({
      ...prev,
      cases: JSON.parse(JSON.stringify(INITIAL_CASES)),
      activeCaseId: 'DSP-2026-8402',
      qBucket: 'red',
      qConsoleTab: 'todo',
      dashRadarTab: 'urgent',
      dashMode: getDefaultDashboard(),
      tourActive: false,
      tourStep: 0,
      demoMenuOpen: false,
      l2Threshold: 200,
      platinumCap: 300,
      timeoutDays: 15,
      clockOffsetMins: 0,
      rulesets: JSON.parse(JSON.stringify(INITIAL_RULESETS)),
      selectedRulesetId: 'RS-2026-001',
      ruleViewMode: 'truth_table'
    }));
    toast('Demo data reset to initial state.');
  }, [toast]);

  const toggleDemoMenu = useCallback((force) => {
    setState(prev => ({
      ...prev,
      demoMenuOpen: typeof force === 'boolean' ? force : !prev.demoMenuOpen
    }));
  }, []);

  const startTour = useCallback(() => {
    setState(prev => ({
      ...prev,
      tourActive: true,
      tourStep: 0,
      view: GUIDED_TOUR_STEPS[0].view
    }));
  }, []);

  const nextTourStep = useCallback((dir) => {
    setState(prev => {
      const next = prev.tourStep + dir;
      if (next >= GUIDED_TOUR_STEPS.length) {
        toast('Guided tour complete!');
        return { ...prev, tourActive: false, tourStep: 0 };
      }
      const clamped = Math.max(0, next);
      return {
        ...prev,
        tourStep: clamped,
        view: GUIDED_TOUR_STEPS[clamped].view
      };
    });
  }, [toast]);

  const closeTour = useCallback(() => {
    setState(prev => ({ ...prev, tourActive: false }));
  }, []);

  const updateCase = useCallback((id, patch) => {
    setState(prev => ({
      ...prev,
      cases: prev.cases.map(c => (c.id === id ? (typeof patch === 'function' ? patch(c) : { ...c, ...patch }) : c))
    }));
  }, []);

  const approveToHandback = useCallback((id, draftValue, l1NotesValue) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !roleCanActPure(c, state).ok) return;
    if (state.role === 'L1' && classifyBucket(c) === 'red') {
      toast('L1 cannot approve Red-bucket cases — draft your response and escalate to L2.');
      return;
    }
    if (c.ambiguity && !c.ambiguity.chosenOption) {
      toast('Select Option A or Option B before approving.');
      return;
    }
    setState(prev => ({
      ...prev,
      handoffRating: 5,
      cases: prev.cases.map(x => {
        if (x.id !== id) return x;
        const next = { ...x, verifiedUpTo: 6, status: 'crm_handback', claimedBy: null };
        if (draftValue !== undefined) next.draft = draftValue;
        if (l1NotesValue && l1NotesValue.trim()) next.l1Notes = l1NotesValue.trim();
        return next;
      })
    }));
    setModal({ type: 'handoff', caseId: id });
  }, [state, toast]);

  const finishHandoff = useCallback((id, mode, ratingOverride) => {
    const rating = ratingOverride ?? state.handoffRating;
    setModal(null);
    setState(prev => ({
      ...prev,
      view: 'handback',
      cases: prev.cases.map(c => {
        if (c.id !== id) return c;
        if (mode === 'accept') {
          return { ...c, status: 'delivered', rating: rating || 5 };
        }
        if (mode === 'reject') {
          const nextVer = c.version + 1;
          const draft = c.lang === 'ES'
            ? `Estimado/a titular,\n\nGracias por su respuesta sobre la disputa ${c.id} (Versión ${nextVer}). Hemos reabierto su caso con sus comentarios y un especialista senior está revisando los detalles.\n\nLe enviaremos una actualización pronto.\n\nAtentamente,\nEquipo de Disputas Northbridge`
            : `Dear Cardholder,\n\nThank you for your follow-up regarding dispute ${c.id} (Version ${nextVer}). We have reopened your case with your latest feedback and assigned a senior disputes specialist to review the details.\n\nWe will follow up with an updated resolution shortly.\n\nRegards,\nNorthbridge Disputes Team`;
          return {
            ...c,
            version: nextVer,
            status: 'open',
            manualQueue: 'L2',
            claimedBy: null,
            rating: rating || 1,
            v2Summary: `Account rejected v${nextVer - 1} resolution. Re-run through 4-stage workflow and escalated to human L2 operator.`,
            draft
          };
        }
        return { ...c, status: 'crm_handback' };
      })
    }));
    if (mode === 'accept') toast(`${id} delivered via CRM with ${rating || 5}★ customer rating.`);
    else if (mode === 'reject') toast(`${id} rejected → Reopened (L2).`);
    else toast(`${id} queued in CRM Handback.`);
  }, [state.handoffRating, toast]);

  const markAwaiting = useCallback((id) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !roleCanActPure(c, state).ok) return;
    setState(prev => ({
      ...prev,
      view: 'queue',
      cases: prev.cases.map(x => (x.id === id ? { ...x, status: 'awaiting_customer', claimedBy: null } : x))
    }));
    toast(`${id} set to Awaiting Customer (${state.timeoutDays}-day timeout active).`);
  }, [state, toast]);

  const recordCustomerEvidence = useCallback((id) => {
    updateCase(id, { evidenceComplete: true, missingEvidence: [], status: 'open' });
    toast(`Evidence recorded for ${id}; case returned to active queue.`);
  }, [updateCase, toast]);

  const toggleL1Check = useCallback((id, chkId, checked) => {
    updateCase(id, c => {
      const curr = Array.isArray(c._l1Checks) ? c._l1Checks : [];
      const next = checked
        ? (curr.includes(chkId) ? curr : [...curr, chkId])
        : curr.filter(x => x !== chkId);
      return { ...c, _l1Checks: next };
    });
  }, [updateCase]);

  const escalateHuman = useCallback((id, target, draftValue, l1NotesValue, checks, askVal) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !roleCanActPure(c, state).ok) return;
    const aiBaseline = c.draft || '';
    const finalDraft = draftValue !== undefined ? draftValue : aiBaseline;
    const finalNotes = (l1NotesValue && l1NotesValue.trim()) ? l1NotesValue.trim() : c.l1Notes;
    const finalAsk = askVal || c._l1Ask || 'approve_draft';
    const nextQueue = target || 'L2';

    setState(prev => ({
      ...prev,
      view: 'queue',
      cases: prev.cases.map(x => {
        if (x.id !== id) return x;
        const next = {
          ...x,
          draft: finalDraft,
          l1Notes: finalNotes,
          manualQueue: nextQueue,
          claimedBy: null
        };
        if (prev.role === 'L1') {
          next.l1Reviewed = true;
          next.l1Review = {
            actor: ROLE_SHORT[prev.role],
            at: 'Just now',
            checks: (checks && checks.length) ? checks : (x._l1Checks || []),
            ask: finalAsk,
            notes: finalNotes || 'Verified facts and escalated to Manager.',
            divergedFromAi: finalAsk !== 'approve_draft' || (aiBaseline.trim() !== finalDraft.trim()),
            aiDraftBaseline: aiBaseline
          };
        }
        return next;
      })
    }));
    toast(`${id} drafted & escalated to ${nextQueue} with L1 verification.`);
  }, [state, toast]);

  const parkCase = useCallback((id, l1NotesValue) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !roleCanActPure(c, state).ok) return;
    setState(prev => ({
      ...prev,
      view: 'queue',
      cases: prev.cases.map(x => {
        if (x.id !== id) return x;
        return {
          ...x,
          status: 'parked',
          claimedBy: null,
          l1Notes: (l1NotesValue && l1NotesValue.trim()) ? l1NotesValue.trim() : x.l1Notes
        };
      })
    }));
    toast(`${id} parked for follow-up.`);
  }, [state, toast]);

  const flagTechException = useCallback((id) => {
    setModal({ type: 'techException', caseId: id });
  }, []);

  const submitTechException = useCallback((id, reason) => {
    const txt = (reason || '').trim();
    if (!txt) {
      toast('Please enter a brief note before routing to Tech.');
      return;
    }
    setModal(null);
    setState(prev => ({
      ...prev,
      view: 'queue',
      cases: prev.cases.map(c => {
        if (c.id !== id) return c;
        const fb = Array.isArray(c.feedback) ? c.feedback : [];
        return {
          ...c,
          status: 'tech_exception',
          manualQueue: 'Tech',
          claimedBy: null,
          feedback: [...fb, { verdict: 'down', step: 'Human Review', reason: txt, actor: ROLE_SHORT[prev.role], at: 'Just now' }]
        };
      })
    }));
    toast(`${id} flagged & routed to Backend Tech Team.`);
  }, [toast]);

  const resolveTechException = useCallback((id) => {
    setState(prev => ({
      ...prev,
      view: 'queue',
      cases: prev.cases.map(c => {
        if (c.id !== id) return c;
        const fb = Array.isArray(c.feedback) ? c.feedback : [];
        return {
          ...c,
          status: 'open',
          manualQueue: null,
          claimedBy: null,
          feedback: [...fb, { verdict: 'up', step: 'Tech Calibration', reason: 'Nora extraction/routing tuned & verified by Tech Ops', actor: ROLE_SHORT[prev.role], at: 'Just now' }]
        };
      })
    }));
    toast(`${id} calibrated by Tech Ops and returned to active queue.`);
  }, [toast]);

  const returnToL1 = useCallback((id) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !roleCanActPure(c, state).ok) return;
    updateCase(id, { manualQueue: 'L1', claimedBy: null });
    toast(`${id} returned to L1 Operator queue.`);
  }, [state, updateCase, toast]);

  const chooseAmbiguity = useCallback((id, optId) => {
    const c = state.cases.find(x => x.id === id);
    if (!c || !c.ambiguity) return;
    const opt = c.ambiguity.options.find(o => o.id === optId);
    if (!opt) return;
    updateCase(id, prevCase => {
      const next = {
        ...prevCase,
        ambiguity: { ...prevCase.ambiguity, chosenOption: optId },
        draft: opt.draftPatch
      };
      if (optId === 'B') next.manualQueue = 'L2';
      else delete next.manualQueue;
      return next;
    });
    toast(`Selected Option ${optId} (${opt.label}) for ${id}.`);
  }, [state.cases, updateCase, toast]);

  const runIngestSequence = useCallback(() => {
    setModal({ type: 'ingest' });
  }, []);

  const finishIngestOverlay = useCallback(() => {
    setModal(null);
    setState(prev => ({
      ...prev,
      qBucket: 'red',
      qConsoleTab: 'todo',
      view: 'queue'
    }));
  }, []);

  const selectRuleset = useCallback((id) => {
    patchState({ selectedRulesetId: id });
  }, [patchState]);

  const forkDraftPure = (prev, sourceId, reason) => {
    const src = getRulesetByIdPure(prev, sourceId);
    if (!src) return { nextRulesets: prev.rulesets, draft: null, selectedId: prev.selectedRulesetId };
    if (src.status === 'draft') return { nextRulesets: prev.rulesets, draft: src, selectedId: src.id };
    const existingDraft = prev.rulesets.find(r => r.status === 'draft' && r.parentId === src.id);
    if (existingDraft) {
      return { nextRulesets: prev.rulesets, draft: existingDraft, selectedId: existingDraft.id, reused: true };
    }
    const nums = prev.rulesets.map(r => parseInt((r.id.match(/\d+$/) || ['0'])[0], 10)).filter(n => !isNaN(n));
    const maxN = nums.length ? Math.max(...nums) : 0;
    const newId = 'RS-2026-' + String(maxN + 1).padStart(3, '0');
    const verNum = prev.rulesets.length + 1;
    const draft = JSON.parse(JSON.stringify(src));
    draft.id = newId;
    draft.parentId = src.id;
    draft.version = `v1.${verNum}`;
    draft.status = 'draft';
    draft.maker = ROLE_SHORT[prev.role] || 'David Chen';
    draft.checker = 'Priya Nair';
    draft.approver = 'Chief Risk Officer';
    draft.goLiveAt = 'Pending Approval';
    draft.changeSummary = reason || `Modified from ${src.id} by ${draft.maker}`;
    return { nextRulesets: [draft, ...prev.rulesets], draft, selectedId: newId, forked: true, parentId: src.id };
  };

  const updateDraftParam = useCallback((rulesetId, paramKey, val) => {
    if (state.role !== 'RULES') {
      toast('Switch to David Chen (Rules Admin) to modify rulesets.');
      return;
    }
    let forkedMsg = null;
    setState(prev => {
      const { nextRulesets, draft, selectedId, forked, parentId } = forkDraftPure(prev, rulesetId, `Adjusted ${paramKey} to ${val}`);
      if (!draft) return prev;
      if (forked) forkedMsg = `Approved rulesets are immutable — created Draft ${draft.id} (Parent: ${parentId}).`;
      const updated = nextRulesets.map(rs => {
        if (rs.id !== draft.id) return rs;
        const copy = { ...rs, [paramKey]: val, rules: rs.rules.map(r => ({ ...r })) };
        if (paramKey === 'l2Threshold') {
          const r4 = copy.rules.find(r => r.id === 'R4');
          if (r4) r4.value = val;
        }
        if (paramKey === 'platinumCap') {
          const r5 = copy.rules.find(r => r.id === 'R5');
          if (r5) r5.value = val;
        }
        return copy;
      });
      return { ...prev, rulesets: updated, selectedRulesetId: selectedId };
    });
    if (forkedMsg) toast(forkedMsg);
  }, [state.role, toast]);

  const openRuleEditorModal = useCallback((rulesetId, ruleId) => {
    if (state.role !== 'RULES') {
      toast('Switch to David Chen (Rules Admin) to edit or add rules.');
      return;
    }
    setModal({ type: 'ruleEditor', rulesetId, ruleId: ruleId || '' });
  }, [state.role, toast]);

  const saveRuleInDraft = useCallback((rulesetId, ruleId, nextRuleNum, formValues) => {
    const name = (formValues.name || '').trim() || 'Custom Rule';
    const field = formValues.field || 'reputational_risk';
    const rawVal = (formValues.val || '').trim();
    const out = formValues.out || 'L2';
    const cond = (formValues.cond || '').trim() || `${field} = ${rawVal}`;
    const lock = (formValues.lock || '').trim() || 'Human-governed rule';
    const op = field === 'amount' ? 'gte' : field === 'default' ? 'always' : 'eq';
    const val = field === 'amount' ? (Number(rawVal) || 200) : rawVal;

    let savedId = rulesetId;
    setState(prev => {
      const { nextRulesets, draft, selectedId } = forkDraftPure(
        prev,
        rulesetId,
        ruleId ? `Modified rule ${ruleId}` : `Added rule ${nextRuleNum} (${name})`
      );
      if (!draft) return prev;
      savedId = draft.id;
      const updated = nextRulesets.map(rs => {
        if (rs.id !== draft.id) return rs;
        const rules = rs.rules.map(r => ({ ...r }));
        let l2Threshold = rs.l2Threshold;
        if (ruleId) {
          const idx = rules.findIndex(r => r.id === ruleId);
          if (idx >= 0) {
            rules[idx] = { ...rules[idx], name, field, op, value: val, out, cond, lock };
            if (ruleId === 'R4' && field === 'amount') l2Threshold = Number(val) || l2Threshold;
          }
        } else {
          const defIdx = rules.findIndex(r => r.field === 'default');
          const newRule = { id: nextRuleNum, name, field, op, value: val, out, cond, lock };
          if (defIdx >= 0) rules.splice(defIdx, 0, newRule);
          else rules.push(newRule);
        }
        return { ...rs, rules, l2Threshold };
      });
      return { ...prev, rulesets: updated, selectedRulesetId: selectedId };
    });
    setModal(null);
    toast(`Saved ${ruleId || nextRuleNum} into Draft ${savedId}.`);
  }, [toast]);

  const submitRulesetForApproval = useCallback((id) => {
    if (state.role !== 'RULES') {
      toast('Only David Chen (Rules Admin) can submit a Draft Ruleset.');
      return;
    }
    setState(prev => ({
      ...prev,
      rulesets: prev.rulesets.map(rs => (rs.id === id && rs.status === 'draft' ? { ...rs, status: 'pending_approval' } : rs))
    }));
    toast(`${id} submitted for Checker/Approver sign-off (Priya Nair · L2).`);
  }, [state.role, toast]);

  const approveRuleset = useCallback((id) => {
    if (state.role !== 'L2') {
      toast('Maker-Checker: Switch to Priya Nair (L2 Manager) to approve & activate.');
      return;
    }
    setState(prev => {
      const target = getRulesetByIdPure(prev, id);
      if (!target || target.status !== 'pending_approval') return prev;
      return {
        ...prev,
        l2Threshold: target.l2Threshold,
        platinumCap: target.platinumCap,
        timeoutDays: target.timeoutDays,
        rulesets: prev.rulesets.map(x => {
          if (x.id === id) {
            return { ...x, status: 'approved_active', checker: ROLE_SHORT[prev.role], goLiveAt: '2026-12-18 15:10 UTC' };
          }
          if (x.status === 'approved_active') return { ...x, status: 'superseded' };
          return x;
        })
      };
    });
    toast(`${id} Approved & Activated! Previous ruleset marked Superseded (never deleted).`);
  }, [state.role, toast]);

  const value = {
    state,
    toasts,
    modal,
    setModal,
    toast,
    patchState,
    go,
    loginAs,
    logout,
    setDefaultDashboard,
    openAgentInspect,
    advanceClock,
    resetDemo,
    toggleDemoMenu,
    startTour,
    nextTourStep,
    closeTour,
    updateCase,
    approveToHandback,
    finishHandoff,
    markAwaiting,
    recordCustomerEvidence,
    toggleL1Check,
    escalateHuman,
    parkCase,
    flagTechException,
    submitTechException,
    resolveTechException,
    returnToL1,
    chooseAmbiguity,
    runIngestSequence,
    finishIngestOverlay,
    selectRuleset,
    updateDraftParam,
    openRuleEditorModal,
    saveRuleInDraft,
    submitRulesetForApproval,
    approveRuleset
  };

  return <NoraContext.Provider value={value}>{children}</NoraContext.Provider>;
}

export function useNora() {
  const ctx = useContext(NoraContext);
  if (!ctx) throw new Error('useNora must be used within NoraProvider');
  return ctx;
}
