import React from 'react';
import { DASH_SERIES } from '../../data/seedData.js';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getActiveRuleset,
  getReputationalRisk,
  getSentiment
} from '../../engine/rulesEngine.js';
import { getDefaultDashboard, useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import { SentimentBadge, SentimentHeatmap } from '../shared/SentimentUI.jsx';

function SparkSvg({ vals, col }) {
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const span = Math.max(1, max - min);
  const pts = vals.map((v, i) => {
    const x = 2 + i * (64 / Math.max(1, vals.length - 1));
    const y = 21 - ((v - min) / span) * 18;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return (
    <svg className="kpi-spark" viewBox="0 0 68 24" aria-hidden="true">
      <polyline fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

function AreaSvg({ vals, maxV, col, fillCol, labels, targetVal }) {
  const W = 380, H = 152, padL = 34, padR = 12, padT = 14, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yTicks = [0, Math.round(maxV / 2), maxV];
  const coords = vals.map((v, i) => {
    const x = padL + i * (plotW / Math.max(1, vals.length - 1));
    const y = padT + plotH - (Math.min(maxV, v) / maxV) * plotH;
    return [x, y, v];
  });
  const pts = coords.map(c => `${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
  const areaPts = `${padL},${padT + plotH} ${pts} ${coords[coords.length - 1][0].toFixed(1)},${padT + plotH}`;
  const ty = targetVal !== undefined ? padT + plotH - (targetVal / maxV) * plotH : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {yTicks.map(t => {
        const y = padT + plotH - (t / maxV) * plotH;
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeDasharray={t === 0 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 3} fontSize="9.5" fill="#64748B" textAnchor="end">{t}</text>
          </g>
        );
      })}
      {ty !== null && <line x1={padL} y1={ty} x2={W - padR} y2={ty} stroke="#DC2626" strokeDasharray="4 3" strokeWidth="1.2" />}
      <polygon points={areaPts} fill={fillCol} opacity="0.18" />
      <polyline fill="none" stroke={col} strokeWidth="2.2" points={pts} />
      {coords.map((c, i) => (
        <g key={labels[i]}>
          <circle cx={c[0]} cy={c[1]} r="3.2" fill={col} stroke="#fff" strokeWidth="1.5">
            <title>{labels[i]}: {c[2]}</title>
          </circle>
          <text x={c[0]} y={H - 6} textAnchor="middle" fontSize="9.5" fill="#64748B">{labels[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function DashCommandBar({ showGranularity }) {
  const { state, patchState, go, setDefaultDashboard } = useNora();
  const openCases = state.cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const bCounts = {
    red: openCases.filter(c => classifyBucket(c) === 'red'),
    amber: openCases.filter(c => classifyBucket(c) === 'amber'),
    green: openCases.filter(c => classifyBucket(c) === 'green')
  };
  const bAmt = k => bCounts[k].reduce((s, c) => s + c.amount, 0);
  const mode = state.dashMode || 'command';
  const isDef = mode === getDefaultDashboard();

  const jumpBucket = bucket => {
    patchState({ qBucket: bucket });
    go('queue');
  };

  return (
    <>
      <div className="dash-cmd">
        <div className="dash-pulse-pills">
          <span className="dash-pulse-lbl">Live Queue Pulse</span>
          <button type="button" className="pulse-pill red" onClick={() => jumpBucket('red')}>
            <i /> Red · {bCounts.red.length} <span className="mono" style={{ color: 'var(--muted)' }}>({money(bAmt('red'))})</span>
          </button>
          <button type="button" className="pulse-pill amber" onClick={() => jumpBucket('amber')}>
            <i /> Amber · {bCounts.amber.length} <span className="mono" style={{ color: 'var(--muted)' }}>({money(bAmt('amber'))})</span>
          </button>
          <button type="button" className="pulse-pill green" onClick={() => jumpBucket('green')}>
            <i /> Green · {bCounts.green.length} <span className="mono" style={{ color: 'var(--muted)' }}>({money(bAmt('green'))})</span>
          </button>
        </div>

        <div className="dash-cmd-right">
          {showGranularity && (
            <div className="seg" role="group" aria-label="Dashboard timeframe">
              {['Hour', 'Day', 'Month', 'Year'].map(g => (
                <button key={g} type="button" className={state.granularity === g ? 'on' : ''} onClick={() => patchState({ granularity: g })}>
                  {g}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="btn pri sm" onClick={() => jumpBucket('red')}>Work Red Bucket →</button>
        </div>
      </div>

      <div className="dash-float-widget" role="region" aria-label="Dashboard view switcher">
        <label htmlFor="dashModeSel" className="dash-float-lbl">Dashboard</label>
        <select id="dashModeSel" className="dash-select" value={mode} onChange={e => patchState({ dashMode: e.target.value })}>
          <option value="command">Executive Command Center</option>
          <option value="triage_ops">Triage &amp; SLA Operations Floor</option>
          <option value="ai_quality">Nora AI &amp; Quality Scorecard</option>
          <option value="financial_risk">Financial Exposure &amp; Legal Risk</option>
          <option value="customer_cx">Customer Experience &amp; Closure Pulse</option>
        </select>
        {isDef
          ? <span className="dash-default-ok" title="This dashboard loads automatically">✓ Default</span>
          : <button type="button" className="dash-default-btn" onClick={() => setDefaultDashboard(mode)}>Set Default</button>}
      </div>
    </>
  );
}

function DashboardCommand() {
  const { state, patchState, go } = useNora();
  const d = DASH_SERIES[state.granularity];
  const openCases = state.cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const openCount = openCases.length;
  const openExposure = openCases.reduce((s, c) => s + c.amount, 0);
  const urgentSlaCount = openCases.filter(c => c.status === 'open' && c.slaMinsLeft <= 30).length;
  const handbackCount = state.cases.filter(c => c.status === 'crm_handback').length;
  const v2Count = state.cases.filter(c => c.version > 1).length;
  const rated = state.cases.filter(c => c.rating !== null);
  const unsatCount = rated.filter(c => c.rating <= 2).length;
  const liveUnsatPct = rated.length ? ((unsatCount / rated.length) * 100).toFixed(1) + '%' : d.kpi.unsat;

  const bCounts = {
    red: openCases.filter(c => classifyBucket(c) === 'red'),
    amber: openCases.filter(c => classifyBucket(c) === 'amber'),
    green: openCases.filter(c => classifyBucket(c) === 'green')
  };
  const totalOpen = Math.max(1, openCount);
  const bPct = k => Math.round((bCounts[k].length / totalOpen) * 100);
  const bAmt = k => bCounts[k].reduce((s, c) => s + c.amount, 0);

  const sentCounts = [
    { lbl: '1/3 · Calm', cnt: openCases.filter(c => getSentiment(c).key === 'Calm').length, fill: '#047857' },
    { lbl: '2/3 · Frustrated', cnt: openCases.filter(c => getSentiment(c).key === 'Frustrated').length, fill: '#f6a64c' },
    { lbl: '3/3 · Angry', cnt: openCases.filter(c => getSentiment(c).key === 'Angry').length, fill: '#991B1B' }
  ];

  const maxV = Math.max(...d.handled, 1);
  const yTop = Math.ceil(maxV * 1.15);
  const W = 620, H = 205, padL = 44, padR = 12, padT = 18, padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slotW = plotW / d.labels.length;
  const bw = Math.min(34, Math.max(14, Math.floor(slotW * 0.44)));

  const radarTab = state.dashRadarTab || 'urgent';
  const radarPool = openCases.filter(c => {
    if (radarTab === 'urgent') return classifyBucket(c) === 'red';
    if (radarTab === 'awaiting') return c.status === 'awaiting_customer';
    if (radarTab === 'v2') return c.version > 1;
    return c.uc || classifyBucket(c) === 'red';
  });

  const accVal = parseFloat(d.kpi.acc) || 95;
  const agreeVal = parseFloat(d.kpi.agree) || 89;
  const l1Val = parseInt(d.kpi.l1u, 10) || 71;
  const l2Val = parseInt(d.kpi.l2u, 10) || 78;

  return (
    <>
      <DashCommandBar showGranularity />

      <div className="dash-kpi-5">
        <div className="card kpi">
          <div className="kpi-top-row">
            <div><div className="lbl">Disputes Handled <span>({state.granularity})</span></div><div className="val">{d.kpi.handled}</div></div>
            <SparkSvg vals={d.handled} col="#072462" />
          </div>
          <div className="delta"><b className="up">↑ 12.4%</b> vs prior {state.granularity.toLowerCase()}</div>
        </div>
        <div className="card kpi">
          <div className="kpi-top-row">
            <div><div className="lbl">Avg Disposal Speed <span>({state.granularity})</span></div><div className="val">{d.kpi.disposal}</div></div>
            <SparkSvg vals={d.disposalMins} col="#047857" />
          </div>
          <div className="delta"><b className="up">↓ 41%</b> faster with Nora brief</div>
        </div>
        <div className="card kpi">
          <div className="kpi-top-row">
            <div><div className="lbl">Open Backlog <span>(Live)</span></div><div className="val">{openCount}</div></div>
            <span className="badge b-amber mono">{money(openExposure)}</span>
          </div>
          <div className="delta">{v2Count} reopened as <b>v2</b></div>
        </div>
        <div className="card kpi">
          <div className="kpi-top-row">
            <div><div className="lbl">Unsatisfactory CSAT <span>(≤2★)</span></div><div className="val">{liveUnsatPct}</div></div>
            <SparkSvg vals={d.unsat} col="#DC2626" />
          </div>
          <div className="delta">Target &lt; 5.0% · {rated.length} live ratings</div>
        </div>
        <div className="card kpi">
          <div className="kpi-top-row">
            <div><div className="lbl">CRM Handback &amp; SLA</div><div className="val">{handbackCount}</div></div>
            <span className={`badge ${urgentSlaCount ? 'b-bad' : 'b-ok'}`}>{urgentSlaCount} ≤30m SLA</span>
          </div>
          <div className="delta">Awaiting CRM recipient check</div>
        </div>
      </div>

      <div className="dash-split">
        <div className="card">
          <div className="card-h">
            <h3>Dispute Volume &amp; Open Backlog ({state.granularity})</h3>
            <span style={{ fontSize: 11.5, color: 'var(--muted)' }}><span style={{ color: '#072462' }}>■</span> Handled &nbsp; <span style={{ color: '#f6a64c' }}>■</span> Open Backlog</span>
          </div>
          <div className="card-b">
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              {[0, 0.5, 1].map(f => {
                const val = Math.round(yTop * f);
                const y = padT + plotH - f * plotH;
                return (
                  <g key={f}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeDasharray={f === 0 ? undefined : '3 3'} />
                    <text x={padL - 6} y={y + 3} fontSize="10" fill="#64748B" textAnchor="end">{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}</text>
                  </g>
                );
              })}
              {d.labels.map((lbl, i) => {
                const x = padL + i * slotW + (slotW - (bw + 12)) / 2;
                const h1 = Math.max(3, Math.round((d.handled[i] / yTop) * plotH));
                const y1 = padT + plotH - h1;
                const h2 = Math.max(4, Math.round((d.open[i] / yTop) * plotH * 3));
                const y2 = padT + plotH - Math.min(plotH, h2);
                const valLbl = d.handled[i] >= 1000 ? `${(d.handled[i] / 1000).toFixed(1)}k` : d.handled[i];
                return (
                  <g key={lbl}>
                    <rect x={x} y={y1} width={bw} height={h1} rx="3" fill="#072462" opacity="0.92"><title>{lbl} Handled: {d.handled[i]}</title></rect>
                    <text x={x + bw / 2} y={y1 - 4} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#072462">{valLbl}</text>
                    <rect x={x + bw + 3} y={y2} width="9" height={Math.min(plotH, h2)} rx="2" fill="#f6a64c"><title>{lbl} Open: {d.open[i]}</title></rect>
                    <text x={x + bw / 2 + 4} y={H - 8} textAnchor="middle" fontSize="10.5" fill="#64748B">{lbl}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Live Triage &amp; 3-Stage Sentiment</h3><span className="badge b-navy">{openCount} Open</span></div>
          <div className="card-b">
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em' }}>Priority Bucket Share</div>
            <div className="pulse-stack" aria-label="Bucket share">
              <button type="button" style={{ width: `${Math.max(4, bPct('red'))}%`, background: 'var(--bad)' }} title={`Red: ${bCounts.red.length}`} onClick={() => { patchState({ qBucket: 'red' }); go('queue'); }} />
              <button type="button" style={{ width: `${Math.max(4, bPct('amber'))}%`, background: 'var(--warn)' }} title={`Amber: ${bCounts.amber.length}`} onClick={() => { patchState({ qBucket: 'amber' }); go('queue'); }} />
              <button type="button" style={{ width: `${Math.max(4, bPct('green'))}%`, background: 'var(--ok)' }} title={`Green: ${bCounts.green.length}`} onClick={() => { patchState({ qBucket: 'green' }); go('queue'); }} />
            </div>
            <div className="pulse-rows">
              {[['red', 'b-bad', 'Red · Urgent'], ['amber', 'b-amber', 'Amber · Review'], ['green', 'b-ok', 'Green · Easy']].map(([k, cls, lbl]) => (
                <button key={k} type="button" className="pulse-row" onClick={() => { patchState({ qBucket: k }); go('queue'); }}>
                  <span><span className={`badge ${cls}`}>{lbl}</span></span>
                  <span className="mono"><b>{bCounts[k].length}</b> cases · {money(bAmt(k))}</span>
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginTop: 14 }}>3-Stage Sentiment Mix (Open Queue)</div>
            <div className="sent-meter-list">
              {sentCounts.map(s => (
                <div className="sent-meter-row" key={s.lbl}>
                  <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{s.lbl}</span>
                  <div className="sent-meter-track"><div className="sent-meter-fill" style={{ width: `${Math.round((s.cnt / totalOpen) * 100)}%`, background: s.fill }} /></div>
                  <span className="mono" style={{ textAlign: 'right' }}><b>{s.cnt}</b> ({Math.round((s.cnt / totalOpen) * 100)}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dash-perf-grid">
        <div className="card">
          <div className="card-h"><h3>Unsatisfactory CSAT (≤2★)</h3><span className="badge b-ok">Target &lt; 5.0%</span></div>
          <div className="card-b"><AreaSvg vals={d.unsat} maxV={10} col="#DC2626" fillCol="#FECACA" labels={d.labels} targetVal={5} /></div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Nora Accuracy &amp; Agreement</h3><span className="badge b-ok">Speed: {d.kpi.disposal}</span></div>
          <div className="card-b">
            <div className="eff-bars">
              <div>
                <div className="eff-item-h"><span>First-Pass Accuracy</span><b className="mono" style={{ color: 'var(--ok)' }}>{d.kpi.acc}</b></div>
                <div className="eff-track"><div className="eff-fill" style={{ width: `${accVal}%`, background: 'var(--ok)' }} /></div>
              </div>
              <div>
                <div className="eff-item-h"><span>Human Agreement (Drafts Kept)</span><b className="mono" style={{ color: 'var(--navy)' }}>{d.kpi.agree}</b></div>
                <div className="eff-track"><div className="eff-fill" style={{ width: `${agreeVal}%`, background: 'var(--navy)' }} /></div>
              </div>
            </div>
            <div style={{ marginTop: 10 }}><AreaSvg vals={d.noraAcc} maxV={100} col="#047857" fillCol="#A7F3D0" labels={d.labels} /></div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Team Capacity Utilization</h3><span className="badge b-blue">{state.granularity}</span></div>
          <div className="card-b">
            <div className="eff-bars">
              <div>
                <div className="eff-item-h"><span>L1 Analyst Load (Freed by Nora)</span><b className="mono" style={{ color: 'var(--navy)' }}>{d.kpi.l1u}</b></div>
                <div className="eff-track"><div className="eff-fill" style={{ width: `${l1Val}%`, background: 'var(--navy)' }} /></div>
              </div>
              <div>
                <div className="eff-item-h"><span>L2 Manager Load</span><b className="mono" style={{ color: 'var(--escalation)' }}>{d.kpi.l2u}</b></div>
                <div className="eff-track"><div className="eff-fill" style={{ width: `${l2Val}%`, background: 'var(--amber)' }} /></div>
              </div>
            </div>
            <div style={{ marginTop: 10 }}><AreaSvg vals={d.l1Util} maxV={100} col="#072462" fillCol="#BFDBFE" labels={d.labels} /></div>
          </div>
        </div>
      </div>

      <div className="radar-head">
        <div>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>Priority Action Radar</h3>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Live cases sorted for immediate review — click any card to open Workspace</span>
        </div>
        <div className="f-pills">
          <button type="button" className={`fp ${radarTab === 'urgent' ? 'on' : ''}`} onClick={() => patchState({ dashRadarTab: 'urgent' })}>Urgent / Red <span>{bCounts.red.length}</span></button>
          <button type="button" className={`fp ${radarTab === 'awaiting' ? 'on' : ''}`} onClick={() => patchState({ dashRadarTab: 'awaiting' })}>Awaiting Customer <span>{openCases.filter(c => c.status === 'awaiting_customer').length}</span></button>
          <button type="button" className={`fp ${radarTab === 'v2' ? 'on' : ''}`} onClick={() => patchState({ dashRadarTab: 'v2' })}>v2 Reopened <span>{v2Count}</span></button>
          <button type="button" className={`fp ${radarTab === 'all' ? 'on' : ''}`} onClick={() => patchState({ dashRadarTab: 'all' })}>All Hero &amp; Red</button>
        </div>
      </div>

      <div className="radar-grid">
        {radarPool.length ? radarPool.map(c => {
          const b = classifyBucket(c);
          const pct = c.slaTotalMins ? Math.max(4, Math.min(100, Math.round((c.slaMinsLeft / c.slaTotalMins) * 100))) : 0;
          const barCol = c.slaMinsLeft <= 15 ? 'var(--bad)' : c.slaMinsLeft <= 60 ? 'var(--warn)' : 'var(--ok)';
          return (
            <div
              key={c.id}
              className={`card radar-card ${b}`}
              role="button"
              tabIndex={0}
              onClick={() => go('workspace', c.id)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') go('workspace', c.id); }}
            >
              <div className="radar-meta">
                <span className="badge b-navy mono">{c.id}</span>
                <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                  <SentimentBadge c={c} />
                  <span className={`badge ${c.crmCriticality === 'High' ? 'b-bad' : c.crmCriticality === 'Medium' ? 'b-amber' : 'b-slate'}`}>{c.crmCriticality} CRM</span>
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>{c.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{c.rawId} · <span className="mono">{money(c.amount)}</span> · {c.channel} ({c.lang})</div>
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {c.legalRisk === 'High' && <span className="badge b-escalation">Legal High</span>}
                {c.version > 1 && <span className="badge b-warn">v2 Reopened</span>}
                {c.recordConflict && <span className="badge b-bad">Record Conflict</span>}
                {c.cardAction && <span className="badge b-blue">Card Block Links</span>}
                <span className="badge b-slate">{effectiveQueue(c, state)}</span>
              </div>
              <div className="radar-foot">
                <div style={{ flex: 1, maxWidth: 160 }}>
                  {c.status === 'awaiting_customer' ? (
                    <span className="badge b-warn">Paused ({state.timeoutDays}d)</span>
                  ) : (
                    <>
                      <span className="mono" style={{ fontSize: 11, color: c.slaMinsLeft <= 15 ? 'var(--bad)' : 'var(--muted)' }}>{c.slaMinsLeft}m SLA left</span>
                      <div className="sla-bar"><i style={{ width: `${pct}%`, background: barCol }} /></div>
                    </>
                  )}
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--navy)' }}>Open Case →</span>
              </div>
            </div>
          );
        }) : (
          <div className="card" style={{ gridColumn: '1/-1', padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
            No cases in this Priority Radar filter.
          </div>
        )}
      </div>
    </>
  );
}

function DashboardTriageOps() {
  const { state, go } = useNora();
  const openCases = state.cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const breaching = openCases.filter(c => c.status === 'open' && c.slaMinsLeft <= 15);
  const dueSoon = openCases.filter(c => c.status === 'open' && c.slaMinsLeft > 15 && c.slaMinsLeft <= 60);
  const paused = openCases.filter(c => c.status === 'awaiting_customer');
  const handback = state.cases.filter(c => c.status === 'crm_handback');
  const sumAmt = arr => arr.reduce((s, c) => s + c.amount, 0);
  const bySla = (a, b) => (a.status === 'awaiting_customer' ? 9999 : a.slaMinsLeft) - (b.status === 'awaiting_customer' ? 9999 : b.slaMinsLeft);

  const lanes = [
    { key: 'red', title: 'Red · Work First', badge: 'b-bad', list: openCases.filter(c => classifyBucket(c) === 'red').sort(bySla) },
    { key: 'amber', title: 'Amber · Human Review', badge: 'b-amber', list: openCases.filter(c => classifyBucket(c) === 'amber').sort(bySla) },
    { key: 'green', title: 'Green · Easy Resolution', badge: 'b-ok', list: openCases.filter(c => classifyBucket(c) === 'green').sort(bySla) }
  ];

  const channels = ['Email', 'Web Form', 'Chat'].map(ch => ({ lbl: ch, cnt: openCases.filter(c => c.channel === ch).length }));
  const langs = ['EN', 'ES'].map(lg => ({ lbl: lg === 'EN' ? 'English (EN)' : 'Español (ES)', cnt: openCases.filter(c => c.lang === lg).length }));
  const risks = [
    { lbl: 'Legal Threat (High)', cnt: openCases.filter(c => c.legalRisk === 'High').length, cls: 'b-bad' },
    { lbl: 'Social / Reputational Risk', cnt: openCases.filter(c => getReputationalRisk(c).level === 'High').length, cls: 'b-bad' },
    { lbl: 'Record Conflict', cnt: openCases.filter(c => c.recordConflict).length, cls: 'b-bad' },
    { lbl: 'v2 Reopened', cnt: openCases.filter(c => c.version > 1).length, cls: 'b-warn' }
  ];

  return (
    <>
      <DashCommandBar showGranularity={false} />

      <div className="dash-kpi-5">
        <div className="card kpi"><div className="lbl">Breaching SLA <span>(≤15m)</span></div><div className="val" style={{ color: 'var(--bad)' }}>{breaching.length}</div><div className="delta">{money(sumAmt(breaching))} at risk</div></div>
        <div className="card kpi"><div className="lbl">Due Soon <span>(16–60m)</span></div><div className="val" style={{ color: 'var(--warn)' }}>{dueSoon.length}</div><div className="delta">{money(sumAmt(dueSoon))} in window</div></div>
        <div className="card kpi"><div className="lbl">Awaiting Customer <span>(Paused)</span></div><div className="val">{paused.length}</div><div className="delta">{state.timeoutDays}d evidence timeout</div></div>
        <div className="card kpi"><div className="lbl">CRM Handback Ready</div><div className="val" style={{ color: 'var(--ok)' }}>{handback.length}</div><div className="delta">Verified &amp; queued for CRM</div></div>
        <div className="card kpi"><div className="lbl">Total Open Exposure</div><div className="val">{money(sumAmt(openCases))}</div><div className="delta">{openCases.length} active disputes</div></div>
      </div>

      <div className="kanban-3">
        {lanes.map(l => (
          <div className="kanban-col" key={l.key}>
            <div className={`kanban-col-h ${l.key}`}>
              <span className={`badge ${l.badge}`}>{l.title}</span>
              <span className="mono" style={{ fontSize: 12 }}><b>{l.list.length}</b> · {money(sumAmt(l.list))}</span>
            </div>
            <div className="kanban-list">
              {l.list.length ? l.list.map(c => (
                <div
                  key={c.id}
                  className="k-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => go('workspace', c.id)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') go('workspace', c.id); }}
                >
                  <div className="k-card-top">
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--navy)' }}>{c.id}</span>
                    {c.status === 'awaiting_customer'
                      ? <span className="badge b-warn">Paused</span>
                      : <span className="mono" style={{ fontWeight: 700, color: c.slaMinsLeft <= 15 ? 'var(--bad)' : 'var(--muted)' }}>{c.slaMinsLeft}m left</span>}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>{c.rawId} · <span className="mono">{money(c.amount)}</span></div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{c.reason} · {c.channel} ({c.lang})</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 2 }}>
                    <SentimentBadge c={c} />
                    <span className="badge b-slate">{effectiveQueue(c, state)}</span>
                  </div>
                </div>
              )) : <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>No open cases in this lane.</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="dash-perf-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-h"><h3>Intake Channel Mix</h3><span className="badge b-slate">{openCases.length} Open</span></div>
          <div className="card-b">
            <div className="eff-bars">
              {channels.map(ch => (
                <div key={ch.lbl}>
                  <div className="eff-item-h"><span>{ch.lbl}</span><b className="mono">{ch.cnt}</b></div>
                  <div className="eff-track"><div className="eff-fill" style={{ width: `${Math.round((ch.cnt / Math.max(1, openCases.length)) * 100)}%`, background: 'var(--navy)' }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Language Split</h3><span className="badge b-slate">EN / ES</span></div>
          <div className="card-b">
            <div className="eff-bars">
              {langs.map(lg => (
                <div key={lg.lbl}>
                  <div className="eff-item-h"><span>{lg.lbl}</span><b className="mono">{lg.cnt}</b></div>
                  <div className="eff-track"><div className="eff-fill" style={{ width: `${Math.round((lg.cnt / Math.max(1, openCases.length)) * 100)}%`, background: 'var(--ok)' }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Active Risk Drivers</h3><span className="badge b-bad">Live Flags</span></div>
          <div className="card-b">
            <div className="pulse-rows">
              {risks.map(r => (
                <div className="pulse-row" key={r.lbl} style={{ cursor: 'default' }}>
                  <span>{r.lbl}</span>
                  <span className={`badge ${r.cnt ? r.cls : 'b-slate'} mono`}>{r.cnt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function DashboardAiQuality() {
  const { state, go } = useNora();
  const d = DASH_SERIES[state.granularity];
  const rs = getActiveRuleset(state);
  const diverged = state.cases.filter(c => c.l1Review && c.l1Review.divergedFromAi);
  const exceptions = state.cases.filter(c => c.status === 'tech_exception');
  const rated = state.cases.filter(c => c.rating !== null);
  const totalCases = Math.max(1, state.cases.length);

  const ruleCounts = {};
  (rs ? rs.rules : []).forEach(r => { ruleCounts[r.id] = { id: r.id, name: r.name, out: r.out, cnt: 0 }; });
  state.cases.forEach(c => {
    const hit = evalRule(c, state.l2Threshold, null, state);
    if (ruleCounts[hit.id]) ruleCounts[hit.id].cnt++;
  });
  const ruleList = Object.values(ruleCounts);
  const sampleCase = state.cases[0] || { id: 'Portfolio', sentiment: 'Calm' };

  return (
    <>
      <DashCommandBar showGranularity />

      <div className="dash-kpi-5">
        <div className="card kpi"><div className="lbl">Nora First-Pass Accuracy</div><div className="val" style={{ color: 'var(--ok)' }}>{d.kpi.acc}</div><div className="delta">Model confidence ≥ 0.85</div></div>
        <div className="card kpi"><div className="lbl">Human Agreement Rate</div><div className="val" style={{ color: 'var(--navy)' }}>{d.kpi.agree}</div><div className="delta">L1 drafts kept without rewrite</div></div>
        <div className="card kpi"><div className="lbl">L1 Divergences <span>(Live)</span></div><div className="val" style={{ color: 'var(--warn)' }}>{diverged.length}</div><div className="delta">Flagged Amber for L2 Contrast</div></div>
        <div className="card kpi"><div className="lbl">AI Exceptions <span>(Tech Ops)</span></div><div className="val" style={{ color: 'var(--bad)' }}>{exceptions.length}</div><div className="delta">Routed to Alex Rivera</div></div>
        <div className="card kpi"><div className="lbl">Disposal Speed Gain</div><div className="val">{d.kpi.disposal}</div><div className="delta"><b className="up">↓ 41%</b> vs manual baseline</div></div>
      </div>

      <div className="dash-split">
        <div className="card">
          <div className="card-h">
            <h3>Live Ruleset Trigger Distribution ({rs ? rs.id : 'RS-2026-001'})</h3>
            <span className="badge b-navy">{state.cases.length} Total Cases</span>
          </div>
          <div className="card-b">
            <div className="rule-dist-list">
              {ruleList.map(r => (
                <div className="rule-dist-row" key={r.id}>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><b className="mono">{r.id}</b> · {r.name}</span>
                  <div className="sent-meter-track"><div className="sent-meter-fill" style={{ width: `${Math.round((r.cnt / totalCases) * 100)}%`, background: r.out === 'L2' ? 'var(--amber)' : 'var(--navy)' }} /></div>
                  <span className="mono" style={{ textAlign: 'right' }}><b>{r.cnt}</b> · {r.out}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>L1 Divergence &amp; Exception Feed</h3><span className="badge b-amber">{diverged.length + exceptions.length} Flagged</span></div>
          <div className="card-b">
            <div className="div-feed">
              {exceptions.map(c => (
                <div className="div-item bad" key={c.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b className="mono">{c.id} · {c.rawId}</b>
                    <span className="badge b-bad">AI Exception</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{c.techNote || 'Reported for Tech Ops calibration.'}</div>
                  <div><button type="button" className="btn sm" onClick={() => go('workspace', c.id)}>Inspect Case →</button></div>
                </div>
              ))}
              {diverged.map(c => (
                <div className="div-item" key={c.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b className="mono">{c.id} · {c.rawId}</b>
                    <span className="badge b-amber">L1 Diverged</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{c.l1Review.notes}</div>
                  <div><button type="button" className="btn sm" onClick={() => go('workspace', c.id)}>Compare Nora vs L1 →</button></div>
                </div>
              ))}
              {diverged.length + exceptions.length === 0 && (
                <div style={{ padding: 18, textAlign: 'center', color: 'var(--muted)', fontSize: 12.5 }}>Zero operator divergences or AI exceptions logged.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-h"><h3>Post-Closure Customer CSAT Distribution</h3><span className="badge b-slate">{rated.length} Rated Cases</span></div>
        <div className="card-b">
          <div className="csat-bars">
            {[5, 4, 3, 2, 1].map(star => {
              const n = rated.filter(c => c.rating === star).length;
              return <div className="csat-col" key={star}><b>{n}</b><span>{star}★ {star <= 2 ? '(Unsat)' : star >= 4 ? '(Good)' : '(Neutral)'}</span></div>;
            })}
          </div>
        </div>
      </div>

      <SentimentHeatmap c={sampleCase} />
    </>
  );
}

function DashboardFinancialRisk() {
  const { state, go } = useNora();
  const openCases = state.cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const sumAmt = arr => arr.reduce((s, c) => s + c.amount, 0);
  const totalExp = sumAmt(openCases);
  const legalCases = openCases.filter(c => c.legalRisk === 'High');
  const aboveThr = openCases.filter(c => c.amount >= state.l2Threshold);
  const conflictCases = openCases.filter(c => c.recordConflict);
  const socialCases = openCases.filter(c => getReputationalRisk(c).level === 'High');

  const segMap = {};
  openCases.forEach(c => { segMap[c.segment] = (segMap[c.segment] || 0) + c.amount; });
  const segList = Object.entries(segMap).sort((a, b) => b[1] - a[1]);
  const maxSeg = Math.max(1, ...segList.map(x => x[1]));

  const reasonMap = {};
  openCases.forEach(c => {
    if (!reasonMap[c.reason]) reasonMap[c.reason] = { cnt: 0, amt: 0 };
    reasonMap[c.reason].cnt++;
    reasonMap[c.reason].amt += c.amount;
  });
  const reasonList = Object.entries(reasonMap).sort((a, b) => b[1].amt - a[1].amt).slice(0, 6);
  const maxReasonAmt = Math.max(1, ...reasonList.map(x => x[1].amt));

  const thrGrid = [200, 300, 400, 500].map(lim => {
    const hit = openCases.filter(c => c.amount >= lim);
    return { lim, cnt: hit.length, amt: sumAmt(hit), isCur: state.l2Threshold === lim };
  });

  const topWatch = [...openCases].sort((a, b) => {
    const sa = (a.legalRisk === 'High' ? 100000 : 0) + (getReputationalRisk(a).level === 'High' ? 50000 : 0) + a.amount;
    const sb = (b.legalRisk === 'High' ? 100000 : 0) + (getReputationalRisk(b).level === 'High' ? 50000 : 0) + b.amount;
    return sb - sa;
  });

  return (
    <>
      <DashCommandBar showGranularity={false} />

      <div className="dash-kpi-5">
        <div className="card kpi"><div className="lbl">Open Financial Exposure</div><div className="val">{money(totalExp)}</div><div className="delta">{openCases.length} active disputes</div></div>
        <div className="card kpi"><div className="lbl">Legal Threat Exposure</div><div className="val" style={{ color: 'var(--bad)' }}>{money(sumAmt(legalCases))}</div><div className="delta">{legalCases.length} High Legal cases</div></div>
        <div className="card kpi"><div className="lbl">Above L2 Limit <span>(≥${state.l2Threshold})</span></div><div className="val" style={{ color: 'var(--escalation)' }}>{aboveThr.length}</div><div className="delta">{money(sumAmt(aboveThr))} auto-escalated</div></div>
        <div className="card kpi"><div className="lbl">Record Conflict Stake</div><div className="val" style={{ color: 'var(--warn)' }}>{money(sumAmt(conflictCases))}</div><div className="delta">{conflictCases.length} core-bank mismatch</div></div>
        <div className="card kpi"><div className="lbl">Social / Rep Risk Stake</div><div className="val">{money(sumAmt(socialCases))}</div><div className="delta">{socialCases.length} public-threat flags</div></div>
      </div>

      <div className="dash-split">
        <div className="card">
          <div className="card-h"><h3>Exposure by Dispute Reason</h3><span className="badge b-navy mono">{money(totalExp)}</span></div>
          <div className="card-b">
            <div className="eff-bars">
              {reasonList.map(([rsn, info]) => (
                <div key={rsn}>
                  <div className="eff-item-h"><span><b>{rsn}</b> <small style={{ color: 'var(--muted)' }}>({info.cnt} cases)</small></span><b className="mono">{money(info.amt)}</b></div>
                  <div className="eff-track"><div className="eff-fill" style={{ width: `${Math.round((info.amt / maxReasonAmt) * 100)}%`, background: 'var(--navy)' }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Segment &amp; L2 Threshold Sensitivity</h3><button type="button" className="btn sm" onClick={() => go('rules')}>Configure Rules →</button></div>
          <div className="card-b">
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>Exposure by Customer Segment</div>
            <div className="eff-bars" style={{ marginBottom: 14 }}>
              {segList.map(([seg, amt]) => (
                <div key={seg}>
                  <div className="eff-item-h"><span><b>{seg}</b></span><b className="mono">{money(amt)} ({Math.round((amt / Math.max(1, totalExp)) * 100)}%)</b></div>
                  <div className="eff-track"><div className="eff-fill" style={{ width: `${Math.round((amt / maxSeg) * 100)}%`, background: 'var(--amber)' }} /></div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>L2 Threshold Simulation ($200 – $500)</div>
            <div className="pulse-rows">
              {thrGrid.map(t => (
                <div className="pulse-row" key={t.lim} style={{ cursor: 'default', ...(t.isCur ? { borderColor: 'var(--navy)', background: '#EFF4FF' } : {}) }}>
                  <span><b>≥ ${t.lim}</b> {t.isCur && <span className="badge b-navy">Active</span>}</span>
                  <span className="mono"><b>{t.cnt}</b> L2 cases · {money(t.amt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="radar-head">
        <div>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>Exposure &amp; Legal Risk Ledger ({topWatch.length} Open Disputes)</h3>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Ranked by Legal / Reputational severity and dollar amount</span>
        </div>
      </div>

      <div className="radar-grid">
        {topWatch.map(c => {
          const rep = getReputationalRisk(c);
          const b = classifyBucket(c);
          return (
            <div
              key={c.id}
              className={`card radar-card ${b}`}
              role="button"
              tabIndex={0}
              onClick={() => go('workspace', c.id)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') go('workspace', c.id); }}
            >
              <div className="radar-meta">
                <span className="badge b-navy mono">{c.id}</span>
                <b className="mono" style={{ fontSize: 13, color: 'var(--ink)' }}>{money(c.amount)}</b>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>{c.rawId} · <span style={{ fontWeight: 500, color: 'var(--muted)' }}>{c.segment}</span></div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{c.reason}</div>
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {c.legalRisk === 'High'
                  ? <span className="badge b-bad">Legal: {c.legalTrigger ? c.legalTrigger.code : 'High'}</span>
                  : <span className="badge b-ok">Legal: Clear</span>}
                {rep.level === 'High' && <span className="badge b-bad">Social Risk</span>}
                {c.recordConflict && <span className="badge b-bad">Record Conflict</span>}
                <span className="badge b-slate">{effectiveQueue(c, state)}</span>
              </div>
              <div className="radar-foot">
                <SentimentBadge c={c} />
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--navy)' }}>Open Case →</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function DashboardCustomerCx() {
  const { state, go } = useNora();
  const rated = state.cases.filter(c => c.rating !== null);
  const avgCsat = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) + '★' : '4.2★';
  const satCount = rated.filter(c => c.rating >= 4).length;
  const unsatCount = rated.filter(c => c.rating <= 2).length;
  const v2Cases = state.cases.filter(c => c.version > 1);
  const awaiting = state.cases.filter(c => c.status === 'awaiting_customer');
  const closedOrHandback = state.cases.filter(c => c.status === 'crm_handback' || c.status === 'delivered' || c.status === 'closed');
  const totalAll = Math.max(1, state.cases.length);
  const sampleCase = state.cases[0] || { id: 'Portfolio', sentiment: 'Calm' };

  const sentAll = [
    { lbl: '1/3 · Calm', cnt: state.cases.filter(c => getSentiment(c).key === 'Calm').length, fill: '#047857' },
    { lbl: '2/3 · Frustrated', cnt: state.cases.filter(c => getSentiment(c).key === 'Frustrated').length, fill: '#f6a64c' },
    { lbl: '3/3 · Angry', cnt: state.cases.filter(c => getSentiment(c).key === 'Angry').length, fill: '#991B1B' }
  ];

  const chanBreakdown = ['Email', 'Web Form', 'Chat'].map(ch => {
    const sub = state.cases.filter(c => c.channel === ch);
    return { lbl: ch, cnt: sub.length, angry: sub.filter(c => getSentiment(c).key === 'Angry').length };
  });
  const langBreakdown = ['EN', 'ES'].map(lg => {
    const sub = state.cases.filter(c => c.lang === lg);
    return { lbl: lg === 'EN' ? 'English (EN)' : 'Español (ES)', cnt: sub.length, angry: sub.filter(c => getSentiment(c).key === 'Angry').length };
  });

  return (
    <>
      <DashCommandBar showGranularity={false} />

      <div className="dash-kpi-5">
        <div className="card kpi"><div className="lbl">Avg Closure CSAT</div><div className="val" style={{ color: 'var(--ok)' }}>{avgCsat}</div><div className="delta">{rated.length} live customer ratings</div></div>
        <div className="card kpi"><div className="lbl">Satisfied <span>(4–5★)</span></div><div className="val">{satCount}</div><div className="delta">Positive closure feedback</div></div>
        <div className="card kpi"><div className="lbl">Unsatisfactory <span>(≤2★)</span></div><div className="val" style={{ color: 'var(--bad)' }}>{unsatCount}</div><div className="delta">Flagged for CX review</div></div>
        <div className="card kpi"><div className="lbl">v2 Reopened <span>(Rejected)</span></div><div className="val" style={{ color: 'var(--warn)' }}>{v2Cases.length}</div><div className="delta">Escalated to human specialist</div></div>
        <div className="card kpi"><div className="lbl">Awaiting Customer</div><div className="val">{awaiting.length}</div><div className="delta">{state.timeoutDays}d policy timeout</div></div>
      </div>

      <div className="dash-perf-grid">
        <div className="card">
          <div className="card-h"><h3>Portfolio 3-Stage Sentiment</h3><span className="badge b-slate">{state.cases.length} Cases</span></div>
          <div className="card-b">
            <div className="sent-meter-list">
              {sentAll.map(s => (
                <div className="sent-meter-row" key={s.lbl}>
                  <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{s.lbl}</span>
                  <div className="sent-meter-track"><div className="sent-meter-fill" style={{ width: `${Math.round((s.cnt / totalAll) * 100)}%`, background: s.fill }} /></div>
                  <span className="mono" style={{ textAlign: 'right' }}><b>{s.cnt}</b> ({Math.round((s.cnt / totalAll) * 100)}%)</span>
                </div>
              ))}
            </div>
            <div className="csat-bars" style={{ marginTop: 14 }}>
              {[5, 4, 3, 2, 1].map(star => {
                const n = rated.filter(c => c.rating === star).length;
                return <div className="csat-col" key={star}><b>{n}</b><span>{star}★</span></div>;
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Channel &amp; Language Experience</h3><span className="badge b-blue">EN / ES</span></div>
          <div className="card-b">
            <div className="pulse-rows">
              {chanBreakdown.map(ch => (
                <div className="pulse-row" key={ch.lbl} style={{ cursor: 'default' }}>
                  <span><b>{ch.lbl}</b></span>
                  <span className="mono"><b>{ch.cnt}</b> cases · <span style={{ color: 'var(--bad)' }}>{ch.angry} Angry</span></span>
                </div>
              ))}
              {langBreakdown.map(lg => (
                <div className="pulse-row" key={lg.lbl} style={{ cursor: 'default' }}>
                  <span><b>{lg.lbl}</b></span>
                  <span className="mono"><b>{lg.cnt}</b> cases · <span style={{ color: 'var(--bad)' }}>{lg.angry} Angry</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Awaiting Customer &amp; v2 Rejections</h3><span className="badge b-warn">{awaiting.length + v2Cases.length} Active</span></div>
          <div className="card-b">
            <div className="div-feed">
              {[...v2Cases, ...awaiting, ...closedOrHandback].slice(0, 4).map(c => (
                <div
                  key={c.id}
                  className={`div-item ${c.version > 1 ? 'bad' : ''}`}
                  style={c.status === 'awaiting_customer' ? { borderLeftColor: 'var(--warn)' } : c.version === 1 ? { borderLeftColor: 'var(--ok)' } : undefined}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b className="mono">{c.id} · {c.rawId}</b>
                    {c.version > 1
                      ? <span className="badge b-warn">v2 Reopened</span>
                      : c.status === 'awaiting_customer'
                        ? <span className="badge b-warn">Missing Proof ({state.timeoutDays}d)</span>
                        : <span className="badge b-ok">{c.status}</span>}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>
                    {c.rating ? `Rated ${c.rating}★ · ` : ''}
                    {c.missingEvidence && c.missingEvidence.length ? `Needs: ${c.missingEvidence.join(', ')}` : (c.v2Summary || c.title)}
                  </div>
                  <div><button type="button" className="btn sm" onClick={() => go('workspace', c.id)}>Inspect Case →</button></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <SentimentHeatmap c={sampleCase} />
    </>
  );
}

export function Dashboard() {
  const { state } = useNora();
  if (state.dashMode === 'triage_ops') return <DashboardTriageOps />;
  if (state.dashMode === 'ai_quality') return <DashboardAiQuality />;
  if (state.dashMode === 'financial_risk') return <DashboardFinancialRisk />;
  if (state.dashMode === 'customer_cx') return <DashboardCustomerCx />;
  return <DashboardCommand />;
}
