import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  Mail,
  Paperclip,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star
} from 'lucide-react';
import { L1_CHECKS, L2_ASK_OPTIONS } from '../../data/config.js';
import { buildDraft } from '../../data/sampleDisputes.js';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getAiLegalReview,
  getReputationalRisk,
  getSentiment,
  roleCanAct
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import { SentimentBadge, SentimentHeatmap } from '../shared/SentimentUI.jsx';
import { BackButton } from '../shared/BackButton.jsx';
import { EvidenceScannerCard } from './EvidenceScannerCard.jsx';
import noraHorizontalDark from '../../assets/brand/horizontal-dark.svg';

const glassTrayStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: 6,
  padding: 6,
  background: 'linear-gradient(180deg, rgba(220, 228, 240, 0.65) 0%, rgba(235, 240, 248, 0.78) 100%)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  border: '1px solid #C5CFE0',
  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 1px 3px rgba(1, 20, 63, 0.05)',
  borderRadius: 15
};

const glassStepStyle = (status) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 11,
  padding: '12px 15px',
  borderRadius: 10,
  background: status === 'current'
    ? 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)'
    : 'linear-gradient(180deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 250, 253, 0.72) 100%)',
  border: status === 'current'
    ? '1px solid rgba(100, 116, 139, 0.38)'
    : '1px solid rgba(148, 163, 184, 0.3)',
  boxShadow: status === 'current'
    ? '0 6px 14px -8px rgba(1, 20, 63, 0.2), 0 1px 2px rgba(1, 20, 63, 0.06), inset 0 1px 0 #FFFFFF'
    : 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 1px 1px rgba(1, 20, 63, 0.03)',
  opacity: status === 'locked' ? 0.68 : 1,
  minWidth: 0
});

const stepBadgeStyle = (status) => ({
  width: 24,
  height: 24,
  borderRadius: '50%',
  display: 'inline-grid',
  placeItems: 'center',
  flexShrink: 0,
  fontSize: 11.5,
  fontWeight: 700,
  background: status === 'done' ? '#ECFDF5' : status === 'current' ? '#01143F' : '#E2E8F0',
  color: status === 'done' ? '#059669' : status === 'current' ? '#FFFFFF' : '#475569'
});

const cleanDash = str => String(str || '').replace(/â€”/g, '—');

export function CaseWorkspace() {
  const {
    state,
    go,
    setModal,
    openAgentInspect,
    recordCustomerEvidence,
    chooseAmbiguity,
    toggleL1Check,
    updateCase,
    resolveTechException,
    escalateHuman,
    approveToHandback,
    markAwaiting,
    parkCase,
    returnToL1,
    flagTechException
  } = useNora();

  const c = state.cases.find(x => x.id === state.activeCaseId) || state.cases[0];
  const [draft, setDraft] = useState(c ? c.draft || '' : '');
  const [l1Notes, setL1Notes] = useState(c ? c.l1Notes || '' : '');
  const [writingManually, setWritingManually] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [openCheckHint, setOpenCheckHint] = useState(null);

  useEffect(() => {
    if (c) {
      setDraft(c.draft || '');
      setL1Notes(c.l1Notes || '');
      setWritingManually(false);
      setShowDetails(false);
      setOpenCheckHint(null);
    }
  }, [c?.id, c?.draft, c?.l1Notes]);

  if (!c) {
    return (
      <div className="cw-card">
        <div className="cw-card-b" style={{ alignItems: 'center', textAlign: 'center', padding: '48px 24px' }}>
          <h3 style={{ margin: 0 }}>No disputes in queue yet</h3>
          <p style={{ margin: 0, color: 'var(--muted)' }}>Import disputes from CRM Intake to start reviewing cases.</p>
          <button type="button" className="cw-primary-btn" style={{ width: 'auto', padding: '0 18px' }} onClick={() => go('intake')}>
            Go to CRM Intake →
          </button>
        </div>
      </div>
    );
  }

  const qTarget = effectiveQueue(c, state);
  const perm = roleCanAct(c, state);
  const bucket = classifyBucket(c);
  const isL1Red = state.role === 'L1' && bucket === 'red';
  const idOk = c.crmVerified && c.sysVerified;
  const rep = getReputationalRisk(c);
  const legRev = cleanDash(getAiLegalReview(c));
  const sent = getSentiment(c);
  const sentCls = sent.key.toLowerCase();
  const l1DraftChecks = c._l1Checks || (c.l1Review ? c.l1Review.checks : []) || [];
  const l1DraftAsk = c._l1Ask || (c.l1Review ? c.l1Review.ask : 'approve_draft');
  const draftEdited = (draft || '').trim() !== (c.draft || '').trim();
  const wordCount = (draft || '').trim() ? (draft || '').trim().split(/\s+/).length : 0;
  const charCount = (draft || '').length;

  const checkRows = [
    {
      label: 'Identity',
      tone: idOk ? 'ok' : 'bad',
      value: idOk ? 'Verified (2/2)' : 'Mismatch',
      Icon: idOk ? CheckCircle2 : ShieldAlert
    },
    {
      label: 'CRM match',
      tone: c.recordConflict ? 'bad' : 'ok',
      value: c.recordConflict ? 'Discrepancy flagged' : 'No discrepancy',
      Icon: c.recordConflict ? AlertCircle : CheckCircle2
    },
    {
      label: 'Evidence',
      tone: c.evidenceComplete ? 'ok' : 'warn',
      value: c.evidenceComplete ? 'Proof complete' : `Missing: ${c.missingEvidence[0] || 'Proof'}`,
      Icon: c.evidenceComplete ? CheckCircle2 : AlertTriangle
    },
    {
      label: 'Legal review',
      tone: c.legalRisk === 'High' ? 'bad' : 'ok',
      value: c.legalRisk === 'High' ? legRev : legRev,
      Icon: c.legalRisk === 'High' ? ShieldAlert : CheckCircle2
    },
    {
      label: 'Reputational risk',
      tone: rep.level === 'High' ? 'bad' : rep.level === 'Medium' ? 'warn' : 'ok',
      value: rep.level,
      Icon: rep.level === 'Low' ? CheckCircle2 : AlertTriangle
    }
  ];

  const tonePalette = {
    ok: { fg: '#047857', bg: '#ECFDF5', bd: '#A7F3D0' },
    warn: { fg: '#B45309', bg: '#FFFBEB', bd: '#FDE68A' },
    bad: { fg: '#B91C1C', bg: '#FEF2F2', bd: '#FECACA' }
  };

  const ambigPending = !!(c.ambiguity && !c.ambiguity.chosenOption);
  const canApproveHandback = perm.ok && !ambigPending && !isL1Red;
  const approveLbl = idOk ? 'Approve & Queue to Send' : 'Send Identity Check Reply';

  const nextActionHint = state.role === 'TECH' && c.status === 'tech_exception'
    ? 'Resolve AI issue & re-queue'
    : ambigPending
      ? 'Choose a policy option first'
      : isL1Red
        ? 'Escalate to L2 Manager'
        : approveLbl;

  const outcomePreview = state.role === 'TECH' && c.status === 'tech_exception'
    ? 'Logs calibration fix and returns this case to the operations queue.'
    : isL1Red
      ? 'Customer is NOT emailed yet — your Manager reviews this next.'
      : 'Queues this reply for CRM delivery (Step 12 Outbox).';

  const isFresh = c.noraAnalyzed === false || (!c.noraAnalyzed && !String(c.draft || '').trim() && c.status === 'open');

  const handleAnalyzeWithNora = () => {
    setModal({ type: 'analyzeCase', caseId: c.id });
  };

  if (isFresh) {
    return (
      <div className="cw-page">
        <BackButton label="Back to queue" onClick={() => go('queue')} />

        <div className="cw-header">
          <div>
            <div className="cw-eyebrow-row">
              <span className="cw-eyebrow mono">{c.id}</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 9px',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#F1F5F9',
                  border: '1px solid #CBD5E1',
                  color: '#334155',
                  fontSize: 11.5,
                  fontWeight: 600
                }}
              >
                <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#01143F' }} />
                Not analyzed yet
              </span>
            </div>
            <h2 className="cw-h1">
              {c.rawId} · <span className="cw-amount">{money(c.amount)}</span>
            </h2>
          </div>
        </div>

        {/* Frosted-glass 3-step ribbon — pre-analysis state */}
        <div style={glassTrayStyle} aria-label="Review workflow">
          {[
            { status: 'current', num: '1', title: '1. Analyze with NORA', sub: 'Run checks & draft reply' },
            { status: 'locked', num: '2', title: '2. Review findings & draft', sub: 'Unlocks after analysis' },
            { status: 'locked', num: '3', title: '3. Take action', sub: 'Escalate or queue for CRM' }
          ].map(st => (
            <div key={st.num} style={glassStepStyle(st.status)}>
              <span style={stepBadgeStyle(st.status)} aria-hidden="true">{st.num}</span>
              <div style={{ minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#01143F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.title}</b>
                <span style={{ display: 'block', fontSize: 12, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.sub}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Focused 2-column intake + Evidence Scanner card */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.92fr) minmax(0, 1.38fr)', gap: 18, alignItems: 'start' }}>
          <section
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 14,
              overflow: 'hidden'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #EEF1F6' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#01143F' }}>Incoming CRM message</h3>
                <span style={{ fontSize: 12, color: '#475569' }}>Raw dispute received before NORA review</span>
              </div>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: '3px 9px',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#F1F5F9',
                  border: '1px solid #CBD5E1',
                  color: '#334155'
                }}
              >
                {c.channel} · {c.lang}
              </span>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7, color: '#0F172A', whiteSpace: 'pre-wrap' }}>
                {cleanDash(c.msg)}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 12,
                  paddingTop: 14,
                  borderTop: '1px solid #EEF1F6',
                  fontSize: 12.5
                }}
              >
                <div>
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#475569', marginBottom: 3 }}>Category</span>
                  <b style={{ color: '#01143F' }}>{c.cardType || c.segment}</b>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#475569', marginBottom: 3 }}>CRM priority</span>
                  <b style={{ color: '#01143F' }}>{c.crmCriticality}</b>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#475569', marginBottom: 3 }}>Attachment</span>
                  <b style={{ color: '#01143F' }}>{c.attachment ? c.attachment.name : 'None'}</b>
                </div>
              </div>
            </div>

            {/* Expandable CRM Ticket Details — Reg E & Card Network intake fields (zero PII) */}
            {(() => {
              const seed = String(c.id || '8501').replace(/\D/g, '').slice(-4).padStart(4, '8');
              const num = parseInt(seed, 10) || 8501;
              const reasonLow = String(c.reason || '').toLowerCase();
              const isAtm = reasonLow.includes('atm');
              const isFraud = reasonLow.includes('unauthorized');
              const isDup = reasonLow.includes('duplicate');
              const isRefund = reasonLow.includes('refund');
              const isCorp = c.segment === 'Corporate';

              const disputeCategory = isFraud
                ? 'Fraud (Unauthorized)'
                : isDup
                  ? 'Processing Error'
                  : isRefund
                    ? 'Consumer Dispute'
                    : isAtm
                      ? 'ATM / Cash Dispense Error'
                      : 'Billing / Fee Dispute';

              const reasonCode = isFraud
                ? 'Visa 10.4 · Card-Absent Fraud'
                : isDup
                  ? 'Visa 12.6 · Duplicate Processing'
                  : isRefund
                    ? 'Mastercard 4853 · Credit Not Processed'
                    : isAtm
                      ? 'Visa 13.1 · Cash Not Dispensed'
                      : 'Mastercard 4834 · Fee / Point-of-Interaction';

              const mcc = isAtm
                ? '6011 · Automated Cash Disbursements'
                : isFraud
                  ? '4111 · Transportation / Rail'
                  : isCorp
                    ? '7399 · Business Services'
                    : '5999 · Miscellaneous Retail';

              const posMode = isAtm
                ? 'ATM (Chip / PIN)'
                : isFraud
                  ? 'E-Commerce (Card-Not-Present)'
                  : isCorp
                    ? 'Wire / ACH Reference'
                    : 'Chip (EMV Contactless)';

              const arn = `7483${seed}0261231${String((num * 37) % 100000000).padStart(8, '0')}`;
              const authCode = `A${String((num * 17) % 90000 + 10000)}`;
              const terminalId = `${isAtm ? 'ATM' : 'TID'}-${seed}`;
              const regE = !isCorp;

              const sections = [
                {
                  title: 'Ticket & channel',
                  rows: [
                    ['Case ID', c.id],
                    ['CRM reference', c.rawId],
                    ['Intake channel', `${c.channel} (${c.lang})`],
                    ['Intake status', 'New · Unreviewed'],
                    ['Version', `v${c.version || 1}`],
                    ['SLA window', c.slaTotalMins ? `${c.slaMinsLeft ?? c.slaTotalMins}m left of ${c.slaTotalMins}m` : '—']
                  ]
                },
                {
                  title: 'Dispute & network trace',
                  rows: [
                    ['Dispute category', disputeCategory],
                    ['Network reason code', reasonCode],
                    ['Amount & currency', `${money(c.amount)} USD`],
                    ['ARN (23-digit)', arn],
                    ['MCC', mcc],
                    ['POS / entry mode', posMode],
                    ['Auth code', authCode],
                    ['Terminal / MID', terminalId],
                    ['Account / card type', c.cardType || c.segment],
                    ['Tokenized card ref', `•••• ${(num * 3) % 9000 + 1000}`]
                  ]
                },
                {
                  title: 'Regulatory & compliance',
                  rows: [
                    ['Reg E applicable', regE ? 'Yes (Consumer EFT)' : 'No (Commercial)'],
                    ['Investigation clock', regE ? '10 business days (max 45–90d)' : 'Commercial SLA'],
                    ['Provisional credit', regE ? 'Eligible · Not issued' : 'Not applicable'],
                    ['Written statement', isFraud ? 'Required' : 'Not required'],
                    ['Notice date', '2026-12-31'],
                    ['Posting date', '2026-12-29']
                  ]
                },
                {
                  title: 'Upstream CRM signals',
                  rows: [
                    ['CRM priority', c.crmCriticality],
                    ['Contact check', c.crmVerified ? 'Verified' : 'Unverified', c.crmVerified ? '#047857' : '#B91C1C'],
                    ['Account match', c.sysVerified ? 'Matched' : 'Mismatch', c.sysVerified ? '#047857' : '#B91C1C'],
                    ['Record conflict', c.recordConflict ? 'Flagged' : 'None', c.recordConflict ? '#B91C1C' : '#047857'],
                    ['Attachment', c.attachment ? `${c.attachment.name} (${c.attachment.type || 'file'})` : 'None'],
                    ['Missing evidence', c.missingEvidence?.length ? c.missingEvidence.join(', ') : 'None']
                  ]
                }
              ];

              const totalFields = sections.reduce((sum, s) => sum + s.rows.length, 0) + 1;

              return (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 20px',
                      borderTop: '1px solid #EEF1F6',
                      background: '#F8FAFC'
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={showDetails}
                      onClick={() => setShowDetails(v => !v)}
                      style={{
                        height: 32,
                        padding: '0 12px',
                        border: '1px solid #CBD5E1',
                        borderRadius: 'var(--radius-control, 9px)',
                        background: showDetails ? '#01143F' : '#FFFFFF',
                        color: showDetails ? '#FFFFFF' : '#01143F',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {showDetails ? 'Hide details' : 'See ticket details'}
                    </button>
                    <span style={{ fontSize: 11.5, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                      {totalFields} CRM intake fields
                    </span>
                  </div>

                  {showDetails && (
                    <div style={{ borderTop: '1px solid #E2E8F0', background: '#FFFFFF', padding: '10px 20px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div>
                        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#475569', padding: '6px 0' }}>
                          Cardholder narrative (verbatim message)
                        </div>
                        <p style={{ margin: 0, padding: '11px 14px', borderRadius: 'var(--radius-control, 9px)', background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 13, lineHeight: 1.55, color: '#0F172A', whiteSpace: 'pre-wrap' }}>
                          {cleanDash(c.msg)}
                        </p>
                      </div>

                      {sections.map(sec => (
                        <div key={sec.title}>
                          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#475569', paddingBottom: 6 }}>
                            {sec.title}
                          </div>
                          <dl style={{ margin: 0, borderTop: '1px solid #E2E8F0' }}>
                            {sec.rows.map(([k, v, color]) => (
                              <div
                                key={k}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 12,
                                  padding: '7px 0',
                                  borderBottom: '1px solid #F1F5F9',
                                  fontSize: 12.5
                                }}
                              >
                                <dt style={{ color: '#475569' }}>{k}</dt>
                                <dd style={{ margin: 0, fontWeight: 600, color: color || '#0F172A', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                                  {v}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ))}

                      <p style={{ margin: 0, fontSize: 11.5, color: '#64748B', lineHeight: 1.45 }}>
                        Network trace &amp; regulatory fields are structured per Visa / Mastercard &amp; Reg E dispute intake standards. Zero customer PII is stored or displayed.
                      </p>
                    </div>
                  )}
                </>
              );
            })()}
          </section>

          <EvidenceScannerCard
            onAnalyze={handleAnalyzeWithNora}
            disabled={!perm.ok}
            disabledReason={perm.reason}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="cw-page">
      <BackButton label="Back to queue" onClick={() => go('queue')} />

      <div className="cw-header">
        <div>
          <div className="cw-eyebrow-row">
            <span className="cw-eyebrow mono">{c.id}</span>
            <span className={`cw-chip ${bucket === 'red' ? 'bad' : bucket === 'amber' ? 'warn' : 'ok'}`}>
              {bucket === 'red' ? 'Urgent · Red' : bucket === 'amber' ? 'Review · Amber' : 'Easy · Green'}
            </span>
            {c.status === 'open' && (
              <span className="cw-chip slate">
                {qTarget === 'L2' ? 'Needs L2 review' : 'Ready for review'}
              </span>
            )}
            {c.version > 1 && <span className="cw-chip warn">Reopened v{c.version}</span>}
          </div>
          <h2 className="cw-h1">
            {c.rawId} · <span className="cw-amount">{money(c.amount)}</span>
          </h2>
        </div>

      </div>

      {/* Frosted-glass 3-step guided ribbon */}
      <div style={glassTrayStyle} aria-label="Review workflow">
        {[
          { status: 'done', num: '1', title: '1. Read case & facts', sub: `${c.reason} · ${c.channel} (${c.lang})` },
          { status: draftEdited ? 'done' : 'current', num: '2', title: '2. Review AI response', sub: draftEdited ? 'Edited by operator' : 'Draft ready to review' },
          { status: 'current', num: '3', title: '3. Take action', sub: nextActionHint }
        ].map(st => (
          <div key={st.num} style={glassStepStyle(st.status)}>
            <span style={stepBadgeStyle(st.status)} aria-hidden="true">
              {st.status === 'done' ? <Check size={13} strokeWidth={2.5} /> : st.num}
            </span>
            <div style={{ minWidth: 0 }}>
              <b style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#01143F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.title}</b>
              <span style={{ display: 'block', fontSize: 12, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {c.version > 1 && (
        <div className="cw-guide warn">
          <AlertCircle size={17} strokeWidth={2} aria-hidden="true" />
          <div><b>Reopened case:</b> {c.v2Summary}</div>
        </div>
      )}

      {/* Executive NORA Summary — plain-English brief + 4 aligned facts */}
      {(() => {
        const flags = [];
        if (c.legalRisk === 'High') flags.push('legal/regulatory threat detected');
        if (c.recordConflict) flags.push('CRM discrepancy flagged');
        if (!c.evidenceComplete) flags.push(`missing ${c.missingEvidence?.[0] || 'supporting proof'}`);
        if (!c.crmVerified || !c.sysVerified) flags.push('identity check incomplete');
        const primaryBlocker = c.legalRisk === 'High'
          ? 'Legal escalation'
          : c.recordConflict
            ? 'Record conflict'
            : !c.evidenceComplete
              ? 'Missing evidence'
              : (!c.crmVerified || !c.sysVerified)
                ? 'ID verification'
                : 'No blockers';
        const blockerColor = (c.legalRisk === 'High' || c.recordConflict || !c.crmVerified || !c.sysVerified)
          ? '#991B1B'
          : !c.evidenceComplete
            ? '#92400E'
            : '#047857';
        const matchedRule = evalRule(c, state.l2Threshold, null, state);
        const segWord = c.segment === 'Corporate'
          ? 'A corporate customer'
          : c.segment === 'SME'
            ? 'An SME customer'
            : 'A retail customer';
        const reasonText = String(c.reason || 'transaction dispute').toLowerCase();
        const channelWord = String(c.channel || 'CRM').toLowerCase();

        const tonePart = sent.key === 'Angry'
          ? 'They are upset'
          : sent.key === 'Frustrated'
            ? 'They sound frustrated'
            : 'Their message is calm';

        const issueParts = [];
        if (c.legalRisk === 'High') {
          issueParts.push(
            c.legalTrigger?.code === 'REGULATOR'
              ? 'mentioned escalating to a regulator'
              : 'mentioned taking legal or ombudsman action'
          );
        }
        if (c.recordConflict) issueParts.push('our CRM record does not match their claim');
        if (!c.evidenceComplete) issueParts.push(`we still need their ${String(c.missingEvidence?.[0] || 'supporting receipt').toLowerCase()}`);
        if (!c.crmVerified || !c.sysVerified) issueParts.push('we could not fully verify who sent the message');

        const middleSentence = issueParts.length
          ? `${tonePart} and ${issueParts.join(', plus ')}.`
          : `${tonePart}, and every verification check came back clear.`;

        const ownerPhrase = isL1Red
          ? 'an L1 specialist to double-check the details and pass it to a manager'
          : qTarget === 'L2'
            ? 'an L2 manager to review and approve the final reply'
            : 'an L1 specialist to review the draft and send it back through CRM';

        const headline = c.legalRisk === 'High'
          ? 'Urgent: customer mentioned legal or regulatory escalation'
          : c.recordConflict
            ? 'Hold: CRM record conflicts with the customer’s claim'
            : !c.evidenceComplete
              ? `Ask for ${String(c.missingEvidence?.[0] || 'supporting proof').toLowerCase()} before deciding`
              : (!c.crmVerified || !c.sysVerified)
                ? 'Hold: sender identity could not be verified'
                : 'Clear to review: no risk flags found';

        const actionLabel = isL1Red
          ? 'Verify facts & escalate to L2'
          : c.legalRisk === 'High'
            ? 'Senior manager review required'
            : !c.evidenceComplete
              ? `Request proof (${state.timeoutDays || 15}d window)`
              : (!c.crmVerified || !c.sysVerified)
                ? 'Send verification hold reply'
                : 'Review draft & approve';

        const summaryLine = `${segWord} reached out by ${channelWord} disputing ${money(c.amount)} for a ${reasonText}. ${middleSentence} Our “${matchedRule.label}” policy routed this to ${ownerPhrase}.`;
        const bucketLabel = bucket === 'red' ? 'Urgent · Red' : bucket === 'amber' ? 'Review · Amber' : 'Easy · Green';
        const bucketDot = bucket === 'red' ? '#DC2626' : bucket === 'amber' ? '#D97706' : '#059669';

        return (
          <section
            aria-label="NORA case summary"
            style={{
              background: '#FFFFFF',
              border: '1px solid #01143F',
              borderRadius: 14,
              boxShadow: '0 8px 24px -14px rgba(1, 20, 63, 0.2)',
              overflow: 'hidden'
            }}
          >
            {/* High-contrast navy anchor header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '11px 22px',
                background: '#01143F',
                flexWrap: 'wrap'
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
                <img src={noraHorizontalDark} alt="NORA" style={{ height: 16, width: 'auto', display: 'block' }} />
                <span style={{ width: 1, height: 13, background: 'rgba(255,255,255,0.22)' }} aria-hidden="true" />
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#FFCB8F' }}>
                  Case summary
                </span>
              </div>
              <button
                type="button"
                onClick={() => openAgentInspect(c.id, 1)}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#FFFFFF',
                  cursor: 'pointer'
                }}
              >
                Inspect AI trace →
              </button>
            </div>

            {/* Primary verdict + recommended action */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.55fr) minmax(240px, 0.85fr)',
                gap: 20,
                padding: '18px 22px',
                alignItems: 'center'
              }}
            >
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: 20, lineHeight: 1.2, fontWeight: 700, letterSpacing: '-0.02em', color: '#01143F' }}>
                  {headline}
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.55, color: '#334155' }}>
                  {summaryLine}
                </p>
              </div>

              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#F1F5F9',
                  border: '1px solid #CBD5E1'
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#475569', marginBottom: 4 }}>
                  Recommended next step
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#01143F', lineHeight: 1.3 }}>
                  {actionLabel}
                </div>
              </div>
            </div>

            {/* 4 high-contrast key facts */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC'
              }}
            >
              {[
                { k: 'Disputed amount', v: money(c.amount), color: '#01143F' },
                { k: 'Priority', v: bucketLabel, dot: bucketDot, color: '#0F172A' },
                { k: 'Assigned queue', v: qTarget === 'L2' ? 'L2 Manager' : qTarget === 'L1' ? 'L1 Specialist' : qTarget, color: '#01143F' },
                { k: 'Key focus', v: primaryBlocker, color: blockerColor }
              ].map((cell, idx) => (
                <div
                  key={cell.k}
                  style={{
                    padding: '12px 22px',
                    borderLeft: idx === 0 ? 'none' : '1px solid #E2E8F0',
                    minWidth: 0
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569', marginBottom: 4 }}>
                    {cell.k}
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 700, color: cell.color, fontVariantNumeric: 'tabular-nums' }}>
                    {cell.dot ? <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: cell.dot, flexShrink: 0 }} /> : null}
                    <span>{cell.v}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      <div className="cw-grid" style={{ alignItems: 'start' }}>
        {/* LEFT COLUMN: Context & Facts */}
        <div className="cw-col">
          <section className="cw-card">
            <div className="cw-card-h">
              <div>
                <h3>Case context</h3>
                <span className="cw-card-sub">Message &amp; automated risk checks</span>
              </div>
              <span className="cw-chip slate">{c.segment} · {c.channel}</span>
            </div>

            <div className="cw-card-b">
              <div className="cw-msg">
                <div className="cw-msg-h">
                  <b>Customer message</b>
                  <span>Priority: {c.crmCriticality}</span>
                </div>
                <div className="cw-msg-b">{c.msg}</div>
              </div>

              {/* Clean typographic key-value ledger — zero pill clutter */}
              <div
                style={{
                  border: '1px solid #E2E6F0',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#FFFFFF',
                  overflow: 'hidden'
                }}
              >
                {checkRows.map(row => {
                  const dotColor = row.tone === 'bad' ? '#DC2626' : row.tone === 'warn' ? '#D97706' : '#059669';
                  const valColor = row.tone === 'bad' ? '#991B1B' : row.tone === 'warn' ? '#92400E' : '#0F172A';
                  return (
                    <div
                      key={row.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        padding: '11px 14px',
                        borderBottom: '1px solid #EEF1F6'
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#64748B' }}>{row.label}</span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 600,
                          color: valColor,
                          textAlign: 'right'
                        }}
                      >
                        <i
                          aria-hidden="true"
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: dotColor,
                            flex: 'none'
                          }}
                        />
                        <span>{row.value}</span>
                      </span>
                    </div>
                  );
                })}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '11px 14px'
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#64748B' }}>Sentiment</span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13,
                      fontWeight: 600,
                      color: sentCls === 'angry' ? '#991B1B' : sentCls === 'frustrated' ? '#92400E' : '#0F172A'
                    }}
                  >
                    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 11 }}>
                      {[5, 8, 11].map((h, i) => (
                        <i
                          key={h}
                          style={{
                            display: 'block',
                            width: 2.5,
                            height: h,
                            borderRadius: 2,
                            background: sentCls === 'angry' ? '#DC2626' : sentCls === 'frustrated' ? '#D97706' : '#059669',
                            opacity: i + 1 <= sent.heat ? 1 : 0.2
                          }}
                        />
                      ))}
                    </span>
                    <span>{sent.label}</span>
                  </span>
                </div>
              </div>

              {(() => {
                const txList = Array.isArray(c.transactions) ? c.transactions : [];
                if (txList.length === 0) {
                  return (
                    <div className="cw-guide warn" role="status">
                      <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
                      <div>
                        <b>No supporting transactions found.</b> Core Banking and Card Solution returned no matching entries for {c.rawId || c.id}. Verify manually in the source system before resolution.
                      </div>
                    </div>
                  );
                }
                const sources = [...new Set(txList.map(t => t.source).filter(Boolean))].join(' · ');
                return (
                  <div
                    style={{
                      border: '1px solid #E2E6F0',
                      borderRadius: 'var(--radius-control, 9px)',
                      background: '#FFFFFF',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '9px 14px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #EEF1F6'
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569' }}>
                        Transaction Summary
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
                        {sources || 'Source System'} · {txList.length}
                      </span>
                    </div>
                    {txList.map((tx, idx) => (
                      <div
                        key={tx.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '10px 14px',
                          borderBottom: idx < txList.length - 1 ? '1px solid #EEF1F6' : 'none'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {tx.description}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                            {tx.date} · {tx.source}{tx.id ? ` · ${tx.id}` : ''}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                            {money(tx.amount)}
                          </div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: tx.status === 'Not Posted' ? '#B45309' : '#047857' }}>
                            {tx.status || 'Posted'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {rep.level !== 'Low' && (
                <div className={`cw-guide ${rep.level === 'High' ? 'bad' : 'warn'}`}>
                  <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
                  <div><b>Reputational risk:</b> {rep.note}</div>
                </div>
              )}

              {c.attachment && (
                <div className="ocr-box">
                  <div className="ocr-h">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Paperclip size={13} aria-hidden="true" />
                      {c.attachment.name}
                    </span>
                    <span className="cw-chip warn">Statement photo</span>
                  </div>
                  <div className="ocr-result">
                    <strong>Disputed amount extracted</strong>
                    <span className="mono">{money(c.amount)}</span>
                  </div>
                </div>
              )}

              <details className="cw-details">
                <summary>More case signals &amp; details ▾</summary>
                <div className="cw-details-b">
                  <SentimentHeatmap c={c} />
                  <div className={`cw-signal${c.recordConflict ? ' bad' : ''}`}>
                    <b>CRM Reconciliation Signal</b>
                    {c.recordConflict ? 'CRM flagged a discrepancy requiring review.' : 'No discrepancy flagged by CRM.'}
                  </div>
                  {c.children.length > 0 && (
                    <div>
                      <span className="cw-label">Split disputes</span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {c.children.map(ch => <span key={ch} className="cw-chip navy mono">{ch}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              </details>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Split into Response Draft + Operator Action */}
        <div className="cw-col">
          {/* Card B: Clean, State-Driven Operator Action Panel */}
          <section
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 4px 14px -8px rgba(1, 20, 63, 0.12)'
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '14px 18px',
                background: '#F8FAFC',
                borderBottom: '1px solid #E2E8F0'
              }}
            >
              <div>
                <b style={{ display: 'block', fontSize: 15, fontWeight: 700, color: '#01143F', letterSpacing: '-0.015em' }}>
                  {c.status === 'awaiting_customer'
                    ? 'Waiting on customer'
                    : (c.status === 'delivered' || c.status === 'closed')
                      ? 'Case completed'
                      : 'Next step'}
                </b>
                <span style={{ display: 'block', fontSize: 12.5, color: '#475569', marginTop: 2 }}>
                  {c.status === 'awaiting_customer'
                    ? `Evidence window paused (${state.timeoutDays}d max)`
                    : (c.status === 'delivered' || c.status === 'closed')
                      ? 'Delivered to customer via CRM'
                      : isL1Red
                        ? `Complete the ${L1_CHECKS.length} checks below to unlock escalation`
                        : qTarget === 'L2'
                          ? 'Review L1’s submission and approve or send back'
                          : 'Review the draft below and queue it for CRM'}
                </span>
              </div>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#01143F',
                  padding: '3px 9px',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  whiteSpace: 'nowrap'
                }}
              >
                {qTarget === 'L1' ? 'L1 Specialist' : qTarget === 'L2' ? 'L2 Manager' : qTarget}
              </span>
            </div>

            {/* State 1: Waiting on customer evidence — show only the action that matters */}
            {c.status === 'awaiting_customer' ? (
              <div style={{ padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: '#475569' }}>
                  Editing and escalation are paused while this case waits for customer evidence. Once the document arrives, mark it received to unlock review.
                </p>
                <button
                  type="button"
                  onClick={() => recordCustomerEvidence(c.id)}
                  style={{
                    width: '100%',
                    height: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    border: 0,
                    borderRadius: 'var(--radius-control, 9px)',
                    background: '#01143F',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                  <span>Mark customer proof received</span>
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid #EEF1F6', fontSize: 12 }}>
                  <span style={{ color: '#64748B' }}>Missing: <b style={{ color: '#0F172A' }}>{c.missingEvidence?.[0] || 'Supporting proof'}</b></span>
                  <button
                    type="button"
                    onClick={() => flagTechException(c.id)}
                    style={{ border: 0, background: 'transparent', padding: 0, color: '#64748B', fontSize: 12, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Report AI error
                  </button>
                </div>
              </div>
            ) : (c.status === 'delivered' || c.status === 'closed') ? (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <dl style={{ margin: 0, padding: '4px 18px' }}>
                  {[
                    [
                      'Delivery status',
                      <span key="del" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#047857', fontWeight: 600 }}>
                        <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#059669' }} />
                        {c.status === 'closed' ? 'Closed via CRM' : 'Delivered via CRM'}
                      </span>
                    ],
                    ['Disputed amount', money(c.amount)],
                    ['Resolution version', `v${c.version || 1}`],
                    [
                      'Customer rating',
                      c.rating ? (
                        <span key="rat" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontVariantNumeric: 'tabular-nums' }}>
                          <span aria-hidden="true" style={{ display: 'inline-flex', gap: 2 }}>
                            {[1, 2, 3, 4, 5].map(n => (
                              <Star key={n} size={13} fill={n <= c.rating ? '#FFAB4C' : 'none'} color={n <= c.rating ? '#D97706' : '#CBD5E1'} strokeWidth={2} />
                            ))}
                          </span>
                          <span style={{ color: '#01143F', fontWeight: 700, marginLeft: 3 }}>{c.rating} / 5</span>
                        </span>
                      ) : (
                        <span key="unrated" style={{ color: '#64748B', fontWeight: 500 }}>Not rated yet</span>
                      )
                    ]
                  ].map(([label, val], idx) => (
                    <div
                      key={label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '11px 0',
                        borderBottom: idx < 3 ? '1px solid #EEF1F6' : 0,
                        fontSize: 13
                      }}
                    >
                      <dt style={{ color: '#475569', fontWeight: 500 }}>{label}</dt>
                      <dd style={{ margin: 0, color: '#0F172A', fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{val}</dd>
                    </div>
                  ))}
                </dl>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 18px',
                    borderTop: '1px solid #E2E8F0',
                    background: '#F8FAFC'
                  }}
                >
                  <BackButton label="Back to queue" onClick={() => go('queue')} />
                  <button
                    type="button"
                    onClick={() => go('handback')}
                    style={{
                      border: 0,
                      background: 'transparent',
                      padding: 0,
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: '#022169',
                      cursor: 'pointer'
                    }}
                  >
                    View handback log →
                  </button>
                </div>
              </div>
            ) : (
              /* State 2: Active review / decision — calm flat sheet, no nested boxes */
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {(!perm.ok || !idOk) && (
                  <div style={{ padding: '12px 18px', borderBottom: '1px solid #EEF1F6', fontSize: 13, color: '#92400E', background: '#FFFCF5', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <AlertCircle size={15} style={{ flex: 'none', marginTop: 2 }} aria-hidden="true" />
                    <span>
                      {!perm.ok ? <><b>Read-only:</b> {perm.reason}</> : <><b>Security hold:</b> Sender identity did not match — reply only asks them to verify.</>}
                    </span>
                  </div>
                )}

                {c.ambiguity && (
                  <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6', background: '#FFFCF5' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <b style={{ fontSize: 12.5, color: '#92400E' }}>Choose a policy option</b>
                      <span style={{ fontSize: 11, fontWeight: 600, color: c.ambiguity.chosenOption ? '#047857' : '#B45309' }}>
                        {c.ambiguity.chosenOption ? `Selected: ${c.ambiguity.chosenOption}` : 'Required'}
                      </span>
                    </div>
                    <p style={{ margin: '0 0 8px', fontSize: 12.5, color: '#475569' }}>{c.ambiguity.prompt}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {c.ambiguity.options.map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`ambig-opt ${c.ambiguity.chosenOption === opt.id ? 'on' : ''}`}
                          disabled={!perm.ok}
                          onClick={() => chooseAmbiguity(c.id, opt.id)}
                        >
                          <b>Option {opt.id}: {opt.label}</b>
                          <span>{opt.ruleHint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {state.role === 'L2' && c.l1Review && (() => {
                  const rev = c.l1Review;
                  const askObj = L2_ASK_OPTIONS.find(o => o.id === rev.ask) || L2_ASK_OPTIONS[0];
                  const draftChanged = rev.aiDraftBaseline ? (rev.aiDraftBaseline.trim() !== (draft || '').trim()) : false;
                  const divStatus = rev.divergedFromAi || draftChanged;
                  return (
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6' }}>
                      <div className={`contrast-card ${divStatus ? 'diverged' : 'agreed'}`} style={{ marginBottom: 0 }}>
                        <div className="contrast-head">
                          <b>Nora (AI) vs. L1 Analyst ({rev.actor})</b>
                          <span style={{ fontSize: 11.5, fontWeight: 600, color: divStatus ? '#B45309' : '#047857' }}>
                            {divStatus ? 'Needs L2 direction' : 'Agreed'}
                          </span>
                        </div>
                        <div className="contrast-grid">
                          <div className="contrast-col ai">
                            <div className="contrast-lbl">Nora&apos;s Assessment</div>
                            <ul>
                              <li><b>Bucket:</b> {bucket.toUpperCase()} · <b>Legal:</b> {legRev}</li>
                              <li><b>Sentiment:</b> <SentimentBadge c={c} /></li>
                              <li><b>Reputational risk:</b> {rep.level}</li>
                              <li><b>Suggested:</b> {evalRule(c, state.l2Threshold, null, state).label}</li>
                            </ul>
                          </div>
                          <div className={`contrast-col l1 ${divStatus ? 'div' : 'agr'}`}>
                            <div className="contrast-lbl">L1 Review ({rev.at})</div>
                            <ul>
                              <li><b>Ask:</b> {askObj.label}</li>
                              <li><b>Draft:</b> {draftChanged ? 'Modified by L1' : "Kept Nora's draft"}</li>
                              <li><b>Checks:</b> {(rev.checks || []).length}/{L1_CHECKS.length} done</li>
                              <li><b>Notes:</b> {rev.notes || 'No additional notes.'}</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {isL1Red ? (
                  <>
                    {/* Flat L1 checklist section with progress bar */}
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569' }}>
                          Verification
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: l1DraftChecks.length === L1_CHECKS.length ? '#047857' : '#01143F' }}>
                          {l1DraftChecks.length} / {L1_CHECKS.length} {l1DraftChecks.length === L1_CHECKS.length ? '· Ready' : ''}
                        </span>
                      </div>
                      <div style={{ height: 4, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden', marginBottom: 12 }}>
                        <div
                          style={{
                            width: `${(l1DraftChecks.length / L1_CHECKS.length) * 100}%`,
                            height: '100%',
                            borderRadius: 999,
                            background: l1DraftChecks.length === L1_CHECKS.length ? '#059669' : '#01143F',
                            transition: 'width 180ms ease, background 180ms ease'
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                        {L1_CHECKS.map(ch => {
                          const hintOpen = openCheckHint === ch.id;
                          const checked = l1DraftChecks.includes(ch.id);
                          return (
                            <div key={ch.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 13, color: checked ? '#475569' : '#0F172A', fontWeight: checked ? 400 : 500, cursor: perm.ok ? 'pointer' : 'default', lineHeight: 1.4, flex: 1 }}>
                                  <input
                                    type="checkbox"
                                    value={ch.id}
                                    disabled={!perm.ok}
                                    checked={checked}
                                    onChange={e => toggleL1Check(c.id, ch.id, e.target.checked)}
                                    style={{ marginTop: 2, width: 15, height: 15, accentColor: '#01143F', flexShrink: 0 }}
                                  />
                                  <span>{ch.label}</span>
                                </label>
                                {ch.hint && (
                                  <button
                                    type="button"
                                    aria-label={`Explain: ${ch.label}`}
                                    aria-expanded={hintOpen}
                                    title={ch.hint}
                                    onClick={() => setOpenCheckHint(hintOpen ? null : ch.id)}
                                    style={{
                                      display: 'inline-grid',
                                      placeItems: 'center',
                                      width: 22,
                                      height: 22,
                                      padding: 0,
                                      marginTop: 1,
                                      border: 0,
                                      borderRadius: '50%',
                                      background: hintOpen ? '#E2E8F0' : 'transparent',
                                      color: hintOpen ? '#01143F' : '#64748B',
                                      cursor: 'pointer',
                                      flexShrink: 0
                                    }}
                                  >
                                    <Info size={14} strokeWidth={2} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              {hintOpen && ch.hint && (
                                <p style={{ margin: '0 0 2px 24px', fontSize: 12, lineHeight: 1.45, color: '#475569' }}>
                                  {ch.hint}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Flat request & notes section */}
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div>
                        <label htmlFor="l1AskSelect" className="cw-label">Ask L2 Manager to</label>
                        <select
                          id="l1AskSelect"
                          value={l1DraftAsk}
                          disabled={!perm.ok}
                          onChange={e => updateCase(c.id, { _l1Ask: e.target.value })}
                          style={{
                            width: '100%',
                            height: 38,
                            padding: '0 10px',
                            border: '1px solid #D8DEE9',
                            borderRadius: 'var(--radius-control, 9px)',
                            background: '#FFFFFF',
                            color: '#0F172A',
                            fontSize: 13
                          }}
                        >
                          {L2_ASK_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="l1NotesEditor" className="cw-label">Notes for manager</label>
                        <textarea
                          id="l1NotesEditor"
                          readOnly={!perm.ok}
                          placeholder="What did you verify, and what do you recommend?"
                          value={l1Notes}
                          onChange={e => setL1Notes(e.target.value)}
                          style={{
                            width: '100%',
                            minHeight: 74,
                            padding: '10px 12px',
                            border: '1px solid #D8DEE9',
                            borderRadius: 'var(--radius-control, 9px)',
                            background: !perm.ok ? '#FAFBFE' : '#FFFFFF',
                            color: '#0F172A',
                            fontSize: 13,
                            lineHeight: 1.5,
                            resize: 'vertical',
                            fontFamily: 'inherit'
                          }}
                        />
                      </div>
                    </div>
                  </>
                ) : c.l1Notes ? (
                  <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6' }}>
                    <label htmlFor="l1NotesEditor" className="cw-label">L1 analyst notes</label>
                    <textarea
                      id="l1NotesEditor"
                      readOnly
                      value={l1Notes}
                      style={{
                        width: '100%',
                        minHeight: 68,
                        padding: '10px 12px',
                        border: '1px solid #E2E6F0',
                        borderRadius: 'var(--radius-control, 9px)',
                        background: '#FAFBFE',
                        color: '#334155',
                        fontSize: 13,
                        lineHeight: 1.5,
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>
                ) : null}

                {/* Primary CTA + quiet text links */}
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    {state.role === 'TECH' && c.status === 'tech_exception' ? (
                      <button
                        type="button"
                        onClick={() => resolveTechException(c.id)}
                        style={{
                          width: '100%', height: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          border: 0, borderRadius: 'var(--radius-control, 9px)', background: '#01143F', color: '#FFFFFF',
                          fontSize: 13.5, fontWeight: 600, cursor: 'pointer'
                        }}
                      >
                        <span>Resolve Nora Issue &amp; Re-Queue</span>
                        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    ) : isL1Red ? (
                      <button
                        type="button"
                        className="cw-primary-btn"
                        disabled={!perm.ok}
                        onClick={() => escalateHuman(c.id, 'L2', draft, l1Notes, l1DraftChecks, l1DraftAsk)}
                      >
                        <span>Send to Manager</span>
                        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="cw-primary-btn"
                        disabled={!canApproveHandback}
                        onClick={() => approveToHandback(c.id, draft, l1Notes)}
                      >
                        <span>{approveLbl}</span>
                        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                    <div style={{ marginTop: 8, textAlign: 'center', fontSize: 12, color: '#64748B' }}>{outcomePreview}</div>
                  </div>

                  {/* Secondary 3-D action buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 12, borderTop: '1px solid #EEF1F6' }}>
                    {qTarget === 'L1' ? (
                      <>
                        <button
                          type="button"
                          className="cw-sec-btn"
                          disabled={!perm.ok}
                          onClick={() => markAwaiting(c.id)}
                        >
                          Ask for proof ({state.timeoutDays}d)
                        </button>
                        <button
                          type="button"
                          className="cw-sec-btn"
                          disabled={!perm.ok}
                          onClick={() => parkCase(c.id, l1Notes)}
                        >
                          Hold for later
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="cw-sec-btn"
                          disabled={!perm.ok}
                          onClick={() => returnToL1(c.id)}
                        >
                          Send back to L1
                        </button>
                        <button
                          type="button"
                          className="cw-sec-btn bad"
                          disabled={!perm.ok}
                          onClick={() => escalateHuman(c.id, 'Senior', draft, l1Notes, l1DraftChecks, l1DraftAsk)}
                        >
                          Escalate to Senior
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="cw-sec-btn"
                      onClick={() => flagTechException(c.id)}
                    >
                      Report AI error
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Card A: Clean Email Reply Composer */}
          <section
            style={{
              background: '#FFFFFF',
              border: '1px solid #D8DEE9',
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: '0 2px 10px rgba(1, 20, 63, 0.04)'
            }}
          >
            {/* Title bar — crisp high-contrast dark navy */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '11px 16px',
                background: '#01143F',
                borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Mail size={15} strokeWidth={2} style={{ color: '#FFCB8F' }} aria-hidden="true" />
                <b style={{ fontSize: 13.5, fontWeight: 600, color: '#FFFFFF' }}>
                  Reply draft
                </b>
                <span style={{ fontSize: 11.5, color: '#C7D6F5' }}>
                  · {draftEdited ? 'Edited' : 'Unchanged'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                {draftEdited && perm.ok && (
                  <button
                    type="button"
                    onClick={() => setDraft(c.draft || '')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 9px',
                      border: '1px solid rgba(255, 255, 255, 0.28)',
                      borderRadius: 'var(--radius-control, 9px)',
                      background: 'rgba(255, 255, 255, 0.12)',
                      color: '#FFFFFF',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 'var(--radius-control, 9px)',
                    background: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.24)',
                    color: '#FFFFFF'
                  }}
                >
                  Draft · Not sent
                </span>
              </div>
            </div>

            {/* Email Header Fields: From / To / Subject */}
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 13 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px 1fr',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderBottom: '1px solid #EEF1F6'
                }}
              >
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>From</span>
                <span style={{ color: '#334155', fontSize: 12.5 }}>
                  Northbridge Disputes Team <span style={{ color: '#64748B' }}>&lt;disputes@northbridge.bank&gt;</span>
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px 1fr',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderBottom: '1px solid #EEF1F6'
                }}
              >
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>To</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    className="mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-control, 9px)',
                      background: '#EEF1F6',
                      color: '#01143F',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    {c.rawId}
                  </span>
                  <span style={{ fontSize: 12, color: '#64748B' }}>{c.channel} · {c.lang}</span>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px 1fr',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 16px',
                  borderBottom: '1px solid #E2E6F0'
                }}
              >
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Subject</span>
                <span style={{ color: '#01143F', fontWeight: 600, fontSize: 13 }}>
                  Re: {c.reason} (Ref: {c.id})
                </span>
              </div>
            </div>

            {/* Email Body */}
            {!draft.trim() && !writingManually ? (
              <div
                style={{
                  minHeight: 290,
                  padding: '36px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 10,
                  background: '#FAFBFE'
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 600, color: '#01143F' }}>
                  No reply drafted yet
                </div>
                <p style={{ margin: 0, maxWidth: 360, fontSize: 13, lineHeight: 1.5, color: '#64748B' }}>
                  Review the case message and verification ledger first. Generate a reply when you are ready to proceed.
                </p>
                {perm.ok && !ambigPending && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const next = buildDraft(c, state.timeoutDays || 15);
                        setDraft(next);
                        updateCase(c.id, { draft: next });
                      }}
                      style={{
                        height: 36,
                        padding: '0 14px',
                        border: 0,
                        borderRadius: 'var(--radius-control, 9px)',
                        background: '#01143F',
                        color: '#FFFFFF',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Generate draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setWritingManually(true)}
                      style={{
                        height: 36,
                        padding: '0 14px',
                        border: '1px solid #D8DEE9',
                        borderRadius: 'var(--radius-control, 9px)',
                        background: '#FFFFFF',
                        color: '#01143F',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Write manually
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <textarea
                id="draftEditor"
                aria-label="Email reply body"
                readOnly={!(perm.ok && !ambigPending)}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                placeholder="Write your reply here…"
                style={{
                  display: 'block',
                  width: '100%',
                  minHeight: 290,
                  padding: '16px 18px',
                  border: 0,
                  outline: 'none',
                  resize: 'vertical',
                  background: !(perm.ok && !ambigPending) ? '#FAFBFE' : '#FFFFFF',
                  color: '#111827',
                  fontSize: 14,
                  lineHeight: 1.65,
                  fontFamily: 'inherit'
                }}
              />
            )}

            {/* Email Composer Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '9px 16px',
                borderTop: '1px solid #EEF1F6',
                background: '#FAFBFE',
                fontSize: 11.5,
                color: '#64748B'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Paperclip size={12} aria-hidden="true" />
                {c.attachment ? c.attachment.name : 'No attachments'}
              </span>
              <span className="mono">{wordCount} words · {charCount} chars</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
