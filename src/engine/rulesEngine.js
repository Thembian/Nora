import { ROLE_SHORT, SENTIMENT_SCALE } from '../data/config.js';
import { money } from '../utils/format.js';

export function classifyBucket(c) {
  if (c.crmCriticality === 'High' || c.legalRisk === 'High' || c.recordConflict || (c.status === 'open' && c.slaMinsLeft <= 30)) {
    return 'red';
  }
  if (c.crmCriticality === 'Medium' || !c.evidenceComplete || !!c.ambiguity || !c.crmVerified || !c.sysVerified || c.version > 1) {
    return 'amber';
  }
  return 'green';
}

export function getActiveRuleset(state) {
  const list = Array.isArray(state?.rulesets) ? state.rulesets : [];
  return list.find(rs => rs.status === 'approved_active') || list[0] || null;
}

export function getRulesetById(state, id) {
  const list = Array.isArray(state?.rulesets) ? state.rulesets : [];
  return list.find(rs => rs.id === id) || getActiveRuleset(state);
}

export function getSentiment(c) {
  if (c.sentiment) {
    return SENTIMENT_SCALE.find(s => s.key === c.sentiment) || SENTIMENT_SCALE[0];
  }
  const txt = (c.msg || '').toLowerCase();
  if (/ombudsman|attorney|close my account|social media|twitter|linkedin|\bx\b|publicly|legal action|angry|unacceptable|ridiculous|worst|urgent|critical|!!/.test(txt)) {
    return SENTIMENT_SCALE[2];
  }
  if (/twice|error|failed|still|missing|wrong|no reconozco|discrepancy/.test(txt)) {
    return SENTIMENT_SCALE[1];
  }
  return SENTIMENT_SCALE[0];
}

export function getReputationalRisk(c) {
  if (c.reputationalRisk) {
    return {
      level: c.reputationalRisk,
      note: c.reputationalNote || (c.reputationalRisk === 'High' ? 'Social media / public escalation threat detected.' : 'No public/social media threat detected.')
    };
  }
  const txt = (c.msg || '').toLowerCase();
  if (/social media|twitter|linkedin|instagram|facebook|reddit|press|media|viral|\bx\b/.test(txt)) {
    return { level: 'High', note: 'Customer threatens to take dispute to social media.' };
  }
  return { level: 'Low', note: 'No social media or publicity threat detected.' };
}

export function getAiLegalReview(c) {
  if (c.aiLegalReview) return c.aiLegalReview;
  if (c.legalRisk === 'High') return 'High — Legal Threat';
  if (c.version > 1) return 'Watch — Repeat Dispute';
  return 'Clear';
}

export function getCategoryRuleset(c, state) {
  const list = Array.isArray(state?.categoryRulesets) ? state.categoryRulesets : [];
  if (!c?.cardType || !list.length) return null;
  return list.find(cat => cat.category === c.cardType) || null;
}

export function evalSingleRule(r, c, rs, state) {
  const catRule = getCategoryRuleset(c, state);
  const thr = rs ? rs.l2Threshold : (catRule ? catRule.l2Threshold : state.l2Threshold);
  const pcap = rs ? rs.platinumCap : (state.platinumCap || 300);
  const f = r.field;
  if (f === 'identity_verified') {
    return { hit: (!c.crmVerified || !c.sysVerified) === (String(r.value) === 'false'), val: (!c.crmVerified || !c.sysVerified) ? 'Failed' : 'Verified' };
  }
  if (f === 'legal_risk') return { hit: c.legalRisk === String(r.value), val: c.legalRisk };
  if (f === 'amount') {
    const lim = Number(r.id === 'R4' ? thr : r.value) || thr;
    return { hit: r.op === 'lt' ? c.amount < lim : c.amount >= lim, val: money(c.amount) };
  }
  if (f === 'platinum_cap') {
    const cap = Number(r.id === 'R5' ? pcap : r.value) || pcap;
    return { hit: c.cardType === 'Platinum Credit' && c.amount >= cap, val: c.cardType || 'Standard' };
  }
  if (f === 'evidence_complete') return { hit: (!c.evidenceComplete) === (String(r.value) === 'false'), val: c.evidenceComplete ? 'Complete' : 'Missing' };
  if (f === 'crm_criticality') return { hit: c.crmCriticality === String(r.value), val: c.crmCriticality };
  if (f === 'reputational_risk') {
    const rep = getReputationalRisk(c).level;
    return { hit: rep === String(r.value), val: rep };
  }
  if (f === 'sentiment') {
    const sn = getSentiment(c).key;
    return { hit: sn === String(r.value), val: sn };
  }
  if (f === 'segment') return { hit: c.segment === String(r.value), val: c.segment };
  if (f === 'card_type') return { hit: c.cardType === String(r.value), val: c.cardType || 'Standard Checking' };
  return { hit: true, val: 'Default' };
}

export function evalRule(c, thresholdOverride, customRs, state) {
  const active = customRs || getActiveRuleset(state);
  if (!active || !Array.isArray(active.rules)) {
    return { id: 'R8', queue: 'L1', label: 'Standard Maker-Checker Review' };
  }
  const catRule = thresholdOverride === undefined ? getCategoryRuleset(c, state) : null;
  const effThreshold = thresholdOverride !== undefined ? thresholdOverride : (catRule ? catRule.l2Threshold : undefined);
  const rs = Object.assign({}, active, effThreshold !== undefined ? { l2Threshold: effThreshold } : {});
  for (const r of rs.rules) {
    if (evalSingleRule(r, c, rs, state).hit) {
      const lbl = r.id === 'R4' ? `Amount >= $${rs.l2Threshold} Threshold`
        : r.id === 'R5' ? `Platinum Credit Cap (>= $${rs.platinumCap})`
        : r.id === 'R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)`
        : r.name;
      return { id: r.id, queue: r.out, label: lbl };
    }
  }
  return { id: 'R8', queue: 'L1', label: 'Standard Maker-Checker Review' };
}

export function effectiveQueue(c, state) {
  if (c.status === 'tech_exception') return 'Tech';
  if (c.manualQueue) return c.manualQueue;
  if (c.version > 1) return 'L2';
  if (classifyBucket(c) === 'red' && !c.l1Reviewed) return 'L1';
  return evalRule(c, state.l2Threshold, null, state).queue;
}

export function roleCanAct(c, state) {
  const q = effectiveQueue(c, state);
  if (c.status !== 'open' && !(state.role === 'TECH' && c.status === 'tech_exception')) {
    return { ok: false, reason: `Case status is "${c.status.replace('_', ' ')}" — actions locked.` };
  }
  if (state.role === 'RULES' || state.role === 'BUYER') {
    return { ok: false, reason: `Read-only view for ${ROLE_SHORT[state.role]}. Switch to Operator (L1) or Manager (L2) to act.` };
  }
  if (state.role === 'TECH' && c.status !== 'tech_exception') {
    return { ok: false, reason: 'Tech Ops only acts on cases flagged for AI mistake review.' };
  }
  if (q === 'Senior') {
    return { ok: false, reason: 'Escalated to Senior Manager — awaiting executive resolution.' };
  }
  if (state.role === 'L1' && q !== 'L1') {
    return { ok: false, reason: `Routed to ${q}. ${ROLE_SHORT.L1} (L1) cannot approve ${q} cases — switch persona to ${ROLE_SHORT.L2} (L2).` };
  }
  if (c.claimedBy && c.claimedBy !== ROLE_SHORT[state.role]) {
    return { ok: false, reason: `Currently claimed by ${c.claimedBy}.` };
  }
  return { ok: true, reason: '' };
}

export function buildRuleTrace(c, thresholdOverride, customRs, state) {
  const active = customRs || getActiveRuleset(state);
  const rs = Object.assign({}, active, thresholdOverride !== undefined ? { l2Threshold: thresholdOverride } : {});
  let matched = false;
  return (rs.rules || []).map(r => {
    const res = evalSingleRule(r, c, rs, state);
    const cond = r.id === 'R4' ? `Amount >= ${money(rs.l2Threshold)} Threshold`
      : r.id === 'R5' ? `Platinum Credit Cap >= ${money(rs.platinumCap)}`
      : r.id === 'R6' ? `Evidence Incomplete (${rs.timeoutDays}d Timeout)`
      : r.cond;
    const row = { id: r.id, cond, val: res.val, hit: res.hit, out: r.out };
    if (matched) return Object.assign({}, row, { st: 'skip' });
    if (row.hit) { matched = true; return Object.assign({}, row, { st: 'match' }); }
    return Object.assign({}, row, { st: 'pass' });
  });
}
