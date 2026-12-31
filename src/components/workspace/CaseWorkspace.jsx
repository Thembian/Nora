import React, { useEffect, useState } from 'react';
import { L1_CHECKS, L2_ASK_OPTIONS } from '../../data/config.js';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getAiLegalReview,
  getReputationalRisk,
  roleCanAct
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { esc, money } from '../../utils/format.js';
import { SentimentBadge, SentimentHeatmap } from '../shared/SentimentUI.jsx';

export function CaseWorkspace() {
  const {
    state,
    go,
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

  useEffect(() => {
    if (c) {
      setDraft(c.draft || '');
      setL1Notes(c.l1Notes || '');
    }
  }, [c?.id, c?.draft, c?.l1Notes]);

  if (!c) {
    return (
      <div className="card">
        <div className="card-b" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <h3 style={{ margin: '0 0 8px' }}>No Disputes in Queue Yet</h3>
          <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>Import disputes from CRM Intake to start reviewing cases.</p>
          <button type="button" className="btn pri" onClick={() => go('simulator')}>Go to CRM Intake →</button>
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
  const legRev = getAiLegalReview(c);
  const l1DraftChecks = c._l1Checks || (c.l1Review ? c.l1Review.checks : []) || [];
  const l1DraftAsk = c._l1Ask || (c.l1Review ? c.l1Review.ask : 'approve_draft');

  let msgHtml = esc(c.msg);
  if (c.legalTrigger) {
    msgHtml = msgHtml.replace(esc(c.legalTrigger.quote), `<mark class="hl">${esc(c.legalTrigger.quote)}</mark>`);
  }
  msgHtml = msgHtml.replace(/\$[0-9,]+(?:\.[0-9]{1,2})?/g, m => `<mark class="hl-amt">${m}</mark>`);

  const whyPlain = bucket === 'red'
    ? (c.legalRisk === 'High' ? 'Urgent: Customer mentioned legal/regulator action. Check the facts and send to your Manager.'
      : c.recordConflict ? 'Urgent: Customer claim disagrees with bank records. Check the facts and send to your Manager.'
        : `Urgent: High-priority dispute for ${money(c.amount)}. Check the facts, edit the reply if needed, and send to your Manager.`)
    : bucket === 'amber'
      ? (!c.evidenceComplete ? `Needs Info: Missing ${c.missingEvidence.join(', ')}. Ask the customer for proof.`
        : 'Needs Review: Check the facts and confirm the reply.')
      : 'Easy Case: Everything matches. Confirm the reply and queue to send.';

  const ambigPending = !!(c.ambiguity && !c.ambiguity.chosenOption);
  const canApproveHandback = perm.ok && !ambigPending && !isL1Red;
  const approveLbl = idOk ? 'Approve & Queue to Send →' : 'Send Identity Check Reply →';

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn sm" onClick={() => go('queue')}>← Back to Queue</button>
          <h2 style={{ margin: 0, fontSize: 18 }}>{c.rawId} · <span className="mono">{money(c.amount)}</span></h2>
          {bucket === 'red' && <span className="badge b-bad">URGENT · RED</span>}
          {bucket === 'amber' && <span className="badge b-amber">REVIEW · AMBER</span>}
          {bucket === 'green' && <span className="badge b-ok">EASY · GREEN</span>}
          <span className="badge b-slate mono">{c.id}</span>
          {c.version > 1 && <span className="badge b-warn">Reopened (v{c.version})</span>}
        </div>
        <button type="button" className="btn sm" onClick={() => openAgentInspect(c.id, 1)}>How Nora read this</button>
      </div>

      <div className={`alert ${bucket === 'red' ? 'bad' : bucket === 'amber' ? 'warn' : 'blue'}`} style={{ marginBottom: 14 }}>
        <div><b>What to do:</b> {whyPlain}</div>
      </div>

      {c.version > 1 && (
        <div className="alert warn"><div><b>Reopened Case:</b> {c.v2Summary}</div></div>
      )}

      <div className="ws-simple">
        <div className="card">
          <div className="card-h">
            <h3>1. Check the Facts</h3>
            <span className="badge b-slate">{c.reason} · {c.channel} ({c.lang})</span>
          </div>
          <div className="card-b">
            <div className="msg-box">
              <div className="msg-h"><b>Customer's Message</b><span>Priority: {c.crmCriticality}</span></div>
              <div className="msg-b" dangerouslySetInnerHTML={{ __html: msgHtml }} />
            </div>

            <div className="check-grid">
              <div className={`chk-pill ${idOk ? 'ok' : 'bad'}`}>{idOk ? 'Identity Verified (2/2)' : 'Identity Mismatch'}</div>
              <div className={`chk-pill ${c.recordConflict ? 'bad' : 'ok'}`}>{c.recordConflict ? 'CRM Discrepancy' : 'No CRM Discrepancy'}</div>
              <div className={`chk-pill ${c.evidenceComplete ? 'ok' : 'warn'}`}>{c.evidenceComplete ? 'Proof Complete' : `Missing: ${c.missingEvidence[0] || 'Proof'}`}</div>
              <div className={`chk-pill ${c.legalRisk === 'High' ? 'bad' : 'ok'}`}>{c.legalRisk === 'High' ? legRev : `Legal: ${legRev}`}</div>
              <div className={`chk-pill ${rep.level === 'High' ? 'bad' : rep.level === 'Medium' ? 'warn' : 'ok'}`}>Reputational Risk: {rep.level}</div>
              <div className="chk-pill"><span style={{ color: 'var(--muted)', fontWeight: 500 }}>Sentiment:</span> <SentimentBadge c={c} /></div>
            </div>

            {rep.level !== 'Low' && (
              <div className={`alert ${rep.level === 'High' ? 'bad' : 'warn'}`} style={{ marginBottom: 10 }}>
                <div><b>Reputational Risk:</b> {rep.note}</div>
              </div>
            )}

            <SentimentHeatmap c={c} />

            <div style={{
              padding: '10px 12px',
              borderRadius: 8,
              border: `1px solid ${c.recordConflict ? 'var(--bad-bd)' : 'var(--border)'}`,
              background: c.recordConflict ? 'var(--bad-bg)' : 'var(--bg)',
              fontSize: 12.5
            }}>
              <b style={{ display: 'block', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--muted)', marginBottom: 3 }}>
                CRM Reconciliation Signal
              </b>
              {c.recordConflict ? 'CRM flagged a discrepancy requiring review.' : 'No discrepancy flagged by CRM.'}
            </div>

            {c.children.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 12 }}>
                <b>Split Disputes:</b>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  {c.children.map(ch => <span key={ch} className="badge b-blue">{ch}</span>)}
                </div>
              </div>
            )}

            {c.attachment && (
              <div className="ocr-box" style={{ marginTop: 12 }}>
                <div className="ocr-h"><span>📎 {c.attachment.name}</span><span className="badge b-amber">Statement Photo</span></div>
                <div className="ocr-result"><strong>Disputed amount extracted</strong> <span className="mono">{money(c.amount)}</span></div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <h3>2. Your Reply &amp; Next Step</h3>
            <span className={`badge ${isL1Red ? 'b-bad' : 'b-blue'}`}>
              {qTarget === 'L1' ? 'Specialist Step' : qTarget === 'L2' ? 'Manager Step' : qTarget}
            </span>
          </div>
          <div className="card-b">
            {!perm.ok && <div className="alert warn"><div><b>Read-Only:</b> {perm.reason}</div></div>}
            {!idOk && <div className="alert warn"><div><b>Security Hold:</b> Sender identity did not match — reply only asks them to verify.</div></div>}
            {(c.status === 'delivered' || c.status === 'closed') && (
              <div className="alert blue"><div><b>Sent to Customer:</b> Delivered via CRM{c.rating ? <> · Rating: <b>{c.rating}★</b></> : ''}.</div></div>
            )}
            {c.status === 'awaiting_customer' && (
              <button type="button" className="btn sm ok" style={{ width: '100%', marginBottom: 10 }} onClick={() => recordCustomerEvidence(c.id)}>
                Mark Customer Proof Received
              </button>
            )}

            {c.ambiguity && (
              <div className="ambig-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <b style={{ fontSize: 12.5, color: '#8a5100' }}>Pick One Policy Option First</b>
                  {c.ambiguity.chosenOption
                    ? <span className="badge b-ok">Selected: {c.ambiguity.chosenOption}</span>
                    : <span className="badge b-escalation">Required</span>}
                </div>
                <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--ink-2)' }}>{c.ambiguity.prompt}</p>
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
                <div className={`contrast-card ${divStatus ? 'diverged' : 'agreed'}`}>
                  <div className="contrast-head">
                    <b>Nora (AI) vs. L1 Analyst ({rev.actor})</b>
                    <span className={`badge ${divStatus ? 'b-amber' : 'b-ok'}`}>
                      {divStatus ? 'Divergence / Needs L2 Direction' : '✓ Agreed with Nora'}
                    </span>
                  </div>
                  <div className="contrast-grid">
                    <div className="contrast-col ai">
                      <div className="contrast-lbl">Nora's Assessment</div>
                      <ul>
                        <li><b>Bucket:</b> {bucket.toUpperCase()} · <b>Legal:</b> {legRev}</li>
                        <li><b>Sentiment:</b> <SentimentBadge c={c} /></li>
                        <li><b>Reputational Risk:</b> {rep.level}</li>
                        <li><b>Suggested Action:</b> {evalRule(c, state.l2Threshold, null, state).label}</li>
                      </ul>
                    </div>
                    <div className={`contrast-col l1 ${divStatus ? 'div' : 'agr'}`}>
                      <div className="contrast-lbl">L1 Review &amp; Ask ({rev.at})</div>
                      <ul>
                        <li><b>L1 Ask to L2:</b> <span className={`badge ${rev.ask === 'approve_draft' ? 'b-ok' : 'b-amber'}`}>{askObj.label}</span></li>
                        <li><b>Draft Status:</b> <span className={`badge ${draftChanged ? 'b-amber' : 'b-ok'}`}>{draftChanged ? 'Modified by L1' : "Kept Nora's Draft"}</span></li>
                        <li><b>Checks Verified:</b> {(rev.checks || []).length}/{L1_CHECKS.length} completed</li>
                        <li><b>L1 Analysis:</b> {rev.notes || 'No additional notes.'}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })()}

            <label htmlFor="draftEditor" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 5 }}>
              Reply to Customer (edit if needed)
            </label>
            <textarea
              className="draft-area"
              id="draftEditor"
              style={{ minHeight: 155 }}
              readOnly={!(perm.ok && !ambigPending)}
              value={draft}
              onChange={e => setDraft(e.target.value)}
            />

            {isL1Red ? (
              <div className="l1-verify-box">
                <div className="l1-verify-title">L1 Human Verification (Beyond Nora)</div>
                <div className="l1-chk-list">
                  {L1_CHECKS.map(ch => (
                    <label className="l1-chk-item" key={ch.id}>
                      <input
                        type="checkbox"
                        className="l1-chk"
                        value={ch.id}
                        checked={l1DraftChecks.includes(ch.id)}
                        onChange={e => toggleL1Check(c.id, ch.id, e.target.checked)}
                      />
                      <span>{ch.label}</span>
                    </label>
                  ))}
                </div>
                <label htmlFor="l1AskSelect" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', margin: '10px 0 4px' }}>
                  What do you need from L2 Manager?
                </label>
                <select
                  id="l1AskSelect"
                  className="l1-ask-select"
                  value={l1DraftAsk}
                  onChange={e => updateCase(c.id, { _l1Ask: e.target.value })}
                >
                  {L2_ASK_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
                <label htmlFor="l1NotesEditor" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', margin: '10px 0 4px' }}>
                  L1 Analysis &amp; Recommendation for L2
                </label>
                <textarea
                  id="l1NotesEditor"
                  className="draft-area"
                  style={{ minHeight: 68 }}
                  readOnly={!perm.ok}
                  placeholder="Summarize what you verified beyond Nora and your recommendation for L2..."
                  value={l1Notes}
                  onChange={e => setL1Notes(e.target.value)}
                />
              </div>
            ) : c.l1Notes ? (
              <div style={{ marginTop: 10 }}>
                <label htmlFor="l1NotesEditor" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 4 }}>
                  L1 Analyst Notes
                </label>
                <textarea id="l1NotesEditor" className="draft-area" style={{ minHeight: 60 }} readOnly value={l1Notes} />
              </div>
            ) : null}

            <div style={{ marginTop: 14 }}>
              {state.role === 'TECH' && c.status === 'tech_exception' ? (
                <>
                  <button type="button" className="btn pri" style={{ width: '100%', padding: '11px 14px' }} onClick={() => resolveTechException(c.id)}>
                    Resolve Nora Issue &amp; Re-Queue →
                  </button>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>
                    Logs model calibration fix and returns case to operations queue.
                  </div>
                </>
              ) : isL1Red ? (
                <>
                  <button
                    type="button"
                    className="btn pri"
                    style={{ width: '100%', padding: '11px 14px' }}
                    disabled={!perm.ok}
                    onClick={() => escalateHuman(c.id, 'L2', draft, l1Notes, l1DraftChecks, l1DraftAsk)}
                  >
                    Send to Manager →
                  </button>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>
                    Customer is NOT emailed yet — your Manager reviews this next.
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn pri"
                    style={{ width: '100%', padding: '11px 14px' }}
                    disabled={!canApproveHandback}
                    onClick={() => approveToHandback(c.id, draft, l1Notes)}
                  >
                    {approveLbl}
                  </button>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>
                    Queues this reply for CRM delivery.
                  </div>
                </>
              )}
            </div>

            <details className="more-acts">
              <summary>Other Options ▾</summary>
              <div className="more-acts-row">
                {qTarget === 'L1' ? (
                  <>
                    <button type="button" className="btn sm" disabled={!perm.ok} onClick={() => markAwaiting(c.id)}>
                      Ask Customer for Proof ({state.timeoutDays}d)
                    </button>
                    <button type="button" className="btn sm" disabled={!perm.ok} onClick={() => parkCase(c.id, l1Notes)}>
                      Hold for Later
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn sm" disabled={!perm.ok} onClick={() => returnToL1(c.id)}>
                      Send Back to Specialist
                    </button>
                    <button type="button" className="btn sm bad" disabled={!perm.ok} onClick={() => escalateHuman(c.id, 'Senior', draft, l1Notes, l1DraftChecks, l1DraftAsk)}>
                      Send to Senior Manager
                    </button>
                  </>
                )}
                <button type="button" className="btn sm fb-flag" onClick={() => flagTechException(c.id)}>
                  Report AI Error
                </button>
              </div>
            </details>
          </div>
        </div>
      </div>
    </>
  );
}
