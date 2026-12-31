import React from 'react';
import {
  buildRuleTrace,
  evalRule,
  getActiveRuleset,
  getRulesetById
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

export function RulesPolicy() {
  const {
    state,
    patchState,
    go,
    selectRuleset,
    updateDraftParam,
    openRuleEditorModal,
    submitRulesetForApproval,
    approveRuleset
  } = useNora();

  const rulesets = Array.isArray(state.rulesets) ? state.rulesets : [];
  const activeRs = getActiveRuleset(state);
  const rs = getRulesetById(state, state.selectedRulesetId) || activeRs;
  const openCases = state.cases.filter(c => c.status === 'open');
  const activeL2 = activeRs ? openCases.filter(c => evalRule(c, undefined, activeRs, state).queue === 'L2').length : 0;
  const curL2 = rs ? openCases.filter(c => evalRule(c, undefined, rs, state).queue === 'L2').length : 0;
  const diff = curL2 - activeL2;
  const canEditRules = state.role === 'RULES';
  const canApprove = state.role === 'L2';
  const isImmutable = rs.status === 'approved_active' || rs.status === 'superseded' || rs.status === 'pending_approval';
  const mode = state.ruleViewMode || 'truth_table';
  const allFeedback = state.cases.flatMap(c => (c.feedback || []).map(f => ({ ...f, caseId: c.id, rawId: c.rawId })));

  const renderStatusBadge = st => {
    if (st === 'approved_active') return <span className="badge b-ok">Approved · Active</span>;
    if (st === 'pending_approval') return <span className="badge b-escalation">Pending L2 Approval</span>;
    if (st === 'draft') return <span className="badge b-amber">Draft (Editable)</span>;
    return <span className="badge b-slate">Superseded (Locked)</span>;
  };

  const traceCaseId = state.ruleTraceCaseId || state.cases.find(x => x.id === 'DSP-2026-8404')?.id || state.cases[0]?.id;
  const traceCase = state.cases.find(x => x.id === traceCaseId) || state.cases[0];
  const traceRows = traceCase ? buildRuleTrace(traceCase, undefined, rs, state) : [];
  const traceById = Object.fromEntries(traceRows.map(t => [t.id, t]));

  const svgLeftCurve = active => (
    <svg className="stree-svg" viewBox="0 0 80 44" preserveAspectRatio="none">
      <path d="M80 22 C45 22, 35 22, 0 22" fill="none" stroke={active ? '#072462' : '#CBD5E1'} strokeWidth={active ? 2.5 : 1.6} />
      <polygon points="0,22 7,18 7,26" fill={active ? '#072462' : '#CBD5E1'} />
    </svg>
  );

  const svgRightCurve = active => (
    <svg className="stree-svg" viewBox="0 0 80 44" preserveAspectRatio="none">
      <path d="M0 22 C35 22, 45 22, 80 22" fill="none" stroke={active ? '#f6a64c' : '#CBD5E1'} strokeWidth={active ? 2.5 : 1.6} />
      <polygon points="80,22 73,18 73,26" fill={active ? '#f6a64c' : '#CBD5E1'} />
    </svg>
  );

  return (
    <>
      {!canEditRules && rs.status !== 'pending_approval' && (
        <div className="alert warn">
          <div><b>Read-Only Policy View:</b> Only <b>David Chen (Rules Admin)</b> can fork or edit rulesets. Approved rulesets are immutable and can never be deleted.</div>
        </div>
      )}

      {rs.status === 'pending_approval' && (
        <div className="alert escalation" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div><b>Awaiting Checker / Approver Sign-Off:</b> <b>{rs.id}</b> ({rs.changeSummary}) was submitted by <b>{rs.maker}</b>.</div>
          {canApprove
            ? <button type="button" className="btn pri sm" onClick={() => approveRuleset(rs.id)}>Approve &amp; Activate {rs.id} →</button>
            : <span className="badge b-escalation">Switch to Priya Nair (L2) to Approve</span>}
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-h" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3>Ruleset Registry &amp; Version Lineage</h3>
            <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>Approved rulesets are immutable (never deleted). Editing any rule forks a new Ruleset ID.</span>
          </div>
          {canEditRules && (
            <button type="button" className="btn sm pri" onClick={() => openRuleEditorModal(rs.id, '')}>
              + Fork New Draft Ruleset
            </button>
          )}
        </div>
        <div className="card-b" style={{ padding: '12px 16px' }}>
          <div className="rs-list">
            {rulesets.map(item => (
              <button key={item.id} type="button" className={`rs-item ${item.id === rs.id ? 'on' : ''}`} onClick={() => selectRuleset(item.id)}>
                <div className="rs-item-top">
                  <b className="mono">{item.id}</b>
                  {renderStatusBadge(item.status)}
                </div>
                <div className="rs-item-name">{item.name} ({item.version})</div>
                <div className="rs-item-sub">{item.rules.length} rules · {item.parentId ? `Parent: ${item.parentId}` : 'Root'} · {item.goLiveAt}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-h" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h3>Ruleset Metadata · <span className="mono">{rs.id}</span></h3>
            {renderStatusBadge(rs.status)}
            {isImmutable && <span className="badge b-slate">Immutable · Cannot Delete</span>}
          </div>
          {rs.status === 'draft' && canEditRules && (
            <button type="button" className="btn pri sm" onClick={() => submitRulesetForApproval(rs.id)}>
              Submit {rs.id} for L2 Approval →
            </button>
          )}
        </div>
        <div className="card-b">
          <div className="rs-meta-grid">
            <div className="rs-meta-cell"><span>Go-Live Date &amp; Time</span><b>{rs.goLiveAt}</b></div>
            <div className="rs-meta-cell"><span>Scope of Applicability</span><b>{rs.scope}</b></div>
            <div className="rs-meta-cell"><span>Expiry Date</span><b className="mono">{rs.expiryDate}</b></div>
            <div className="rs-meta-cell"><span>Review Date</span><b className="mono">{rs.reviewDate}</b></div>
            <div className="rs-meta-cell"><span>Owner(s)</span><b>{rs.owners}</b></div>
            <div className="rs-meta-cell"><span>Maker / Checker / Approver</span><b>{rs.maker} / {rs.checker} / {rs.approver}</b></div>
            <div className="rs-meta-cell"><span>ACLs</span><b>{rs.acls}</b></div>
            <div className="rs-meta-cell"><span>Regulatory Mandate &amp; Lineage</span><b>{rs.regulatoryMandate} · {rs.parentId ? `Forked from ${rs.parentId}` : 'Initial'}</b></div>
          </div>
          <div style={{ marginTop: 10, padding: '8px 10px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 3, fontSize: 12, color: 'var(--ink-2)' }}>
            <b>Change Summary:</b> {rs.changeSummary}
          </div>
        </div>
      </div>

      <div className="sim-box" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
        <div className="card">
          <div className="card-h"><h3>L2 Financial Threshold</h3><span className="badge b-navy mono">{money(rs.l2Threshold)}</span></div>
          <div className="card-b">
            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--muted)' }}>
              Adjust L2 escalation threshold ({rs.status === 'draft' ? 'editing Draft' : 'auto-forks new Ruleset'}).
            </p>
            <input
              type="range"
              min={100}
              max={600}
              step={50}
              value={rs.l2Threshold}
              disabled={!canEditRules}
              onChange={e => updateDraftParam(rs.id, 'l2Threshold', Number(e.target.value))}
              style={{ width: '100%' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <button type="button" className="btn sm" disabled={!canEditRules} onClick={() => updateDraftParam(rs.id, 'l2Threshold', 200)}>$200 Standard</button>
              <button type="button" className="btn sm amb" disabled={!canEditRules} onClick={() => updateDraftParam(rs.id, 'l2Threshold', 500)}>$500 High-Value</button>
            </div>
            <div className="alert blue" style={{ marginTop: 10, marginBottom: 0 }}>
              <div><b>Live Impact:</b> <b>{curL2}</b> open cases route to L2 ({diff === 0 ? 'matches active' : diff < 0 ? `${Math.abs(diff)} shifted to L1` : `+${diff} shifted to L2`}).</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Platinum Credit Cap (R5)</h3><span className="badge b-escalation mono">{money(rs.platinumCap)}</span></div>
          <div className="card-b">
            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--muted)' }}>
              Product-specific auto-cap for <b>Platinum Credit</b> before L2 escalation.
            </p>
            <input
              type="range"
              min={150}
              max={600}
              step={50}
              value={rs.platinumCap}
              disabled={!canEditRules}
              onChange={e => updateDraftParam(rs.id, 'platinumCap', Number(e.target.value))}
              style={{ width: '100%' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <button type="button" className="btn sm" disabled={!canEditRules} onClick={() => updateDraftParam(rs.id, 'platinumCap', 300)}>$300 Default</button>
              <button type="button" className="btn sm amb" disabled={!canEditRules} onClick={() => updateDraftParam(rs.id, 'platinumCap', 500)}>$500 Premier</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Missing-Evidence Timeout</h3><span className="badge b-amber">{rs.timeoutDays} Days</span></div>
          <div className="card-b">
            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--muted)' }}>
              Bank policy window for <i>Awaiting Customer</i> cases before timeout closure.
            </p>
            <div className="seg">
              {[7, 15, 30].map(d => (
                <button
                  key={d}
                  type="button"
                  className={rs.timeoutDays === d ? 'on' : ''}
                  disabled={!canEditRules}
                  onClick={() => updateDraftParam(rs.id, 'timeoutDays', d)}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-h" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3>Child Rules ({rs.rules.length}) · <span className="mono">{rs.id}</span></h3>
            <div className="seg">
              <button type="button" className={mode === 'truth_table' ? 'on' : ''} onClick={() => patchState({ ruleViewMode: 'truth_table' })}>Truth Table</button>
              <button type="button" className={mode === 'decision_tree' ? 'on' : ''} onClick={() => patchState({ ruleViewMode: 'decision_tree' })}>Decision Tree</button>
            </div>
          </div>
          {canEditRules && rs.status !== 'superseded' && rs.status !== 'pending_approval' ? (
            <button type="button" className="btn sm pri" onClick={() => openRuleEditorModal(rs.id, '')}>
              + Add New Rule{rs.status === 'draft' ? '' : ' (Forks New Ruleset)'}
            </button>
          ) : (
            <span className="badge b-ok">Safety Locks Active</span>
          )}
        </div>

        {mode === 'truth_table' ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Rule</th><th>Condition Field</th><th>Condition (Truth Table Input)</th><th>Match Value</th><th>Outcome</th><th>Guardrail Lock</th><th className="r">Action</th></tr>
              </thead>
              <tbody>
                {rs.rules.map(r => {
                  const dispVal = r.id === 'R4' ? money(rs.l2Threshold) : r.id === 'R5' ? `>= ${money(rs.platinumCap)}` : String(r.value);
                  const dispCond = r.id === 'R4' ? `Amount >= ${money(rs.l2Threshold)}`
                    : r.id === 'R5' ? `Platinum Credit & Amount >= ${money(rs.platinumCap)}`
                      : r.id === 'R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)`
                        : r.cond;
                  return (
                    <tr key={r.id}>
                      <td className="mono"><b>{r.id}</b></td>
                      <td className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{r.field}</td>
                      <td><b>{dispCond}</b></td>
                      <td className="mono">{dispVal}</td>
                      <td><span className={`badge ${r.out === 'L2' ? 'b-escalation' : 'b-blue'}`}>{r.out === 'L2' ? 'L2 Manager' : 'L1 Analyst'}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--muted)' }}>{r.lock}</td>
                      <td className="r">
                        {canEditRules && rs.status !== 'superseded' && rs.status !== 'pending_approval' ? (
                          <button type="button" className="btn sm" onClick={() => openRuleEditorModal(rs.id, r.id)}>
                            {rs.status === 'draft' ? 'Edit' : 'Clone & Edit'}
                          </button>
                        ) : (
                          <span className="badge b-slate">Immutable</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="stree-wrap">
            <div className="stree-bar">
              <div className="stree-legend">
                <span className="badge b-blue">← Left: L1 Analyst</span>
                <span className="badge b-navy">Center: Rule Spine</span>
                <span className="badge b-escalation">Right: L2 Manager →</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label htmlFor="treeTraceSel" style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--muted)' }}>Trace Case on Tree:</label>
                <select
                  id="treeTraceSel"
                  value={traceCaseId}
                  onChange={e => patchState({ ruleTraceCaseId: e.target.value })}
                  style={{ padding: '5px 9px', border: '1px solid var(--border-strong)', borderRadius: 4, fontSize: 12, background: '#fff' }}
                >
                  {state.cases.map(x => (
                    <option key={x.id} value={x.id}>{x.id} · {x.rawId} ({money(x.amount)})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="stree-root-row">
              <div className="stree-root">START · Incoming Dispute ({rs.id})</div>
            </div>
            <div className="stree-stem-center" />

            {rs.rules.map((r, idx) => {
              const isLast = idx === rs.rules.length - 1;
              const tr = traceById[r.id] || { st: 'skip' };
              const isMatch = tr.st === 'match';
              const isPass = tr.st === 'pass';
              const dispCond = r.id === 'R4' ? `Amount >= ${money(rs.l2Threshold)}`
                : r.id === 'R5' ? `Platinum Credit & Amount >= ${money(rs.platinumCap)}`
                  : r.id === 'R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)`
                    : r.cond;

              if (isLast) {
                return (
                  <div className="stree-row" key={r.id}>
                    <div />
                    <div className="stree-center">
                      <div className={`stree-default ${isMatch ? 'match' : ''}`}>
                        <span className="badge b-navy mono">{r.id}</span>
                        <b>{r.name} (Default)</b>
                        <span>→</span>
                        <span className={`badge ${r.out === 'L2' ? 'b-escalation' : 'b-blue'}`}>{r.out === 'L2' ? 'L2 Manager' : 'L1 Analyst'}</span>
                      </div>
                    </div>
                    <div />
                  </div>
                );
              }

              const goLeft = r.out === 'L1';
              return (
                <div className="stree-row" key={r.id}>
                  {goLeft ? (
                    <div className="stree-side left">
                      <div className={`stree-leaf l1 ${isMatch ? 'match' : ''}`}>
                        <b>Route to L1 Analyst</b>
                        <span>{r.lock}</span>
                      </div>
                      <div className="stree-conn">{svgLeftCurve(isMatch)}<span className={`stree-yes ${isMatch ? 'on' : ''}`}>YES</span></div>
                    </div>
                  ) : <div />}

                  <div className="stree-center">
                    <div className={`stree-q ${isMatch ? 'match' : isPass ? 'pass' : ''}`}>
                      <div className="stree-q-top">
                        <span className="badge b-navy mono">{r.id}</span>
                        <b>{r.name}?</b>
                        {isMatch ? <span className="badge b-ok">MATCHED</span> : isPass ? <span className="badge b-slate">NO</span> : null}
                      </div>
                      <div className="stree-q-cond">{dispCond}</div>
                    </div>
                    <div className={`stree-no ${isPass ? 'active' : ''}`}>NO ↓</div>
                  </div>

                  {!goLeft ? (
                    <div className="stree-side right">
                      <div className="stree-conn">{svgRightCurve(isMatch)}<span className={`stree-yes ${isMatch ? 'on' : ''}`}>YES</span></div>
                      <div className={`stree-leaf l2 ${isMatch ? 'match' : ''}`}>
                        <b>Escalate to L2 Manager</b>
                        <span>{r.lock}</span>
                      </div>
                    </div>
                  ) : <div />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-h">
          <h3>Operator Feedback &amp; Model Calibration Log</h3>
          <span className="badge b-slate mono">{allFeedback.length} entries</span>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>Case ID</th><th>CRM reference</th><th>Stage / Step</th><th>Verdict</th><th>Operator Note</th><th>Actor</th><th className="r">Case</th></tr>
            </thead>
            <tbody>
              {allFeedback.length ? allFeedback.slice().reverse().map((f, idx) => (
                <tr key={`${f.caseId}-${idx}`}>
                  <td className="mono"><b>{f.caseId}</b></td>
                  <td>{f.rawId}</td>
                  <td>{f.step}</td>
                  <td><span className={`badge ${f.verdict === 'up' ? 'b-ok' : 'b-warn'}`}>{f.verdict === 'up' ? 'Verified' : 'Correction'}</span></td>
                  <td>{f.reason}</td>
                  <td>{f.actor}</td>
                  <td className="r"><button type="button" className="btn sm" onClick={() => go('workspace', f.caseId)}>Open →</button></td>
                </tr>
              )) : (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>No operator feedback logged yet. Approve or flag stages in Case Workspace to populate calibration logs.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
