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
import { esc, money } from '../../utils/format.js';
import { SentimentBadge, SentimentHeatmap } from '../shared/SentimentUI.jsx';

export function AgentTrace() {
  const { state, patchState, go, flagTechException } = useNora();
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
      <div className="card">
        <div className="card-b" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <h3 style={{ margin: '0 0 8px' }}>No Disputes to Inspect</h3>
          <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>Import disputes from CRM Intake first.</p>
          <button type="button" className="btn pri" onClick={() => go('simulator')}>Go to CRM Intake →</button>
        </div>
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

  const nodes = [
    {
      title: 'CRM Dispute Intake',
      checks: '3/3 passed',
      conclusion: `Accepted ${c.id} as an eligible transaction dispute from ${c.channel} (${c.lang}) with CRM priority "${c.crmCriticality}".`
    },
    {
      title: 'Document Extraction & ID',
      checks: `${c.crmVerified && c.sysVerified ? '2/2 ID' : '1/2 ID'}`,
      conclusion: `Extracted "${c.reason}" for ${money(c.amount)} (${c.lang}) at ${(confScore * 100).toFixed(1)}% confidence and ${c.crmVerified && c.sysVerified ? 'verified dual-layer identity' : 'flagged an identity mismatch'}.`
    },
    {
      title: 'Risk & Policy Assessment',
      checks: '5/5 evaluated',
      conclusion: `Assessed Legal Risk as ${c.legalRisk}, Evidence as ${c.evidenceComplete ? 'Complete' : 'Incomplete'}, and CRM Discrepancy as ${c.recordConflict ? 'Detected' : 'None'}.`
    },
    {
      title: 'Policy Routing Engine',
      checks: '7 rules checked',
      conclusion: `External bank policy rules matched "${r.label}" and assigned queue ${qTarget}.`
    },
    {
      title: 'Response Preparation',
      checks: '4/4 passed',
      conclusion: `Drafted a ${c.lang} response using the ${c.legalRisk === 'High' ? 'Neutral Legal Acknowledgment' : c.cardAction ? 'Unauthorized Card Guidance' : !c.evidenceComplete ? 'Missing Evidence Request' : 'Standard Resolution'} template and passed all safety checks.`
    },
    {
      title: 'Human Review & CRM Handback',
      checks: 'Gate Ready',
      conclusion: `Held at human review gate for ${qTarget} action before syncing back to Northbridge CRM.`
    }
  ];

  const cur = nodes[sel] || nodes[0];
  const bucket = classifyBucket(c);
  const idOk = c.crmVerified && c.sysVerified;
  let msgHtml = esc(c.msg);
  if (c.legalTrigger) {
    msgHtml = msgHtml.replace(esc(c.legalTrigger.quote), `<mark class="hl">${esc(c.legalTrigger.quote)}</mark>`);
  }
  msgHtml = msgHtml.replace(/\$[0-9,]+(?:\.[0-9]{1,2})?/g, m => `<mark class="hl-amt">${m}</mark>`);
  const qLabel = qTarget === 'L1' ? 'Specialist (L1)' : qTarget === 'L2' ? 'Manager (L2)' : qTarget;
  const confPct = Math.round(confScore * 100);
  const dash = 138.2;
  const dashOffset = (dash * (1 - confScore)).toFixed(1);
  const barPct = Math.min(100, Math.max(8, Math.round((c.amount / Math.max(state.l2Threshold * 2, c.amount)) * 100)));
  const overLimit = c.amount >= state.l2Threshold;

  const sent = getSentiment(c);
  const rep = getReputationalRisk(c);
  const legRev = getAiLegalReview(c);

  const renderStepPanel = () => {
    if (sel === 0) {
      return (
        <>
          <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Intake Summary:</b> {cur.conclusion}</div></div>
          <div className="ent-grid">
            <div className="ent-tile"><span>CRM Ticket</span><b className="mono">{crmTicket}</b></div>
            <div className="ent-tile"><span>Channel &amp; Locale</span><b>{c.channel} · {c.lang}</b></div>
            <div className="ent-tile"><span>CRM Priority Tag</span><b>{c.crmCriticality} (Authoritative)</b></div>
            <div className="ent-tile"><span>Duplicate Check</span><b style={{ color: 'var(--ok)' }}>0 Duplicates Merged</b></div>
          </div>
          <div style={{ marginTop: 10, padding: '9px 11px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 12, color: 'var(--ink-2)' }}>
            <b>Filtered Upstream:</b> Non-disputes (password resets, compliments, inquiries) are excluded by CRM before reaching this console.
          </div>
        </>
      );
    }
    if (sel === 1) {
      return (
        <>
          <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Extraction Summary:</b> {cur.conclusion}</div></div>
          <div className="ent-grid">
            <div className="ent-tile"><span>Dispute Type</span><b>{c.reason}</b></div>
            <div className="ent-tile"><span>Extracted Amount</span><b className="mono" style={{ color: 'var(--navy)' }}>{money(c.amount)}</b></div>
            <div className="ent-tile"><span>Product Tier</span><b>{c.cardType || 'Standard Checking'}</b></div>
            <div className="ent-tile"><span>Dispute Splits</span><b>{c.children.length ? `${c.children.length} Child Cases` : 'Single Dispute'}</b></div>
          </div>
          <div className="sig-matrix" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 10 }}>
            <div className={`sig-tile ${c.crmVerified ? 'ok' : 'bad'}`}><div>{c.crmVerified ? '✓' : '✗'}</div><span>Layer 1 · CRM Contact</span><b>{c.crmVerified ? 'Verified' : 'Unverified'}</b></div>
            <div className={`sig-tile ${c.sysVerified ? 'ok' : 'bad'}`}><div>{c.sysVerified ? '✓' : '✗'}</div><span>Layer 2 · Account Holder</span><b>{c.sysVerified ? 'Matched' : 'Mismatch'}</b></div>
          </div>
        </>
      );
    }
    if (sel === 2) {
      return (
        <>
          <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Nora's Risk Summary:</b> {cur.conclusion}</div></div>
          <SentimentHeatmap c={c} />
          <div className="sig-matrix sig-matrix-5" style={{ marginTop: 8 }}>
            <div className={`sig-tile ${c.legalRisk === 'High' ? 'bad' : 'ok'}`}><div>{c.legalRisk === 'High' ? '!' : 'OK'}</div><span>Legal Review</span><b>{legRev}</b></div>
            <div className={`sig-tile ${rep.level === 'High' ? 'bad' : rep.level === 'Medium' ? 'warn' : 'ok'}`}><div>{rep.level === 'High' ? 'HIGH' : rep.level === 'Medium' ? 'MED' : 'OK'}</div><span>Reputational Risk</span><b>{rep.level}</b></div>
            <div className={`sig-tile ${c.evidenceComplete ? 'ok' : 'warn'}`}><div>{c.evidenceComplete ? 'OK' : '!'}</div><span>Proof</span><b>{c.evidenceComplete ? 'Complete' : 'Missing'}</b></div>
            <div className={`sig-tile ${c.recordConflict ? 'bad' : 'ok'}`}><div>{c.recordConflict ? '!' : 'OK'}</div><span>Bank Record</span><b>{c.recordConflict ? 'Conflict' : 'Matches'}</b></div>
            <div className="sig-tile ok"><div>OK</div><span>Card Policy</span><b>{c.cardAction === 'provide_block_links' ? 'Self-Block' : 'Standard'}</b></div>
          </div>
          {rep.level !== 'Low' && (
            <div className={`alert ${rep.level === 'High' ? 'bad' : 'warn'}`} style={{ marginTop: 10 }}>
              <div><b>Reputational Risk Flag:</b> {rep.note}</div>
            </div>
          )}
          <div style={{ marginTop: 10, padding: '9px 11px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 12, color: 'var(--ink-2)' }}>
            <b>CRM Reconciliation Signal:</b> {c.recordConflict ? 'CRM flagged a discrepancy requiring review.' : 'No discrepancy flagged by CRM.'}
          </div>
        </>
      );
    }
    if (sel === 3) {
      return (
        <>
          <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Routing Decision:</b> {r.label} → <b>{qLabel}</b></div></div>
          <ul className="trace-list" style={{ marginTop: 8 }}>
            {buildRuleTrace(c, state.l2Threshold, null, state).map(tr => (
              <li className={`trace-row ${tr.st}`} key={tr.id}>
                <span><b>{tr.cond}</b> <span style={{ color: 'var(--muted)' }}>({tr.val})</span></span>
                <span className={`badge ${tr.st === 'match' ? 'b-amber' : tr.st === 'pass' ? 'b-ok' : 'b-slate'}`}>
                  {tr.st === 'match' ? `▶ Matched → ${tr.out}` : tr.st === 'pass' ? '✓ False' : 'Skipped'}
                </span>
              </li>
            ))}
          </ul>
        </>
      );
    }
    if (sel === 4) {
      return (
        <>
          <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Drafting Summary:</b> {cur.conclusion}</div></div>
          <div className="sig-matrix" style={{ marginTop: 8 }}>
            <div className="sig-tile ok"><div>✓</div><span>Amount</span><b>{money(c.amount)}</b></div>
            <div className="sig-tile ok"><div>✓</div><span>Language</span><b>{c.lang}</b></div>
            <div className="sig-tile ok"><div>✓</div><span>Safety</span><b>No Fault</b></div>
            <div className="sig-tile ok"><div>✓</div><span>Send Gate</span><b>Human Only</b></div>
          </div>
          <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 12, color: 'var(--ink-2)', whiteSpace: 'pre-wrap', maxHeight: 130, overflow: 'auto' }}>
            {c.draft}
          </div>
        </>
      );
    }
    return (
      <>
        <div className="alert blue" style={{ margin: '8px 0 10px' }}><div><b>Human Gate:</b> {cur.conclusion}</div></div>
        <div className="ent-grid">
          <div className="ent-tile"><span>Current Step</span><b style={{ color: 'var(--navy)' }}>{qLabel}</b></div>
          <div className="ent-tile"><span>Claimed By</span><b>{c.claimedBy || 'Unclaimed'}</b></div>
          <div className="ent-tile"><span>Case Version</span><b className="mono">v{c.version}</b></div>
          <div className="ent-tile"><span>CRM Delivery</span><b>{c.status === 'delivered' ? 'Delivered' : c.status === 'crm_handback' ? 'Queued' : 'Awaiting Approval'}</b></div>
        </div>
        <div style={{ marginTop: 10, padding: '9px 11px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 12, color: 'var(--ink-2)' }}>
          <b>CRM Handback Rule:</b> Nothing is sent directly from this app — approved replies are queued for CRM after recipient verification.
        </div>
      </>
    );
  };

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-h" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn sm" onClick={() => go('workspace', c.id)}>← Back to Case</button>
          <h3>Nora Visual Summary</h3>
          <span className={`badge ${bucket === 'red' ? 'b-bad' : bucket === 'amber' ? 'b-amber' : 'b-ok'}`}>{bucket.toUpperCase()} BUCKET</span>
          <SentimentBadge c={c} />
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <select className="btn sm" value={c.id} onChange={e => patchState({ agentCaseId: e.target.value, agentSelected: 0 })}>
            {state.cases.map(x => (
              <option key={x.id} value={x.id}>{x.id} · {x.rawId} ({money(x.amount)})</option>
            ))}
          </select>
          <button type="button" className="btn sm fb-flag" onClick={() => flagTechException(c.id)}>Report AI Error</button>
        </div>
      </div>

      <div className="card-b">
        <nav className="wf-crumbs" aria-label="Nora Processing Steps">
          {nodes.map((n, i) => {
            const isDone = isPlaying ? i < st : i < verifiedUpTo;
            const isRun = isPlaying && i === st && st < 5;
            const isWait = !isPlaying && !isDone && c.status === 'open';
            const cls = (isRun ? 'running ' : isDone ? 'done ' : isWait ? 'awaiting ' : '') + (sel === i ? 'selected' : '');
            const mark = isDone ? '✓' : isWait ? '●' : `${i + 1}.`;
            return (
              <React.Fragment key={n.title}>
                {i > 0 && <span className="wf-sep" aria-hidden="true">›</span>}
                <button type="button" className={`wf-crumb ${cls}`} onClick={() => patchState({ agentSelected: i })}>
                  <span className="wf-c-mark">{mark}</span>
                  <span>{i + 1}. {n.title}</span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="infog-top">
          <div className="infog-card">
            <div className="donut-wrap">
              <svg width="54" height="54" viewBox="0 0 54 54">
                <circle cx="27" cy="27" r="22" fill="none" stroke="var(--surface-2)" strokeWidth="5" />
                <circle
                  cx="27"
                  cy="27"
                  r="22"
                  fill="none"
                  stroke={confPct >= 85 ? 'var(--ok)' : 'var(--warn)'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={dash}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 27 27)"
                />
                <text x="27" y="31" textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono,monospace" fill="var(--ink)">{confPct}%</text>
              </svg>
              <div>
                <div style={{ fontSize: 10.5, textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>Nora Confidence</div>
                <b style={{ fontSize: 13.5, color: 'var(--ink)' }}>{confPct >= 85 ? 'High Certainty' : 'Needs Choice'}</b>
              </div>
            </div>
          </div>

          <div className="infog-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>
                Amount vs. Manager Limit ({money(state.l2Threshold)})
              </span>
              <b className="mono" style={{ fontSize: 14, color: overLimit ? 'var(--bad)' : 'var(--ok)' }}>{money(c.amount)}</b>
            </div>
            <div className="thresh-bar"><i style={{ width: `${barPct}%`, background: overLimit ? 'var(--bad)' : 'var(--ok)' }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
              <span>$0</span>
              <span>{overLimit ? 'Above limit → Manager approval' : 'Within Specialist limit'}</span>
            </div>
          </div>

          <div className="infog-card" style={{ padding: 10 }}>
            <div className="sig-matrix sig-matrix-5">
              <div className={`sig-tile ${idOk ? 'ok' : 'bad'}`}><div>{idOk ? 'OK' : 'ERR'}</div><span>Identity</span><b>{idOk ? '2/2' : 'Mismatch'}</b></div>
              <div className={`sig-tile ${c.recordConflict ? 'bad' : 'ok'}`}><div>{c.recordConflict ? '!' : 'OK'}</div><span>Bank</span><b>{c.recordConflict ? 'Conflict' : 'Match'}</b></div>
              <div className={`sig-tile ${c.evidenceComplete ? 'ok' : 'warn'}`}><div>{c.evidenceComplete ? 'OK' : '!'}</div><span>Proof</span><b>{c.evidenceComplete ? 'Ready' : 'Missing'}</b></div>
              <div className={`sig-tile ${c.legalRisk === 'High' ? 'bad' : 'ok'}`}><div>{c.legalRisk === 'High' ? '!' : 'OK'}</div><span>Legal</span><b>{c.legalRisk}</b></div>
              <div className={`sig-tile ${sent.cls}`}><div>{sent.heat}/3</div><span>Sentiment</span><b>{sent.label}</b></div>
            </div>
          </div>
        </div>

        <div className="wf-detail-grid">
          <div className="wf-panel">
            <div className="wf-panel-head"><b>Unstructured CRM Input</b><span className="badge b-slate">{c.channel} · {c.lang}</span></div>
            <div className="msg-box" style={{ marginTop: 8 }}>
              <div className="msg-h"><b>{c.rawId}</b><span>Priority: {c.crmCriticality}</span></div>
              <div className="msg-b" dangerouslySetInnerHTML={{ __html: msgHtml }} />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              <span className="badge b-slate mono">{crmTicket}</span>
              <span className="badge b-slate">{c.attachment ? `📎 ${c.attachment.name}` : 'Text-only'}</span>
              <span className="badge b-ok">✓ {cur.checks}</span>
              <span className="badge b-blue">{c.children.length ? `${c.children.length} splits` : 'Single dispute'}</span>
            </div>
          </div>

          <div className="wf-panel">
            <div className="wf-panel-head"><b>Step {sel + 1} of 6 · {cur.title}</b><span className="badge b-ok">{cur.checks}</span></div>
            {renderStepPanel()}
          </div>
        </div>
      </div>
    </div>
  );
}
