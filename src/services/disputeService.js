import { DEMO_PASSWORD, USERS } from '../data/demoUsers.js';
import { CATEGORY_RULESETS } from '../data/sampleDisputes.js';
import { INITIAL_RULESETS } from '../data/seedData.js';

const STORAGE_KEY = 'nora_workspace_state_v2';
const DEFAULT_DASH_KEY = 'northbridge_default_dashboard';
const VALID_DASH_MODES = ['command', 'triage_ops', 'ai_quality', 'financial_risk', 'customer_cx'];

export function getDefaultDashboard() {
  try {
    const v = localStorage.getItem(DEFAULT_DASH_KEY);
    return VALID_DASH_MODES.includes(v) ? v : 'command';
  } catch {
    return 'command';
  }
}

export function setDefaultDashboardPreference(mode) {
  try {
    localStorage.setItem(DEFAULT_DASH_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function loadWorkspaceState() {
  const base = {
    loggedIn: false,
    tourActive: false,
    tourStep: 0,
    view: 'dashboard',
    role: 'L1',
    granularity: 'Day',
    dashMode: 'command',
    dashRadarTab: 'urgent',
    sidebarPipelineTab: null,
    qFilter: 'all',
    qBucket: 'red',
    qConsoleTab: 'todo',
    qChan: 'all',
    qLang: 'all',
    search: '',
    activeCaseId: null,
    agentCaseId: null,
    agentStep: 5,
    agentSelected: 0,
    agentPaused: true,
    l2Threshold: 200,
    platinumCap: 300,
    timeoutDays: 15,
    rulesets: JSON.parse(JSON.stringify(INITIAL_RULESETS)),
    categoryRulesets: JSON.parse(JSON.stringify(CATEGORY_RULESETS)),
    selectedCategoryId: 'default',
    selectedRulesetId: 'RS-2026-001',
    ruleViewMode: 'truth_table',
    intakeTab: 'data',
    clockOffsetMins: 0,
    cases: [],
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
        base.loggedIn = Boolean(saved.loggedIn);
        if (!Array.isArray(base.rulesets) || !base.rulesets.length) {
          base.rulesets = JSON.parse(JSON.stringify(INITIAL_RULESETS));
          base.selectedRulesetId = 'RS-2026-001';
        }
        if (!Array.isArray(base.categoryRulesets) || !base.categoryRulesets.length) {
          base.categoryRulesets = JSON.parse(JSON.stringify(CATEGORY_RULESETS));
        }
        if (!base.selectedCategoryId) base.selectedCategoryId = 'default';
        // Admin-only route cannot stay open for non-admin sessions
        if (base.view === 'intake' && base.role !== 'RULES') {
          base.view = 'dashboard';
        }
      }
    }
    base.dashMode = getDefaultDashboard();
  } catch {
    // ignore storage errors
  }

  return base;
}

export function saveWorkspaceState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      loggedIn: Boolean(state.loggedIn),
      role: state.role,
      view: state.view,
      granularity: state.granularity,
      dashMode: state.dashMode,
      activeCaseId: state.activeCaseId,
      agentCaseId: state.agentCaseId,
      l2Threshold: state.l2Threshold,
      platinumCap: state.platinumCap,
      timeoutDays: state.timeoutDays,
      rulesets: state.rulesets,
      categoryRulesets: state.categoryRulesets,
      selectedCategoryId: state.selectedCategoryId,
      selectedRulesetId: state.selectedRulesetId,
      ruleViewMode: state.ruleViewMode,
      intakeTab: state.intakeTab || 'data',
      clockOffsetMins: state.clockOffsetMins,
      cases: state.cases
    }));
  } catch {
    // ignore storage errors
  }
}

export function authenticateStaff(email, password) {
  const normalized = (email || '').trim().toLowerCase();
  const user = USERS.find(u => u.email.toLowerCase() === normalized);
  if (!user || password !== DEMO_PASSWORD) return null;
  return user;
}
