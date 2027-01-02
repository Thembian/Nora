export const PARTNER_BRAND = {
  name: 'Thembian',
  alt: 'Thembian — Built on trust. Measured on impact.'
};

export const ROLE_NAMES = {
  L1: 'Sam Rivera (L1 Analyst)',
  L2: 'Priya Nair (L2 Manager)',
  RULES: 'David Chen (Rules Admin)',
  TECH: 'Alex Rivera (Tech Ops)',
  BUYER: 'Claire Vance (Executive)'
};

export const ROLE_SHORT = {
  L1: 'Sam Rivera',
  L2: 'Priya Nair',
  RULES: 'David Chen',
  TECH: 'Alex Rivera',
  BUYER: 'Claire Vance'
};

export const SENTIMENT_SCALE = [
  { key: 'Calm', label: 'Calm', heat: 1, cls: 'heat-1', hint: 'Neutral or polite inquiry' },
  { key: 'Frustrated', label: 'Frustrated', heat: 2, cls: 'heat-2', hint: 'Repeated follow-up or dissatisfaction' },
  { key: 'Angry', label: 'Angry', heat: 3, cls: 'heat-3', hint: 'Strong dissatisfaction or urgency' }
];

export const L1_CHECKS = [
  { id: 'bank_snap', label: 'Verified claim against CRM reconciliation signal', hint: 'Check whether the bank’s CRM record matches the customer’s story, or if a discrepancy is flagged.' },
  { id: 'txn_details', label: 'Checked transaction details', hint: 'Confirm the referenced transaction date, merchant or counterparty, and posting status in the upstream CRM record.' },
  { id: 'cat_amt', label: 'Confirmed dispute category, currency, and amount', hint: 'Make sure NORA picked up the right dispute type, currency, and dollar amount from the message.' },
  { id: 'evidence', label: 'Checked attachment / supporting evidence completeness', hint: 'Confirm whether required proof (receipt, photo, statement) is attached or still missing.' },
  { id: 'risk_tone', label: 'Reviewed sentiment, legal, and reputational risk', hint: 'Verify whether the customer is angry, threatening a regulator/lawyer, or threatening public posts.' }
];

export const L2_ASK_OPTIONS = [
  { id: 'approve_draft', label: 'Review & approve my draft response' },
  { id: 'need_direction', label: 'Need direction on what to do' },
  { id: 'policy_exception', label: 'Request policy exception / goodwill waiver' },
  { id: 'dual_escalation', label: 'Dual escalation (Legal / Tech review)' }
];

export const GUIDED_TOUR_STEPS = [
  { view: 'dashboard', title: '1. Operations Overview', body: "Track today's dispute volume, disposal speed, CSAT feedback, and jump straight into any Priority Escalated Case." },
  { view: 'intake', title: '2. CRM Dispute Intake', body: 'Bring in pre-filtered CRM disputes (single ticket or CSV/JSON batch) so Nora can extract facts and sort priority buckets.' },
  { view: 'queue', title: '3. Red-First Queue', body: 'Nora sorts cases into Red, Amber, and Green buckets with thermal Sentiment Heatmap and AI Legal Review signals.' },
  { view: 'workspace', title: '4. L1 Check & L2 Contrast', body: 'L1 verifies facts beyond Nora, selects what they need from L2, and L2 sees a color-coded Nora vs. L1 contrast.' },
  { view: 'handback', title: '5. CRM Handback Gate', body: 'Nothing is sent directly to customers. Approved replies return to the CRM queue for recipient verification and delivery.' }
];

export const TITLES = {
  dashboard: ['Operations Overview', 'Real-time disposal speed, open backlog & closure ratings'],
  intake: ['CRM Dispute Intake', 'Import pre-filtered CRM disputes for Nora to analyze and prioritize'],
  agent: ['Nora Processing Summary', 'How Nora analyzed this dispute, scored sentiment & risk, and checked bank policy'],
  queue: ['Disputes Queue', 'Upstream CRM-filtered disputes sorted Red → Amber → Green by Nora'],
  workspace: ['Case Workspace', "Verify Nora's findings, review sentiment/risk, and complete human handoff"],
  handback: ['CRM Handback Queue', 'Human-approved resolutions queued for Northbridge CRM delivery'],
  rules: ['Rules & Policy Engine', 'Human-controlled deterministic routing outside Nora']
};
