import React, { useEffect } from 'react';
import {
  buildRuleTrace,
  classifyBucket,
  effectiveQueue,
  evalRule,
  getAiLegalReview,
  getReputationalRisk,
  getSentiment
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import { SentimentBadge, SentimentHeatmap } from '../shared/SentimentUI.jsx';
import { BackButton } from '../shared/BackButton.jsx';

const R = 'var(--radius-control, 9px)';
const cleanDash = (s) => (typeof s === 'string' ? s.replace(/â€”/g, '—') : s);

const dotStyle = (color) => ({
  display: 'inline-block',
  width: 7,
  height: 7,
  borderRadius: '50%',
  background: color,
  flexShrink: 0
});

const sectionCard = {
  background: '#FFFFFF',
  border: '1px solid #E5E9F0',
  borderRadius: 14,
  overflow: 'hidden'
};

function KeyValueList({ rows }) {
  return (
    <dl style={{ margin: 0, borderTop: '1px solid #EEF1F6' }}>
      {rows.map(([label, value, tone]) => (
        <div
          key={label}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '11px 0',
            borderBottom: '1px solid #F1F5F9',
            fontSize: 13
          }}
        >
          <dt style={{ color: '#64748B', fontWeight: 500 }}>{label}</dt>
          <dd
            style={{
              margin: 0,
              fontWeight: 600,
              color: tone === 'bad' ? '#B91C1C' : tone === 'warn' ? '#B45309' : tone === 'ok' ? '#047857' : '#0F172A',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textAlign: 'right',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {tone ? <span style={dotStyle(tone === 'bad' ? '#DC2626' : tone === 'warn' ? '#D97706' : '#059669')} aria-hidden="true" /> : null}
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function AgentTrace() {
  const { state, patchState, go, flagTechException } = useNora();
  const isAdmin = state.role === 'RULES';
  const c = state.cases.find(x => x.id === state.agentCaseId) || state.cases[0];

  useEffect(() => {
    if (state.agentPaused || !state.agentSpeedMs) return undefined;
    const timer = setInterval(() => {
      patchState(prev => {
        if (prev.agentPaused) return prev;
        if ((prev.agentStep ?? 0) >= 5) return { ...prev, agentPaused: true };
        const next = (prev.agentStep ?? 0) + 1;
        return { ...prev, agentStep: next, agentSelected: next };
      });
    }, state.agentSpeedMs || 2200);
    return () => clearInterval(timer);
  }, [state.agentPaused, state.agentSpeedMs, patchState]);

  if (!c) {
    return (
      <div style={{ ...sectionCard, padding: '56px 24px', textAlign: 'center', fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)" }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 600, color: '#01143F' }}>No disputes to inspect</h2>
        <p style={{ margin: '0 0 18px', fontSize: 14, color: '#64748B' }}>
          {isAdmin
            ? 'Load sample disputes in Admin Intake to inspect Nora’s step-by-step trace.'
            : 'Waiting for an administrator to ingest disputes from CRM.'}
        </p>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => go('intake')}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: R,
              border: 0,
              background: '#01143F',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Go to Intake →
          </button>
        ) : (
          <BackButton label="Back to Disputes" onClick={() => go('queue')} style={{ alignSelf: 'center' }} />
        )}
      </div>
    );
  }

  const r = evalRule(c, state.l2Threshold, null, state);
  const qTarget = effectiveQueue(c, state);
  const verifiedUpTo = c.verifiedUpTo ?? (c.status === 'open' || c.status === 'awaiting_customer' || c.status === 'parked' ? 5 : 6);
  const isPlaying = !state.agentPaused;
  const st = state.agentStep ?? 5;
  const sel = state.agentSelected ?? 0;
  const crmTicket = 'CRM-' + c.id.replace('DSP-', '');
  const confScore = c.ambiguity ? 0.715 : c.attachment ? 0.928 : 0.964;
  const confPct = Math.round(confScore * 100);

  const nodes = [
    {
      short: 'Intake',
      title: 'CRM Dispute Intake',
      checks: '3/3 passed',
      conclusion: `Accepted ${c.id} as an eligible transaction dispute from ${c.channel} (${c.lang}) with CRM priority "${c.crmCriticality}".`
    },
    {
      short: 'Extract & ID',
      title: 'Extraction & Identity',
      checks: c.crmVerified && c.sysVerified ? '2/2 verified' : '1/2 verified',
      conclusion: `Extracted "${c.reason}" for ${money(c.amount)} (${c.lang}) at ${(confScore * 100).toFixed(1)}% confidence. ${c.crmVerified && c.sysVerified ? 'Dual-layer identity verified.' : 'Identity mismatch flagged.'}`
    },
    {
      short: 'Risk & Policy',
      title: 'Risk & Policy Assessment',
      checks: '5/5 evaluated',
      conclusion: `Legal risk: ${c.legalRisk}. Evidence: ${c.evidenceComplete ? 'Complete' : 'Incomplete'}. CRM discrepancy: ${c.recordConflict ? 'Detected' : 'None'}.`
    },
    {
      short: 'Routing',
      title: 'Policy Routing Engine',
      checks: 'First-match',
      conclusion: `Policy rule matched "${r.label}" and assigned queue ${qTarget}.`
    },
    {
      short: 'Draft',
      title: 'Response Preparation',
      checks: '4/4 passed',
      conclusion: `Drafted a ${c.lang} reply using the ${c.legalRisk === 'High' ? 'Neutral Legal Acknowledgment' : c.cardAction ? 'Unauthorized Card Guidance' : !c.evidenceComplete ? 'Missing Evidence Request' : 'Standard Resolution'} template.`
    },
    {
      short: 'Human gate',
      title: 'Human Review & Handback',
      checks: 'Gate ready',
      conclusion: `Held at human review gate for ${qTarget} action before queuing back to Northbridge CRM.`
    }
  ];

  const cur = nodes[sel] || nodes[0];
  const bucket = classifyBucket(c);
  const bucketColor = bucket === 'red' ? '#DC2626' : bucket === 'amber' ? '#D97706' : '#059669';
  const bucketLabel = bucket === 'red' ? 'Urgent' : bucket === 'amber' ? 'Review' : 'Easy';
  const idOk = c.crmVerified && c.sysVerified;
  const qLabel = qTarget === 'L1' ? 'Specialist (L1)' : qTarget === 'L2' ? 'Manager (L2)' : qTarget;
  const overLimit = c.amount >= state.l2Threshold;
  const barPct = Math.min(100, Math.max(6, Math.round((c.amount / Math.max(state.l2Threshold * 2, c.amount)) * 100)));
  const sent = getSentiment(c);
  const rep = getReputationalRisk(c);
  const legRev = getAiLegalReview(c);

  const renderStepPanel = () => {
    if (sel === 0) {
      return (
        <>
          <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#334155' }}>{cur.conclusion}</p>
          <KeyValueList rows={[
            ['CRM ticket', crmTicket],
            ['Channel & locale', `${c.channel} · ${c.lang}`],
            ['CRM priority tag', `${c.crmCriticality} (authoritative)`],
            ['Duplicate check', '0 duplicates merged', 'ok']
          ]} />
          <p style={{ margin: '14px 0 0', fontSize: 12, color: '#64748B' }}>
            Non-disputes (password resets, compliments, general inquiries) are filtered upstream by CRM before intake.
          </p>
        </>
      );
    }
    if (sel === 1) {
      return (
        <>
          <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#334155' }}>{cur.conclusion}</p>
          <KeyValueList rows={[
            ['Dispute type', c.reason],
            ['Extracted amount', money(c.amount)],
            ['Product tier', c.cardType || 'Standard Checking'],
            ['Dispute splits', c.children?.length ? `${c.children.length} child cases` : 'Single dispute'],
            ['Layer 1 · CRM contact', c.crmVerified ? 'Verified' : 'Unverified', c.crmVerified ? 'ok' : 'bad'],
            ['Layer 2 · Account holder', c.sysVerified ? 'Matched' : 'Mismatch', c.sysVerified ? 'ok' : 'bad']
          ]} />
        </>
      );
    }
    if (sel === 2) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#334155' }}>{cur.conclusion}</p>
          <SentimentHeatmap c={c} />
          <KeyValueList rows={[
            ['Legal review', legRev, c.legalRisk === 'High' ? 'bad' : 'ok'],
            ['Reputational risk', rep.level, rep.level === 'High' ? 'bad' : rep.level === 'Medium' ? 'warn' : 'ok'],
            ['Supporting proof', c.evidenceComplete ? 'Complete' : 'Missing', c.evidenceComplete ? 'ok' : 'warn'],
            ['CRM reconciliation', c.recordConflict ? 'Discrepancy flagged' : 'Matches CRM', c.recordConflict ? 'bad' : 'ok'],
            ['Card policy', c.cardAction === 'provide_block_links' ? 'Self-block guidance' : 'Standard', 'ok']
          ]} />
          {rep.level !== 'Low' && (
            <p style={{ margin: 0, fontSize: 12, color: rep.level === 'High' ? '#B91C1C' : '#92400E', lineHeight: 1.5 }}>
              <b>Reputational note:</b> {rep.note}
            </p>
          )}
        </div>
      );
    }
    if (sel === 3) {
      const trace = buildRuleTrace(c, state.l2Threshold, null, state);
      return (
        <>
          <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#334155' }}>
            First matching policy rule: <b style={{ color: '#01143F' }}>{r.label}</b> → <b style={{ color: '#01143F' }}>{qLabel}</b>
          </p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: '1px solid #EEF1F6' }}>
            {trace.map(tr => {
              const matched = tr.st === 'match';
              const skipped = tr.st !== 'match' && tr.st !== 'pass';
              return (
                <li
                  key={tr.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom: '1px solid #F1F5F9',
                    fontSize: 13,
                    opacity: skipped ? 0.55 : 1
                  }}
                >
                  <span style={{ color: matched ? '#01143F' : '#334155', fontWeight: matched ? 600 : 400 }}>
                    {tr.cond} <span style={{ color: '#64748B', fontWeight: 400 }}>({tr.val})</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', color: matched ? '#B45309' : skipped ? '#64748B' : '#047857' }}>
                    <span style={dotStyle(matched ? '#D97706' : skipped ? '#94A3B8' : '#059669')} aria-hidden="true" />
                    {matched ? `Matched → ${tr.out}` : skipped ? 'Skipped' : 'False'}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      );
    }
    if (sel === 4) {
      return (
        <>
          <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#334155' }}>{cur.conclusion}</p>
          <KeyValueList rows={[
            ['Amount cited', money(c.amount), 'ok'],
            ['Language', c.lang, 'ok'],
            ['Fault / liability check', 'Neutral wording passed', 'ok'],
            ['Delivery gate', 'Human approval required', 'ok']
          ]} />
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #EEF1F6', fontSize: 13, lineHeight: 1.6, color: '#1E293B', whiteSpace: 'pre-wrap', maxHeight: 180, overflowY: 'auto' }}>
            {cleanDash(c.draft)}
          </div>
        </>
      );
    }
    return (
      <>
        <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#334155' }}>{cur.conclusion}</p>
        <KeyValueList rows={[
          ['Assigned queue', qLabel],
          ['Claimed by', c.claimedBy || 'Unclaimed'],
          ['Case version', `v${c.version || 1}`],
          ['CRM delivery', c.status === 'delivered' ? 'Delivered' : c.status === 'crm_handback' ? 'Queued' : 'Awaiting approval']
        ]} />
        <p style={{ margin: '14px 0 0', fontSize: 12, color: '#64748B' }}>
          Nothing is sent directly from NORA — approved replies are queued for CRM after recipient verification.
        </p>
      </>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)" }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <BackButton label="Back to case" onClick={() => go('workspace', c.id)} style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
            Audit &amp; Transparency · Steps 01–12
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 32, lineHeight: 1.12, fontWeight: 700, letterSpacing: '-0.03em', color: '#01143F' }}>
              AI trace<span style={{ color: '#FFAB4C' }}>.</span>
            </h1>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#0F172A' }}>
              <span style={dotStyle(bucketColor)} aria-hidden="true" />
              {bucketLabel}
            </span>
            <SentimentBadge c={c} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            aria-label="Select dispute case"
            value={c.id}
            onChange={e => patchState({ agentCaseId: e.target.value, agentSelected: 0 })}
            style={{
              height: 34,
              padding: '0 10px',
              borderRadius: R,
              border: '1px solid #D8DEE9',
              background: '#FFFFFF',
              color: '#01143F',
              fontSize: 12,
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {state.cases.map(x => (
              <option key={x.id} value={x.id}>{x.id} · {x.rawId} ({money(x.amount)})</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => flagTechException(c.id)}
            style={{
              height: 34,
              padding: '0 12px',
              borderRadius: R,
              border: '1px solid #FECACA',
              background: '#FFFFFF',
              color: '#B91C1C',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Report AI error
          </button>
        </div>
      </header>

      {/* Frosted-glass 6-step tray */}
      <nav
        aria-label="Nora processing steps"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: 6,
          padding: 6,
          background: 'linear-gradient(180deg, rgba(220, 228, 240, 0.65) 0%, rgba(235, 240, 248, 0.78) 100%)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: '1px solid #C5CFE0',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 1px 3px rgba(1, 20, 63, 0.05)',
          borderRadius: 15
        }}
      >
        {nodes.map((n, i) => {
          const isDone = isPlaying ? i < st : i < verifiedUpTo;
          const active = sel === i;
          return (
            <button
              key={n.title}
              type="button"
              onClick={() => patchState({ agentSelected: i })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 12px',
                borderRadius: 10,
                border: active ? '1px solid rgba(100, 116, 139, 0.42)' : '1px solid rgba(148, 163, 184, 0.28)',
                background: active
                  ? 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)'
                  : 'rgba(255, 255, 255, 0.58)',
                boxShadow: active
                  ? '0 6px 14px -8px rgba(1, 20, 63, 0.2), 0 1px 2px rgba(1, 20, 63, 0.06), inset 0 1px 0 #FFFFFF'
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                color: active ? '#01143F' : '#334155',
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                textAlign: 'left',
                minWidth: 0,
                transform: active ? 'translateY(-1px)' : 'none',
                transition: 'transform 140ms ease, background 140ms ease, box-shadow 140ms ease'
              }}
            >
              <span style={dotStyle(active ? '#01143F' : isDone ? '#059669' : '#94A3B8')} aria-hidden="true" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {i + 1}. {n.short}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Frosted-glass 3-card summary metrics tray */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1.2fr)',
          gap: 6,
          padding: 6,
          background: 'linear-gradient(180deg, rgba(220, 228, 240, 0.65) 0%, rgba(235, 240, 248, 0.78) 100%)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: '1px solid #C5CFE0',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 1px 3px rgba(1, 20, 63, 0.05)',
          borderRadius: 15
        }}
      >
        <div style={{ padding: '16px 18px', borderRadius: 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)', border: '1px solid rgba(148, 163, 184, 0.34)', boxShadow: '0 4px 12px -6px rgba(1,20,63,0.14), 0 1px 2px rgba(1,20,63,0.04), inset 0 1px 0 #FFFFFF' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Extraction confidence</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', color: confPct >= 85 ? '#047857' : '#B45309', fontVariantNumeric: 'tabular-nums' }}>
              {confPct}%
            </span>
            <span style={{ fontSize: 12, color: '#475569' }}>{confPct >= 85 ? 'High certainty' : 'Needs choice'}</span>
          </div>
        </div>

        <div style={{ padding: '16px 18px', borderRadius: 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)', border: '1px solid rgba(148, 163, 184, 0.34)', boxShadow: '0 4px 12px -6px rgba(1,20,63,0.14), 0 1px 2px rgba(1,20,63,0.04), inset 0 1px 0 #FFFFFF' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Amount vs. L2 limit ({money(state.l2Threshold)})</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: overLimit ? '#B91C1C' : '#047857', fontVariantNumeric: 'tabular-nums' }}>{money(c.amount)}</span>
          </div>
          <div style={{ height: 6, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
            <div style={{ width: `${barPct}%`, height: '100%', borderRadius: 999, background: overLimit ? '#DC2626' : '#059669' }} />
          </div>
          <div style={{ fontSize: 11.5, color: '#475569', marginTop: 6 }}>
            {overLimit ? 'Above limit — requires Manager (L2) review' : 'Within Specialist (L1) threshold'}
          </div>
        </div>

        <div style={{ padding: '16px 18px', borderRadius: 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)', border: '1px solid rgba(148, 163, 184, 0.34)', boxShadow: '0 4px 12px -6px rgba(1,20,63,0.14), 0 1px 2px rgba(1,20,63,0.04), inset 0 1px 0 #FFFFFF', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', alignContent: 'center', fontSize: 12.5 }}>
          {[
            ['Identity', idOk ? '2/2 OK' : 'Mismatch', idOk ? '#059669' : '#DC2626'],
            ['CRM record', c.recordConflict ? 'Conflict' : 'Match', c.recordConflict ? '#DC2626' : '#059669'],
            ['Evidence', c.evidenceComplete ? 'Complete' : 'Missing', c.evidenceComplete ? '#059669' : '#D97706'],
            ['Legal', c.legalRisk, c.legalRisk === 'High' ? '#DC2626' : '#059669']
          ].map(([k, v, col]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ color: '#475569' }}>{k}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, color: '#0F172A' }}>
                <span style={dotStyle(col)} aria-hidden="true" />
                {v}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Detail grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 16, alignItems: 'start' }}>
        <section style={{ ...sectionCard, border: '1px solid #CBD5E1' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC' }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#01143F' }}>CRM input details</h2>
            <span style={{ fontSize: 12, fontWeight: 500, color: '#475569' }}>{c.channel} · {c.lang}</span>
          </div>
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569', marginBottom: 6 }}>
                <span>Cardholder message</span>
                <span>{c.rawId}</span>
              </div>
              <p style={{ margin: 0, padding: '11px 14px', borderRadius: R, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 13.5, lineHeight: 1.6, color: '#0F172A', whiteSpace: 'pre-wrap' }}>
                {cleanDash(c.msg)}
              </p>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569', marginBottom: 6 }}>
                Dispute &amp; intake metadata
              </div>
              <KeyValueList rows={[
                ['Case / CRM ref', `${c.id} · ${crmTicket}`],
                ['Reason', c.reason],
                ['Amount', money(c.amount)],
                ['Account / card', c.cardType || c.segment],
                ['CRM priority', `${c.crmCriticality} (authoritative)`],
                ['SLA window', c.slaTotalMins ? `${c.slaMinsLeft ?? c.slaTotalMins}m left of ${c.slaTotalMins}m` : '—'],
                ['Dispute splits', c.children?.length ? `${c.children.length} child cases` : 'Single dispute']
              ]} />
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#475569', marginBottom: 6 }}>
                Upstream CRM signals
              </div>
              <KeyValueList rows={[
                ['Contact check', c.crmVerified ? 'Verified' : 'Unverified', c.crmVerified ? 'ok' : 'bad'],
                ['Account match', c.sysVerified ? 'Matched' : 'Mismatch', c.sysVerified ? 'ok' : 'bad'],
                ['Record conflict', c.recordConflict ? 'Flagged' : 'None', c.recordConflict ? 'bad' : 'ok'],
                ['Attachment', c.attachment ? c.attachment.name : 'None'],
                ['Missing proof', c.missingEvidence?.length ? c.missingEvidence.join(', ') : 'None'],
                ['Detected tone', sent.label]
              ]} />
            </div>
          </div>
        </section>

        <section style={{ ...sectionCard, border: '1px solid #01143F', boxShadow: '0 8px 24px -14px rgba(1, 20, 63, 0.22)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 20px', background: '#01143F' }}>
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 600, color: '#FFFFFF' }}>
              Step {sel + 1} of 6 · {cur.title}
            </h2>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#FFCB8F' }}>{cur.checks}</span>
          </div>
          <div style={{ padding: '18px 20px' }}>
            {renderStepPanel()}
          </div>
        </section>
      </div>
    </div>
  );
}
