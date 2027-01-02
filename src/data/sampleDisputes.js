import { evalRule } from '../engine/rulesEngine.js';
import { money } from '../utils/format.js';

// Static, admin-only category rulesets based on account category & card type (read-only reference)
export const CATEGORY_RULESETS = [
  {
    id: 'CAT-CORP',
    category: 'Corporate Checking',
    tier: 'Commercial',
    l2Threshold: 500,
    slaMins: 30,
    evidenceDays: 10,
    escalation: 'Mandatory L2 on duplicate wires or any amount ≥ $500'
  },
  {
    id: 'CAT-PLAT',
    category: 'Platinum Credit',
    tier: 'Premium Retail',
    l2Threshold: 300,
    slaMins: 45,
    evidenceDays: 15,
    escalation: 'Auto card-lock guidance on unauthorized spend; L2 ≥ $300'
  },
  {
    id: 'CAT-SME',
    category: 'SME Business',
    tier: 'Small Business',
    l2Threshold: 400,
    slaMins: 45,
    evidenceDays: 15,
    escalation: 'L2 review on settlement delays, repeat claims, or ≥ $400'
  },
  {
    id: 'CAT-STD',
    category: 'Standard Checking',
    tier: 'Retail',
    l2Threshold: 200,
    slaMins: 120,
    evidenceDays: 15,
    escalation: 'L1 handles clear claims < $200; escalate legal or conflicts'
  },
  {
    id: 'CAT-SAV',
    category: 'Savings / Deposit',
    tier: 'Retail',
    l2Threshold: 200,
    slaMins: 120,
    evidenceDays: 15,
    escalation: 'Hold for identity check on unverified sender mismatch'
  }
];

const RAW_TEMPLATES = [
  {
    title: 'Duplicate Corporate Wire Debit',
    segment: 'Corporate',
    cardType: 'Corporate Checking',
    channel: 'Email',
    lang: 'EN',
    reason: 'Duplicate Debit',
    amount: 3820,
    crmCriticality: 'High',
    sentiment: 'Angry',
    aiLegalReview: 'High — Regulator Mentioned',
    reputationalRisk: 'High',
    legalRisk: 'High',
    legalTrigger: { code: 'REGULATOR', quote: 'escalating to our banking regulator' },
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 14,
    slaTotalMins: 60,
    version: 1,
    msg: 'Our corporate operating account was debited twice for $3,820.00 on the same invoice reference. If not reversed today we are escalating to our banking regulator.'
  },
  {
    title: 'ATM Cash Not Dispensed',
    segment: 'Retail',
    cardType: 'Standard Checking',
    channel: 'Chat',
    lang: 'EN',
    reason: 'ATM Cash Not Dispensed',
    amount: 140,
    crmCriticality: 'Medium',
    sentiment: 'Frustrated',
    aiLegalReview: 'Clear',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: false,
    missingEvidence: ['ATM Withdrawal Receipt'],
    recordConflict: true,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 95,
    slaTotalMins: 180,
    version: 1,
    msg: 'I tried to withdraw $140 at the Downtown Branch ATM yesterday. The machine errored out with zero cash, but my balance went down by $140. I threw away the receipt.'
  },
  {
    title: 'Legal Threat Over Overdraft Fee',
    segment: 'Retail',
    cardType: 'Standard Checking',
    channel: 'Email',
    lang: 'EN',
    reason: 'Overdraft / Fee Dispute',
    amount: 75,
    crmCriticality: 'High',
    sentiment: 'Angry',
    aiLegalReview: 'High — Legal Threat',
    reputationalRisk: 'High',
    legalRisk: 'High',
    legalTrigger: { code: 'LEGAL_THREAT', quote: 'file a complaint with the Banking Ombudsman' },
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 18,
    slaTotalMins: 60,
    version: 1,
    msg: 'I was wrongly charged a $75 overdraft fee after my payroll cleared. Unless reversed immediately I will file a complaint with the Banking Ombudsman.'
  },
  {
    title: 'Unauthorized Card Spend (ES)',
    segment: 'Retail',
    cardType: 'Platinum Credit',
    channel: 'Email',
    lang: 'ES',
    reason: 'Unauthorized Card Transaction',
    amount: 420,
    crmCriticality: 'High',
    sentiment: 'Frustrated',
    aiLegalReview: 'Watch — Card Fraud',
    reputationalRisk: 'Medium',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    cardAction: 'provide_block_links',
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 28,
    slaTotalMins: 90,
    version: 1,
    msg: 'No reconozco este cargo de $420.00 en mi tarjeta Platinum Credit en Nordic Rail. Necesito bloquear mi tarjeta y abrir una disputa.'
  },
  {
    title: 'Delayed SME Settlement Credit',
    segment: 'SME',
    cardType: 'SME Business',
    channel: 'Email',
    lang: 'EN',
    reason: 'Settlement Credit Delay',
    amount: 840,
    crmCriticality: 'Medium',
    sentiment: 'Frustrated',
    aiLegalReview: 'Watch — SME Tier',
    reputationalRisk: 'Medium',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 42,
    slaTotalMins: 120,
    version: 1,
    msg: 'Our merchant settlement of $840.00 from Tuesday has still not posted to our SME Business account. Please confirm the credit timeline.'
  },
  {
    title: 'Merchant Refund Not Credited',
    segment: 'Retail',
    cardType: 'Platinum Credit',
    channel: 'Web Form',
    lang: 'EN',
    reason: 'Merchant Refund Not Credited',
    amount: 165,
    crmCriticality: 'Low',
    sentiment: 'Calm',
    aiLegalReview: 'Clear',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 112,
    slaTotalMins: 180,
    version: 1,
    msg: 'I returned an item over 10 days ago and have the merchant return receipt for $165.00, but the refund has not shown on my statement yet.'
  },
  {
    title: 'Reopened Standing Order Dispute',
    segment: 'Retail',
    cardType: 'Standard Checking',
    channel: 'Email',
    lang: 'ES',
    reason: 'Duplicate Standing Order',
    amount: 210,
    crmCriticality: 'Medium',
    sentiment: 'Angry',
    aiLegalReview: 'Watch — Repeat Dispute',
    reputationalRisk: 'Medium',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 24,
    slaTotalMins: 90,
    version: 1,
    msg: 'El cargo duplicado de $210.00 de mi orden permanente sigue apareciendo. Necesito una confirmación por escrito de la cancelación.'
  },
  {
    title: 'Small Wire Fee Clarification',
    segment: 'Retail',
    cardType: 'Savings / Deposit',
    channel: 'Chat',
    lang: 'EN',
    reason: 'Wire Transfer Fee Dispute',
    amount: 35,
    crmCriticality: 'Low',
    sentiment: 'Calm',
    aiLegalReview: 'Clear',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 145,
    slaTotalMins: 180,
    version: 1,
    msg: 'Hi, I noticed a $35.00 wire fee on my savings transfer last week. Could you please review whether my account tier waives this fee?'
  },
  {
    title: 'Unverified Sender Identity Hold',
    segment: 'Retail',
    cardType: 'Savings / Deposit',
    channel: 'Email',
    lang: 'EN',
    reason: 'Unauthorized Transfer Inquiry',
    amount: 115,
    crmCriticality: 'Medium',
    sentiment: 'Calm',
    aiLegalReview: 'Clear',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: false,
    sysVerified: false,
    status: 'open',
    slaMinsLeft: 120,
    slaTotalMins: 180,
    version: 1,
    msg: 'Please check a $115.00 transfer on my deposit account from an unfamiliar sender reference. I am writing from my backup address.'
  },
  {
    title: 'Low-Confidence OCR Extraction',
    segment: 'Retail',
    cardType: 'Platinum Credit',
    channel: 'Web Form',
    lang: 'EN',
    reason: 'Statement Attachment Dispute',
    amount: 260,
    crmCriticality: 'Medium',
    sentiment: 'Frustrated',
    aiLegalReview: 'Watch — Unverified Field',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: false,
    missingEvidence: ['Clear Statement Photo'],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 60,
    slaTotalMins: 180,
    version: 1,
    attachment: { name: 'statement_photo_04.jpg', type: 'image/jpeg' },
    msg: 'Please review the highlighted $260.00 charge in the attached photo of my paper statement — it looks blurry so let me know if you need another copy.'
  }
];

export function buildDraft(c, timeoutDays) {
  if (!c.crmVerified || !c.sysVerified) {
    return `Dear Cardholder (Ref: ${c.id}),\n\nThank you for contacting Northbridge Bank regarding your ${c.reason.toLowerCase()} inquiry. For your security, we could not verify the sender details on file. Please reply from your registered channel or contact us so we can continue your review.\n\nRegards,\nNorthbridge Disputes Team`;
  }
  if (c.lang === 'ES') {
    return `Estimado/a titular (Ref: ${c.id}),\n\nHemos recibido su disputa por ${money(c.amount)} (${c.reason}). ${c.cardAction === 'provide_block_links' ? 'Para proteger su cuenta, bloquee su tarjeta en Banca en Línea o llame a soporte 24/7. ' : ''}Nuestro equipo revisará los detalles y le confirmará la resolución a la brevedad.\n\nAtentamente,\nEquipo de Disputas Northbridge`;
  }
  if (!c.evidenceComplete) {
    return `Dear Cardholder (Ref: ${c.id}),\n\nThank you for reporting the ${money(c.amount)} ${c.reason.toLowerCase()} dispute. To complete verification, please reply with your ${c.missingEvidence[0] || 'supporting proof'} within ${timeoutDays} days, or confirm if unavailable so a specialist can finalize review.\n\nRegards,\nNorthbridge Disputes Team`;
  }
  if (c.legalRisk === 'High') {
    return `Dear Cardholder (Ref: ${c.id}),\n\nWe have logged your ${money(c.amount)} ${c.reason.toLowerCase()} dispute as high priority. A senior disputes manager is reviewing the full record and will respond via your registered channel shortly.\n\nSincerely,\nNorthbridge Disputes Team`;
  }
  return `Dear Cardholder (Ref: ${c.id}),\n\nThank you for contacting Northbridge Bank regarding the ${money(c.amount)} ${c.reason.toLowerCase()} inquiry. Our team has verified the case details and will send your formal update shortly.\n\nRegards,\nNorthbridge Disputes Team`;
}

// v2.8 order: create cleaned cases -> Step 09 evalRule -> Step 10 build draft
export function buildTenSampleDisputes(state) {
  const existing = new Set((state.cases || []).map(c => c.id));
  let seq = 8501;
  while (existing.has(`DSP-2026-${seq}`)) seq += 1;

  return RAW_TEMPLATES.map((tpl, i) => {
    const id = `DSP-2026-${seq + i}`;
    const rawId = `CRM-${seq + i}`;
    const item = {
      ...tpl,
      id,
      rawId,
      uc: null,
      parentId: null,
      children: [],
      claimedBy: null,
      l1Reviewed: false,
      noraAnalyzed: false,
      l1Notes: '',
      feedback: [],
      rating: null,
      justIngested: true,
      customerWordingUrgency: tpl.legalRisk === 'High' ? 'Escalated wording detected' : 'Standard',
      draft: ''
    };
    // Step 09: Apply bank rules FIRST; keep draft empty until the operator works the case
    const matched = evalRule(item, state.l2Threshold, null, state);
    item.queue = matched.queue;
    item.draft = '';
    return item;
  });
}

const L2_DIRECT_TEMPLATES = [
  {
    title: 'International Wire Settlement Recall',
    segment: 'Corporate',
    cardType: 'Corporate Checking',
    channel: 'Email',
    lang: 'EN',
    reason: 'Wire Settlement Recall',
    amount: 14500,
    crmCriticality: 'High',
    sentiment: 'Angry',
    aiLegalReview: 'High — Regulator Mentioned',
    reputationalRisk: 'High',
    legalRisk: 'High',
    legalTrigger: { code: 'REGULATOR', quote: 'escalating to treasury compliance' },
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 18,
    slaTotalMins: 60,
    version: 1,
    transactions: [
      { id: 'TXN-96011', date: 'Dec 15, 2026', source: 'Core Banking', description: 'SWIFT Outbound Wire — Recall Pending', amount: 14500, status: 'Posted' }
    ],
    msg: 'Our $14,500.00 outbound wire settled to an unconfirmed beneficiary reference. Please initiate a recall immediately before our treasury compliance deadline.'
  },
  {
    title: 'Commercial FX Hedge Discrepancy',
    segment: 'Corporate',
    cardType: 'Corporate Checking',
    channel: 'Email',
    lang: 'EN',
    reason: 'FX Rate Discrepancy',
    amount: 6200,
    crmCriticality: 'High',
    sentiment: 'Frustrated',
    aiLegalReview: 'Watch — Commercial Tier',
    reputationalRisk: 'Medium',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: true,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 42,
    slaTotalMins: 120,
    version: 1,
    transactions: [
      { id: 'TXN-96021', date: 'Dec 14, 2026', source: 'Core Banking', description: 'FX Settlement Adjustment', amount: 6200, status: 'Posted' }
    ],
    msg: 'The spot rate applied to our EUR settlement differed from the locked forward quote, resulting in a $6,200.00 variance.'
  },
  {
    title: 'Duplicate Treasury Batch Debit',
    segment: 'SME',
    cardType: 'SME Business',
    channel: 'Web Form',
    lang: 'EN',
    reason: 'Duplicate Debit',
    amount: 9800,
    crmCriticality: 'High',
    sentiment: 'Angry',
    aiLegalReview: 'High — Duplicate Settlement',
    reputationalRisk: 'High',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 25,
    slaTotalMins: 90,
    version: 1,
    transactions: [
      { id: 'TXN-96031', date: 'Dec 15, 2026', source: 'Core Banking', description: 'Treasury Batch Debit (#1)', amount: 9800, status: 'Posted' },
      { id: 'TXN-96032', date: 'Dec 15, 2026', source: 'Core Banking', description: 'Treasury Batch Debit (#2)', amount: 9800, status: 'Posted' }
    ],
    msg: 'Our payroll supplier batch debit of $9,800.00 posted twice this morning. Please reverse the duplicate entry today.'
  },
  {
    title: 'Platinum Card Chargeback Appeal',
    segment: 'Retail',
    cardType: 'Platinum Credit',
    channel: 'Email',
    lang: 'EN',
    reason: 'Card Chargeback Appeal',
    amount: 2450,
    crmCriticality: 'Medium',
    sentiment: 'Frustrated',
    aiLegalReview: 'Watch — Second Presentment',
    reputationalRisk: 'Medium',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 65,
    slaTotalMins: 180,
    version: 1,
    transactions: [
      { id: 'TXN-96041', date: 'Dec 11, 2026', source: 'Card Solution', description: 'Apex Global Travel (Re-presented)', amount: 2450, status: 'Posted' }
    ],
    msg: 'The merchant re-presented the $2,450.00 canceled booking charge on my Platinum Credit card. Please escalate this chargeback appeal.'
  },
  {
    title: 'Tier-1 Merchant Fee Waiver Dispute',
    segment: 'SME',
    cardType: 'SME Business',
    channel: 'Email',
    lang: 'EN',
    reason: 'Account Fee Dispute',
    amount: 1120,
    crmCriticality: 'Medium',
    sentiment: 'Calm',
    aiLegalReview: 'Clear',
    reputationalRisk: 'Low',
    legalRisk: 'Low',
    legalTrigger: null,
    evidenceComplete: true,
    missingEvidence: [],
    recordConflict: false,
    crmVerified: true,
    sysVerified: true,
    status: 'open',
    slaMinsLeft: 140,
    slaTotalMins: 360,
    version: 1,
    transactions: [
      { id: 'TXN-96051', date: 'Dec 10, 2026', source: 'Core Banking', description: 'Annual Merchant Facility Fee', amount: 1120, status: 'Posted' }
    ],
    msg: 'Requesting review of the $1,120.00 annual merchant facility fee billed under our SME agreement.'
  }
];

export function buildL2DirectDisputes(state) {
  const existing = new Set((state.cases || []).map(c => c.id));
  let seq = 8601;
  while (existing.has(`DSP-2026-${seq}`)) seq += 1;

  return L2_DIRECT_TEMPLATES.map((tpl, i) => {
    const id = `DSP-2026-${seq + i}`;
    const rawId = `CRM-${seq + i}`;
    const item = {
      ...tpl,
      id,
      rawId,
      uc: null,
      parentId: null,
      children: [],
      claimedBy: null,
      queue: 'L2',
      manualQueue: 'L2',
      directL2: true,
      l1Reviewed: false,
      noraAnalyzed: false,
      l1Notes: '',
      feedback: [],
      rating: null,
      justIngested: true,
      customerWordingUrgency: tpl.legalRisk === 'High' ? 'Escalated wording detected' : 'Standard',
      draft: ''
    };
    return item;
  });
}
