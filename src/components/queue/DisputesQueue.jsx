import React from 'react';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getAiLegalReview,
  getReputationalRisk
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import { SentimentBadge } from '../shared/SentimentUI.jsx';

export function DisputesQueue() {
  const { state, patchState, go, toast, runIngestSequence } = useNora();
  const q = state.search.trim().toLowerCase();

  const isDoneStatus = c =>
    c.status === 'crm_handback' ||
    c.status === 'delivered' ||
    c.status === 'closed' ||
    c.status === 'parked' ||
    (c.status === 'tech_exception' && state.role !== 'TECH') ||
    (state.role === 'L1' && c.l1Reviewed && effectiveQueue(c, state) !== 'L1');

  const todoCases = state.cases.filter(c => !isDoneStatus(c));
  const doneCases = state.cases.filter(c => isDoneStatus(c));
  const pool = state.qConsoleTab === 'done' ? doneCases : todoCases;

  const bucketCnt = b => todoCases.filter(c => classifyBucket(c) === b).length;
  const bucketAmt = b => todoCases.filter(c => classifyBucket(c) === b).reduce((s, c) => s + c.amount, 0);

  const prio = { red: 0, amber: 1, green: 2 };
  const list = pool.filter(c => {
    if (state.qBucket !== 'all' && classifyBucket(c) !== state.qBucket) return false;
    if (state.qFilter === 'L1' && effectiveQueue(c, state) !== 'L1') return false;
    if (state.qFilter === 'L2' && effectiveQueue(c, state) !== 'L2') return false;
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
  const bucketLbl = state.qBucket === 'all' ? 'All in View' : `All in ${state.qBucket.charAt(0).toUpperCase() + state.qBucket.slice(1)}`;
  const pills = [
    ['all', bucketLbl, bucketPool.length],
    ['L1', 'L1 Operator', cnt(c => effectiveQueue(c, state) === 'L1')],
    ['L2', 'L2 Manager', cnt(c => effectiveQueue(c, state) === 'L2')],
    ['awaiting', 'Awaiting Customer', cnt(c => c.status === 'awaiting_customer')],
    ['v2', 'v2 Reopened', cnt(c => c.version > 1)]
  ];

  const renderBucketBadge = b => {
    if (b === 'red') return <span className="badge b-bad">Red · Urgent</span>;
    if (b === 'amber') return <span className="badge b-amber">Amber · Review</span>;
    return <span className="badge b-ok">Green · Easy</span>;
  };

  const renderStatusBadge = s => {
    if (s === 'tech_exception') return <span className="badge b-bad">Tech Exception</span>;
    if (s === 'parked') return <span className="badge b-slate">Parked</span>;
    if (s === 'crm_handback') return <span className="badge b-amber">CRM Handback</span>;
    if (s === 'awaiting_customer') return <span className="badge b-warn">Awaiting Customer</span>;
    if (s === 'delivered' || s === 'closed') return <span className="badge b-ok">{s}</span>;
    return <span className="badge b-slate">Open</span>;
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div className="f-pills">
          <button type="button" className={`fp ${state.qConsoleTab !== 'done' ? 'on' : ''}`} onClick={() => patchState({ qConsoleTab: 'todo' })}>
            To Do Queue <span>{todoCases.length}</span>
          </button>
          <button type="button" className={`fp ${state.qConsoleTab === 'done' ? 'on' : ''}`} onClick={() => patchState({ qConsoleTab: 'done' })}>
            Completed / Handed Off <span>{doneCases.length}</span>
          </button>
        </div>
        <button
          type="button"
          className="btn pri sm"
          onClick={() => {
            if (!state.cases.length) {
              toast('Load or drop a CRM file in Dispute Intake first.');
              go('simulator');
            } else {
              runIngestSequence();
            }
          }}
        >
          ⟳ Ingest CRM Queue
        </button>
      </div>

      <div className="bucket-grid">
        <button type="button" className={`bucket-card red ${state.qBucket === 'red' ? 'on' : ''}`} onClick={() => patchState({ qBucket: 'red' })}>
          <div className="bucket-top"><span className="badge b-bad">Red Bucket</span><span style={{ fontSize: 11, color: 'var(--bad)', fontWeight: 600 }}>Work First</span></div>
          <div className="bucket-cnt">{bucketCnt('red')}</div>
          <div className="bucket-sub">Immediate attention · {money(bucketAmt('red'))}</div>
        </button>
        <button type="button" className={`bucket-card amber ${state.qBucket === 'amber' ? 'on' : ''}`} onClick={() => patchState({ qBucket: 'amber' })}>
          <div className="bucket-top"><span className="badge b-amber">Amber Bucket</span><span style={{ fontSize: 11, color: 'var(--warn)', fontWeight: 600 }}>Next</span></div>
          <div className="bucket-cnt">{bucketCnt('amber')}</div>
          <div className="bucket-sub">Human intervention · {money(bucketAmt('amber'))}</div>
        </button>
        <button type="button" className={`bucket-card green ${state.qBucket === 'green' ? 'on' : ''}`} onClick={() => patchState({ qBucket: 'green' })}>
          <div className="bucket-top"><span className="badge b-ok">Green Bucket</span><span style={{ fontSize: 11, color: 'var(--ok)', fontWeight: 600 }}>Review Last</span></div>
          <div className="bucket-cnt">{bucketCnt('green')}</div>
          <div className="bucket-sub">Easy resolution · {money(bucketAmt('green'))}</div>
        </button>
        <button type="button" className={`bucket-card all ${state.qBucket === 'all' ? 'on' : ''}`} onClick={() => patchState({ qBucket: 'all' })}>
          <div className="bucket-top"><span className="badge b-blue">All Disputes</span><span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Full Queue</span></div>
          <div className="bucket-cnt">{todoCases.length}</div>
          <div className="bucket-sub">Combined open workload</div>
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="f-pills">
            {pills.map(([k, lbl, n]) => (
              <button key={k} type="button" className={`fp ${state.qFilter === k ? 'on' : ''}`} onClick={() => patchState({ qFilter: k })}>
                {lbl} <span>{n}</span>
              </button>
            ))}
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <select value={state.qChan} onChange={e => patchState({ qChan: e.target.value })}>
              <option value="all">All Channels</option>
              <option value="Email">Email</option>
              <option value="Web Form">Web Form</option>
              <option value="Chat">Chat</option>
            </select>
            <select value={state.qLang} onChange={e => patchState({ qLang: e.target.value })}>
              <option value="all">EN &amp; ES</option>
              <option value="EN">English</option>
              <option value="ES">Español</option>
            </select>
          </div>
        </div>

        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>Case ID</th><th>Bucket</th><th>CRM Profile</th><th>Dispute &amp; Legal Review</th><th>Sentiment</th><th className="r">Amount</th><th>SLA</th><th>Route</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {list.length ? list.map(c => {
                const r = evalRule(c, state.l2Threshold, null, state);
                const qTarget = effectiveQueue(c, state);
                const b = classifyBucket(c);
                const pct = c.slaTotalMins ? Math.max(4, Math.min(100, Math.round((c.slaMinsLeft / c.slaTotalMins) * 100))) : 0;
                const barCol = c.slaMinsLeft <= 15 ? 'var(--bad)' : c.slaMinsLeft <= 60 ? 'var(--warn)' : 'var(--ok)';
                const leg = getAiLegalReview(c);
                const rep = getReputationalRisk(c);
                return (
                  <tr key={c.id}>
                    <td className="mono">
                      <b>{c.id}</b>{' '}
                      {c.justIngested && <span className="badge b-blue">NEW</span>}{' '}
                      {c.version > 1 && <span className="badge b-warn">v{c.version}</span>}{' '}
                      {c.children.length > 0 && <span className="badge b-blue">Split ({c.children.length})</span>}
                    </td>
                    <td>{renderBucketBadge(b)}</td>
                    <td>
                      <b>{c.rawId}</b>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{c.segment} · {c.channel} · {c.lang}</div>
                    </td>
                    <td>
                      <div>{c.reason}</div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 3 }}>
                        <span className={`badge ${leg.startsWith('High') ? 'b-bad' : leg.startsWith('Watch') ? 'b-amber' : 'b-ok'}`}>Legal: {leg}</span>
                        {c.recordConflict && <span className="badge b-bad">Record Conflict</span>}
                        {rep.level === 'High' && <span className="badge b-bad">Social Risk</span>}
                      </div>
                    </td>
                    <td><SentimentBadge c={c} /></td>
                    <td className="r mono"><b>{money(c.amount)}</b></td>
                    <td>
                      {c.status === 'awaiting_customer' ? (
                        <span className="badge b-warn">Paused ({state.timeoutDays}d max)</span>
                      ) : c.status !== 'open' ? (
                        <span style={{ color: 'var(--muted)' }}>—</span>
                      ) : (
                        <>
                          <span className="mono" style={{ fontSize: 12, color: c.slaMinsLeft <= 15 ? 'var(--bad)' : 'var(--ink)' }}>{c.slaMinsLeft}m left</span>
                          <div className="sla-bar"><i style={{ width: `${pct}%`, background: barCol }} /></div>
                        </>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${qTarget === 'Tech' || qTarget === 'Senior' ? 'b-bad' : qTarget === 'L2' ? 'b-escalation' : 'b-blue'}`} title={r.label}>
                        {qTarget === 'L1' ? 'L1 Review' : qTarget === 'L2' ? 'L2 Manager' : qTarget}
                      </span>
                      {c.l1Reviewed && qTarget === 'L2' && <> <span className="badge b-ok">L1 Reviewed</span></>}
                      {c.claimedBy && <> <span className="badge b-slate">{c.claimedBy}</span></>}
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{r.label}</div>
                    </td>
                    <td>{renderStatusBadge(c.status)}</td>
                    <td className="r"><button type="button" className="btn sm pri" onClick={() => go('workspace', c.id)}>Open</button></td>
                  </tr>
                );
              }) : state.cases.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 36, color: 'var(--muted)' }}>
                    Queue is empty.{' '}
                    <button type="button" className="btn sm pri" style={{ marginLeft: 8 }} onClick={() => go('simulator')}>
                      Import Disputes from CRM Intake →
                    </button>
                  </td>
                </tr>
              ) : state.qBucket === 'red' && state.qConsoleTab !== 'done' && bucketCnt('red') === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--muted)' }}>
                    All Red disputes are cleared!{' '}
                    <button type="button" className="btn sm pri" style={{ marginLeft: 8 }} onClick={() => patchState({ qBucket: 'amber' })}>
                      Move to Amber Bucket →
                    </button>
                  </td>
                </tr>
              ) : (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--muted)' }}>No disputes match the current filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
