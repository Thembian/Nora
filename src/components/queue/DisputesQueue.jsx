import React from 'react';
import { ArrowUpRight, Download, RefreshCw } from 'lucide-react';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getAiLegalReview,
  getReputationalRisk,
  getSentiment
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

const cleanDash = str => String(str || '').replace(/â€”/g, '—');

export function DisputesQueue() {
  const { state, patchState, go, toast, runIngestSequence, importSampleDisputes } = useNora();
  const q = state.search.trim().toLowerCase();

  const isDoneStatus = c =>
    c.status === 'crm_handback' ||
    c.status === 'delivered' ||
    c.status === 'closed' ||
    c.status === 'parked' ||
    (c.status === 'tech_exception' && state.role !== 'TECH') ||
    (state.role === 'L1' && c.l1Reviewed && effectiveQueue(c, state) !== 'L1');

  const visibleCases = state.role === 'L2'
    ? state.cases.filter(c => effectiveQueue(c, state) === 'L2')
    : state.cases;
  const todoCases = visibleCases.filter(c => !isDoneStatus(c));
  const doneCases = visibleCases.filter(c => isDoneStatus(c));
  const pool = state.qConsoleTab === 'done' ? doneCases : todoCases;

  const bucketCnt = b => todoCases.filter(c => classifyBucket(c) === b).length;
  const bucketAmt = b => todoCases.filter(c => classifyBucket(c) === b).reduce((s, c) => s + c.amount, 0);
  const totalAmt = todoCases.reduce((s, c) => s + c.amount, 0);

  const prio = { red: 0, amber: 1, green: 2 };
  const list = pool.filter(c => {
    if (state.qBucket !== 'all' && classifyBucket(c) !== state.qBucket) return false;
    if (state.qFilter === 'L1' && effectiveQueue(c, state) !== 'L1') return false;
    if (state.qFilter === 'L2' && effectiveQueue(c, state) !== 'L2') return false;
    if (state.qFilter === 'l2_rules' && !(effectiveQueue(c, state) === 'L2' && !c.l1Reviewed)) return false;
    if (state.qFilter === 'l2_from_l1' && !(effectiveQueue(c, state) === 'L2' && Boolean(c.l1Reviewed))) return false;
    if (state.qFilter === 'awaiting' && c.status !== 'awaiting_customer') return false;
    if (state.qFilter === 'v2' && c.version < 2) return false;
    if (state.qChan !== 'all' && c.channel !== state.qChan) return false;
    if (state.qLang !== 'all' && c.lang !== state.qLang) return false;
    if (q && !(c.id + c.rawId + c.reason + c.title).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => {
    const pa = prio[classifyBucket(a)] ?? 9;
    const pb = prio[classifyBucket(b)] ?? 9;
    if (pa !== pb) return pa - pb;
    const na = a.justIngested || (a.segment === 'Imported' ? 1 : 0);
    const nb = b.justIngested || (b.segment === 'Imported' ? 1 : 0);
    if (na !== nb) return nb - na;
    return state.cases.indexOf(a) - state.cases.indexOf(b);
  });

  const bucketPool = state.qBucket === 'all' ? pool : pool.filter(c => classifyBucket(c) === state.qBucket);
  const cnt = fn => bucketPool.filter(fn).length;
  const bucketLbl = state.qBucket === 'all' ? 'All' : `${state.qBucket.charAt(0).toUpperCase() + state.qBucket.slice(1)}`;
  const pills = [
    ['all', bucketLbl, bucketPool.length],
    ...(state.role !== 'L2' ? [['L1', 'L1 Operator', cnt(c => effectiveQueue(c, state) === 'L1')]] : []),
    ...(state.role === 'L2'
      ? [
          ['l2_rules', 'From rules', cnt(c => effectiveQueue(c, state) === 'L2' && !c.l1Reviewed)],
          ['l2_from_l1', 'Escalated by L1', cnt(c => effectiveQueue(c, state) === 'L2' && Boolean(c.l1Reviewed))]
        ]
      : [['L2', 'L2 Manager', cnt(c => effectiveQueue(c, state) === 'L2')]]),
    ['awaiting', 'Awaiting', cnt(c => c.status === 'awaiting_customer')],
    ['v2', 'Reopened v2', cnt(c => c.version > 1)]
  ];

  const renderStatusChip = c => {
    const s = c.status;
    const dot = (color, label, textColor = '#0F172A') => (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 500, color: textColor, whiteSpace: 'nowrap' }}>
        <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
        <span>{label}</span>
      </span>
    );
    if (s === 'tech_exception') return dot('#DC2626', 'Tech exception', '#991B1B');
    if (s === 'parked') return dot('#64748B', 'Parked', '#475569');
    if (s === 'crm_handback') return dot('#D97706', 'CRM handback', '#92400E');
    if (s === 'awaiting_customer') return dot('#D97706', 'Awaiting customer', '#92400E');
    if (s === 'delivered' || s === 'closed') return dot('#059669', s.charAt(0).toUpperCase() + s.slice(1), '#047857');
    const isFresh = c.noraAnalyzed === false || (!c.noraAnalyzed && !String(c.draft || '').trim());
    if (isFresh) return dot('#94A3B8', 'Unreviewed', '#475569');
    const qTarget = effectiveQueue(c, state);
    if (qTarget === 'L2') return dot('#D97706', 'Needs L2 review', '#92400E');
    return dot('#022169', 'Ready for review', '#01143F');
  };

  const buckets = [
    { key: 'red', label: 'Urgent', tag: 'Work first', sub: 'Immediate attention', cnt: bucketCnt('red'), amt: bucketAmt('red') },
    { key: 'amber', label: 'Review', tag: 'Next', sub: 'Human intervention', cnt: bucketCnt('amber'), amt: bucketAmt('amber') },
    { key: 'green', label: 'Easy', tag: 'Review last', sub: 'Standard resolution', cnt: bucketCnt('green'), amt: bucketAmt('green') },
    { key: 'all', label: 'All open', tag: 'Full queue', sub: 'Combined workload', cnt: todoCases.length, amt: totalAmt }
  ];

  return (
    <div className="q-page">
      <div className="q-intro">
        <div>
          <small className="q-eyebrow">DISPUTE QUEUE</small>
          <h2 className="q-h1">Active queue<span className="q-dot">.</span></h2>
          <p className="q-sub">
            {todoCases.length} open disputes · {bucketCnt('red')} urgent · {doneCases.length} completed or handed off
          </p>
        </div>

        <div className="q-intro-actions">
          <div className="q-mode-seg" role="tablist" aria-label="Queue view">
            <button
              type="button"
              role="tab"
              aria-selected={state.qConsoleTab !== 'done'}
              className={state.qConsoleTab !== 'done' ? 'on' : ''}
              onClick={() => patchState({ qConsoleTab: 'todo' })}
            >
              Open <span>{todoCases.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.qConsoleTab === 'done'}
              className={state.qConsoleTab === 'done' ? 'on' : ''}
              onClick={() => patchState({ qConsoleTab: 'done' })}
            >
              Completed <span>{doneCases.length}</span>
            </button>
          </div>

          {state.role === 'L1' && (
            <button
              type="button"
              className="q-ingest-btn"
              onClick={() => importSampleDisputes('l1_all')}
            >
              <Download size={14} strokeWidth={2} aria-hidden="true" />
              <span>Import disputes</span>
            </button>
          )}

          {state.role === 'L2' && (
            <>
              <button
                type="button"
                className="q-ingest-btn"
                onClick={() => importSampleDisputes('l2_rules')}
                title="Import sample disputes assigned directly to L2 by routing rules"
              >
                <Download size={14} strokeWidth={2} aria-hidden="true" />
                <span>Import L2 (Rules)</span>
              </button>
              <button
                type="button"
                className="q-ingest-btn amb"
                onClick={() => importSampleDisputes('l2_from_l1')}
                title="Import sample disputes escalated to L2 by L1 analysts"
              >
                <Download size={14} strokeWidth={2} aria-hidden="true" />
                <span>Import L1 → L2</span>
              </button>
            </>
          )}

          {state.role === 'RULES' && (
            <button
              type="button"
              className="q-ingest-btn"
              onClick={() => {
                if (!state.cases.length) {
                  toast('Load or drop a CRM file in Dispute Intake first.');
                  go('intake');
                } else {
                  runIngestSequence();
                }
              }}
            >
              <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
              <span>Ingest CRM Queue</span>
            </button>
          )}
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Priority buckets"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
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
        {buckets.map((b) => {
          const active = state.qBucket === b.key;
          const dotColor = b.key === 'red' ? '#DC2626' : b.key === 'amber' ? '#D97706' : b.key === 'green' ? '#059669' : '#01143F';
          const halo = b.key === 'red'
            ? 'rgba(220, 38, 38, 0.16)'
            : b.key === 'amber'
              ? 'rgba(217, 119, 6, 0.16)'
              : b.key === 'green'
                ? 'rgba(5, 150, 105, 0.16)'
                : 'rgba(1, 20, 63, 0.14)';
          const amountBg = active ? 'rgba(241, 245, 249, 0.9)' : 'rgba(255, 255, 255, 0.55)';
          return (
            <button
              key={b.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => patchState({ qBucket: b.key })}
              style={{
                appearance: 'none',
                position: 'relative',
                textAlign: 'left',
                border: active
                  ? '1px solid rgba(100, 116, 139, 0.42)'
                  : '1px solid rgba(148, 163, 184, 0.28)',
                borderRadius: 10,
                padding: '14px 16px',
                background: active
                  ? 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)'
                  : 'rgba(255, 255, 255, 0.58)',
                backdropFilter: active ? 'blur(16px)' : 'blur(8px)',
                WebkitBackdropFilter: active ? 'blur(16px)' : 'blur(8px)',
                boxShadow: active
                  ? `0 8px 18px -10px rgba(1, 20, 63, 0.22), 0 1px 3px rgba(1, 20, 63, 0.06), inset 0 1px 0 #FFFFFF, 0 0 0 1px ${halo}`
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                transform: active ? 'translateY(-1px)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                transition: 'transform 160ms ease, background 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
                fontFamily: 'inherit',
                minWidth: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: active ? 700 : 600, color: active ? '#01143F' : '#334155' }}>
                  <i
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: dotColor,
                      boxShadow: active ? `0 0 0 3px ${halo}` : 'none',
                      flexShrink: 0
                    }}
                  />
                  {b.label}
                </span>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: active ? '#01143F' : '#475569',
                    background: amountBg,
                    padding: '2px 7px',
                    borderRadius: 'var(--radius-control, 9px)',
                    border: '1px solid rgba(203, 213, 225, 0.5)',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {money(b.amt)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: 28, lineHeight: 1.05, fontWeight: 700, letterSpacing: '-0.03em', color: active ? '#01143F' : '#334155', fontVariantNumeric: 'tabular-nums' }}>
                  {b.cnt}
                </strong>
                <span style={{ fontSize: 12, fontWeight: 500, color: active ? '#475569' : '#64748B' }}>
                  {b.cnt === 1 ? 'case' : 'cases'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <section className="q-surface">
        <div className="q-toolbar">
          <div className="q-pills">
            {pills.map(([k, lbl, n]) => (
              <button
                key={k}
                type="button"
                className={`q-pill${state.qFilter === k ? ' on' : ''}`}
                onClick={() => patchState({ qFilter: k })}
              >
                {lbl} <span>{n}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="q-tbl-wrap">
          <table className="q-tbl">
            <thead>
              <tr>
                <th>Case</th>
                <th>Dispute &amp; legal</th>
                <th>Sentiment</th>
                <th className="r">Amount</th>
                <th>SLA</th>
                <th>Route</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.length ? list.map(c => {
                const r = evalRule(c, state.l2Threshold, null, state);
                const qTarget = effectiveQueue(c, state);
                const b = classifyBucket(c);
                const pct = c.slaTotalMins ? Math.max(4, Math.min(100, Math.round((c.slaMinsLeft / c.slaTotalMins) * 100))) : 0;
                const barCol = c.slaMinsLeft <= 15 ? 'var(--bad)' : c.slaMinsLeft <= 60 ? 'var(--warn)' : 'var(--ok)';
                const leg = cleanDash(getAiLegalReview(c));
                const rep = getReputationalRisk(c);
                const sent = getSentiment(c);
                const sentCls = sent.key.toLowerCase();

                return (
                  <tr key={c.id}>
                    <td>
                      <div className="q-case-id">
                        <i className={`q-bdot ${b}`} aria-hidden="true" />
                        <span>{c.id}</span>
                        {c.justIngested && <span className="q-chip navy">New</span>}
                        {c.version > 1 && <span className="q-chip warn">v{c.version}</span>}
                        {c.children.length > 0 && <span className="q-chip navy">Split ({c.children.length})</span>}
                      </div>
                      <div className="q-case-sub">{c.rawId} · {c.segment} · {c.channel} · {c.lang}</div>
                    </td>
                    <td>
                      <div className="q-title">{c.reason}</div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginTop: 4,
                          fontSize: 12,
                          color: '#475569'
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: leg.startsWith('High') ? 600 : 500, color: leg.startsWith('High') ? '#991B1B' : leg.startsWith('Watch') ? '#92400E' : '#334155' }}>
                          <i
                            aria-hidden="true"
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: leg.startsWith('High') ? '#DC2626' : leg.startsWith('Watch') ? '#D97706' : '#059669',
                              flexShrink: 0
                            }}
                          />
                          Legal: {leg}
                        </span>
                        {c.recordConflict && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 500, color: '#991B1B' }}>
                            <span aria-hidden="true" style={{ color: '#CBD5E1' }}>·</span>
                            Record conflict
                          </span>
                        )}
                        {rep.level === 'High' && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 500, color: '#334155' }}>
                            <span aria-hidden="true" style={{ color: '#CBD5E1' }}>·</span>
                            Social risk
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        title={`Sentiment: ${sent.label}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: '#0F172A',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 11 }}>
                          {[5, 8, 11].map((h, i) => {
                            const barColor = sentCls === 'angry' ? '#DC2626' : sentCls === 'frustrated' ? '#D97706' : '#059669';
                            const on = i === 0 || (i === 1 && (sentCls === 'frustrated' || sentCls === 'angry')) || (i === 2 && sentCls === 'angry');
                            return (
                              <i
                                key={h}
                                style={{
                                  display: 'block',
                                  width: 3,
                                  height: h,
                                  borderRadius: 2,
                                  background: on ? barColor : '#CBD5E1'
                                }}
                              />
                            );
                          })}
                        </span>
                        <span>{sent.label}</span>
                      </span>
                    </td>
                    <td className="r">
                      <span className="q-amount">{money(c.amount)}</span>
                    </td>
                    <td>
                      {c.status === 'awaiting_customer' ? (
                        <span className="q-chip warn">Paused ({state.timeoutDays}d)</span>
                      ) : c.status !== 'open' ? (
                        <span style={{ color: 'var(--muted)' }}>—</span>
                      ) : (
                        <>
                          <span className={`q-sla-val${c.slaMinsLeft <= 15 ? ' hot' : ''}`}>{c.slaMinsLeft}m left</span>
                          <div className="q-sla-bar"><i style={{ width: `${pct}%`, background: barCol }} /></div>
                        </>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 12.5 }}>
                        <strong
                          title={r.label}
                          style={{
                            fontWeight: 600,
                            color: qTarget === 'Tech' || qTarget === 'Senior' ? '#991B1B' : qTarget === 'L2' ? '#92400E' : '#01143F'
                          }}
                        >
                          {qTarget === 'L1' ? 'L1 Review' : qTarget === 'L2' ? 'L2 Manager' : qTarget}
                        </strong>
                        {c.l1Reviewed && qTarget === 'L2' && (
                          <span style={{ fontSize: 11.5, color: '#047857', fontWeight: 500 }}>· L1 reviewed</span>
                        )}
                        {c.claimedBy && (
                          <span style={{ fontSize: 11.5, color: '#475569' }}>· {c.claimedBy}</span>
                        )}
                      </div>
                      <div className="q-route-sub" style={{ marginTop: 2, fontSize: 12, color: '#475569' }}>{r.label}</div>
                    </td>
                    <td>{renderStatusChip(c)}</td>
                    <td className="r">
                      <button type="button" className="q-open-btn" onClick={() => go('workspace', c.id)}>
                        <span>Review</span>
                        <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              }) : state.cases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="q-empty">
                    Queue is empty.
                    <button type="button" className="q-empty-btn" onClick={() => go('intake')}>
                      Import from CRM Intake →
                    </button>
                  </td>
                </tr>
              ) : state.qBucket === 'red' && state.qConsoleTab !== 'done' && bucketCnt('red') === 0 ? (
                <tr>
                  <td colSpan={8} className="q-empty">
                    All urgent disputes are cleared.
                    <button type="button" className="q-empty-btn" onClick={() => patchState({ qBucket: 'amber' })}>
                      Move to Review →
                    </button>
                  </td>
                </tr>
              ) : (
                <tr><td colSpan={8} className="q-empty">No disputes match the current filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
