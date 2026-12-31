const ICONS = {
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
  queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  crm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  rules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  sim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
};

const ROLE_NAMES = {
  L1: 'Sam Rivera (L1 Analyst)',
  L2: 'Priya Nair (L2 Manager)',
  RULES: 'David Chen (Rules Admin)',
  TECH: 'Alex Rivera (Tech Ops)',
  BUYER: 'Claire Vance (Executive)'
};
const ROLE_SHORT = {
  L1: 'Sam Rivera',
  L2: 'Priya Nair',
  RULES: 'David Chen',
  TECH: 'Alex Rivera',
  BUYER: 'Claire Vance'
};

const SENTIMENT_SCALE = [
  { key: 'Calm', label: 'Calm', heat: 1, cls: 'heat-1', hint: 'Neutral or polite inquiry' },
  { key: 'Frustrated', label: 'Frustrated', heat: 2, cls: 'heat-2', hint: 'Repeated follow-up or dissatisfaction' },
  { key: 'Angry', label: 'Angry', heat: 3, cls: 'heat-3', hint: 'Strong dissatisfaction or urgency' }
];

const L1_CHECKS = [
  { id: 'bank_snap', label: 'Verified claim against CRM reconciliation signal' },
  { id: 'cat_amt', label: 'Confirmed dispute category, currency, and amount' },
  { id: 'evidence', label: 'Checked attachment / supporting evidence completeness' },
  { id: 'risk_tone', label: 'Reviewed sentiment, legal, and reputational risk' }
];

const L2_ASK_OPTIONS = [
  { id: 'approve_draft', label: 'Review & approve my draft response' },
  { id: 'need_direction', label: 'Need direction on what to do' },
  { id: 'policy_exception', label: 'Request policy exception / goodwill waiver' },
  { id: 'dual_escalation', label: 'Dual escalation (Legal / Tech review)' }
];

const GUIDED_TOUR_STEPS = [
  { view: 'dashboard', title: '1. Executive Overview', body: 'Track today\'s dispute volume, disposal speed, CSAT feedback, and jump straight into any Priority Escalated Case.' },
  { view: 'simulator', title: '2. Import from CRM', body: 'Bring in pre-filtered CRM disputes (single email or CSV/JSON batch) so Nora can extract facts and sort priority buckets.' },
  { view: 'queue', title: '3. Red-First Queue', body: 'Nora sorts cases into Red, Amber, and Green buckets with thermal Sentiment Heatmap and AI Legal Review signals.' },
  { view: 'workspace', title: '4. L1 Check & L2 Contrast', body: 'L1 verifies facts beyond Nora, selects what they need from L2, and L2 sees a color-coded Nora vs. L1 contrast.' },
  { view: 'handback', title: '5. CRM Handback Gate', body: 'Nothing is sent directly to customers. Approved replies return to the CRM queue for recipient verification and delivery.' }
];

const TITLES = {
  dashboard: ['Live Executive Dashboard', 'Real-time disposal speed, open backlog & customer closure ratings'],
  simulator: ['CRM Dispute Intake', 'Import pre-filtered CRM disputes for Nora to analyze and prioritize'],
  agent: ['Nora Visual Summary', 'How Nora analyzed this dispute, scored sentiment & risk, and checked bank policy'],
  queue: ['Disputes Queue', 'Upstream CRM-filtered disputes sorted Red → Amber → Green by Nora'],
  workspace: ['Case Workspace', 'Verify Nora\'s findings, review sentiment/risk, and complete human handoff'],
  handback: ['CRM Handback Queue', 'Human-approved resolutions queued for Northbridge CRM delivery'],
  rules: ['External Rules & Policy Engine', 'Human-controlled deterministic routing outside Nora']
};
