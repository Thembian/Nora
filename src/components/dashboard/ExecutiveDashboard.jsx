import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Lock,
  Search,
  ShieldAlert,
  Star,
  TrendingUp
} from 'lucide-react';
import { classifyBucket, effectiveQueue, getActiveRuleset, getReputationalRisk } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

const LEDGER_TABS = [
  { id: 'all', label: 'All cases' },
  { id: 'L1', label: 'L1 queue' },
  { id: 'L2', label: 'L2 queue' },
  { id: 'handback', label: 'Handback' },
  { id: 'delivered', label: 'Delivered' }
];

const RS_STATUS = {
  approved_active: { label: 'Active', cls: 'b-ok' },
  pending_approval: { label: 'Pending L2', cls: 'b-amber' },
  draft: { label: 'Draft', cls: 'b-blue' },
  superseded: { label: 'Superseded', cls: 'b-slate' }
};

function DonutChart({ segments, centerTop, centerBottom, size = 148, stroke = 18 }) {
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const total = segments.reduce((s, x) => s + x.value, 0);
  let offset = 0;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EEF1F6" strokeWidth={stroke} />
        {total > 0 && segments.map(seg => {
          if (seg.value <= 0) return null;
          const dash = (seg.value / total) * circ;
          const el = (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          pointerEvents: 'none',
          padding: 12
        }}
      >
        <b className="mono" style={{ fontSize: 18, fontWeight: 700, color: '#01143F', lineHeight: 1.1 }}>
          {centerTop}
        </b>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: '#64748B', marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {centerBottom}
        </span>
      </div>
    </div>
  );
}

function GaugeRing({ pct, color, label, valueText, sub }) {
  const size = 96;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const dash = (clamped / 100) * circ;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF1F6" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeLinecap="round"
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <b className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#01143F' }}>{valueText}</b>
        </div>
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#01143F' }}>{label}</div>
      <div style={{ fontSize: 11, color: '#64748B', marginTop: -3 }}>{sub}</div>
    </div>
  );
}

export function ExecutiveDashboard() {
  const { state } = useNora();
  const [ledgerTab, setLedgerTab] = useState('all');
  const [ledgerQuery, setLedgerQuery] = useState('');

  const allCases = state.cases || [];
  const openCases = allCases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const activeReview = allCases.filter(c => c.status === 'open');
  const outboxCases = allCases.filter(c => c.status === 'crm_handback');
  const deliveredCases = allCases.filter(c => c.status === 'delivered' || c.status === 'closed');
  const awaitingCases = allCases.filter(c => c.status === 'awaiting_customer');

  const totalOpenAmt = openCases.reduce((s, c) => s + (c.amount || 0), 0);
  const totalDeliveredAmt = deliveredCases.reduce((s, c) => s + (c.amount || 0), 0);
  const legalHigh = openCases.filter(c => c.legalRisk === 'High');
  const repHigh = openCases.filter(c => getReputationalRisk(c).level === 'High');
  const slaSafe = activeReview.filter(c => c.slaMinsLeft > 30);
  const slaAtRisk = activeReview.filter(c => c.slaMinsLeft <= 30);
  const slaHealthPct = activeReview.length ? Math.round((slaSafe.length / activeReview.length) * 100) : 100;

  const rated = allCases.filter(c => c.rating);
  const avgCsatNum = rated.length ? rated.reduce((s, c) => s + c.rating, 0) / rated.length : 0;
  const avgCsat = rated.length ? avgCsatNum.toFixed(1) : '—';
  const csatPct = rated.length ? Math.round((avgCsatNum / 5) * 100) : 0;

  const activeRs = getActiveRuleset(state);
  const rulesets = Array.isArray(state.rulesets) ? state.rulesets : [];
  const pendingApprovals = rulesets.filter(r => r.status === 'pending_approval').length;
  const feedbackCount = allCases.reduce((s, c) => s + (Array.isArray(c.feedback) ? c.feedback.length : 0), 0);

  const l1Open = activeReview.filter(c => effectiveQueue(c, state) === 'L1').length;
  const l2Open = activeReview.filter(c => effectiveQueue(c, state) === 'L2').length;

  const bucketSegments = [
    { label: 'Urgent', color: '#DC2626', list: openCases.filter(c => classifyBucket(c) === 'red') },
    { label: 'Review', color: '#FFAB4C', list: openCases.filter(c => classifyBucket(c) === 'amber') },
    { label: 'Easy', color: '#059669', list: openCases.filter(c => classifyBucket(c) === 'green') }
  ].map(b => ({
    ...b,
    count: b.list.length,
    value: b.list.reduce((s, c) => s + (c.amount || 0), 0)
  }));

  const stageBars = [
    { label: 'L1 Analyst Review', count: l1Open, color: '#022169' },
    { label: 'L2 Manager Review', count: l2Open, color: '#FFAB4C' },
    { label: 'Awaiting Proof', count: awaitingCases.length, color: '#D97706' },
    { label: 'CRM Outbox', count: outboxCases.length, color: '#2F4FA3' },
    { label: 'Delivered / Closed', count: deliveredCases.length, color: '#059669' }
  ];
  const maxStage = Math.max(1, ...stageBars.map(s => s.count));

  const categoryRows = useMemo(() => {
    const map = new Map();
    for (const c of allCases) {
      const key = c.cardType || c.segment || 'Unspecified';
      if (!map.has(key)) map.set(key, { category: key, count: 0, openValue: 0, legalHigh: 0, v2: 0 });
      const row = map.get(key);
      row.count += 1;
      if (c.status === 'open' || c.status === 'awaiting_customer') row.openValue += (c.amount || 0);
      if (c.legalRisk === 'High') row.legalHigh += 1;
      if (c.version > 1) row.v2 += 1;
    }
    return [...map.values()].sort((a, b) => b.openValue - a.openValue || b.count - a.count);
  }, [allCases]);
  const maxCatVal = Math.max(1, ...categoryRows.map(r => r.openValue));

  const filteredLedger = useMemo(() => {
    const q = ledgerQuery.trim().toLowerCase();
    return allCases.filter(c => {
      const queue = effectiveQueue(c, state);
      if (ledgerTab === 'L1' && queue !== 'L1') return false;
      if (ledgerTab === 'L2' && queue !== 'L2') return false;
      if (ledgerTab === 'handback' && c.status !== 'crm_handback') return false;
      if (ledgerTab === 'delivered' && c.status !== 'delivered' && c.status !== 'closed') return false;
      if (q) {
        const hay = `${c.id} ${c.rawId || ''} ${c.title || ''} ${c.cardType || c.segment || ''} ${c.channel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allCases, ledgerTab, ledgerQuery, state]);

  const cellBase = { padding: '10px 14px', borderBottom: '1px solid #EEF1F6', fontSize: 12.5, verticalAlign: 'middle' };
  const thBase = { padding: '9px 14px', borderBottom: '1px solid #E2E6F0', background: '#F8FAFC', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#475569', textAlign: 'left', whiteSpace: 'nowrap' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Executive Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <small style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
            EXECUTIVE MANAGEMENT · LIVE WORKSPACE DATA
          </small>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading, var(--font))', fontSize: 32, fontWeight: 600, letterSpacing: '-0.025em', color: '#01143F' }}>
            Executive dashboard<span style={{ color: '#FFAB4C' }}>.</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#5B677A' }}>
            Live dispute exposure, SLA health, workload charts, and full case ledger from imported data.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge b-amber">In development</span>
          <span className="badge b-slate" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Lock size={11} aria-hidden="true" />
            Read-only
          </span>
        </div>
      </div>

      {/* Row 1: 4 Visual KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
        <section style={{ padding: 20, borderRadius: 16, background: 'linear-gradient(135deg, #01143F 0%, #022169 70%, #0E348C 100%)', color: '#FFFFFF', border: '1px solid #0A2558', boxShadow: '0 10px 24px -14px rgba(1,20,63,0.45)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#C7D6F5' }}>Open Exposure</span>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(255,171,76,0.18)', display: 'grid', placeItems: 'center' }}>
              <TrendingUp size={16} color="#FFAB4C" aria-hidden="true" />
            </span>
          </div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700, marginTop: 10 }}>{money(totalOpenAmt)}</div>
          <div style={{ fontSize: 12, color: '#C7D6F5', marginTop: 6 }}>{openCases.length} open · {money(totalDeliveredAmt)} delivered</div>
        </section>

        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', boxShadow: '0 4px 14px -10px rgba(1,20,63,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B' }}>High Risk Cases</span>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: '#FEF2F2', display: 'grid', placeItems: 'center' }}>
              <ShieldAlert size={16} color="#DC2626" aria-hidden="true" />
            </span>
          </div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700, color: '#01143F', marginTop: 10 }}>{legalHigh.length}</div>
          <div style={{ fontSize: 12, color: '#5B677A', marginTop: 6 }}>{repHigh.length} high reputational · {slaAtRisk.length} SLA ≤30m</div>
        </section>

        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', boxShadow: '0 4px 14px -10px rgba(1,20,63,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B' }}>Total Imported</span>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: '#EFF4FF', display: 'grid', placeItems: 'center' }}>
              <Activity size={16} color="#022169" aria-hidden="true" />
            </span>
          </div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700, color: '#01143F', marginTop: 10 }}>{allCases.length}</div>
          <div style={{ fontSize: 12, color: '#5B677A', marginTop: 6 }}>{l1Open} L1 · {l2Open} L2 · {deliveredCases.length} closed</div>
        </section>

        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', boxShadow: '0 4px 14px -10px rgba(1,20,63,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B' }}>CRM CSAT Score</span>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: '#FFF8EB', display: 'grid', placeItems: 'center' }}>
              <Star size={16} fill="#FFAB4C" color="#FFAB4C" aria-hidden="true" />
            </span>
          </div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700, color: '#01143F', marginTop: 10 }}>
            {avgCsat === '—' ? '—' : `${avgCsat} / 5`}
          </div>
          <div style={{ fontSize: 12, color: '#5B677A', marginTop: 6 }}>{rated.length} CRM-rated disputes</div>
        </section>
      </div>

      {/* Row 2: 3 Live Visual Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.1fr 0.9fr', gap: 14 }}>
        {/* Donut: Exposure by Priority */}
        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#01143F' }}>Exposure by priority</h3>
            <span className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{openCases.length} open</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <DonutChart
              segments={bucketSegments}
              centerTop={openCases.length}
              centerBottom="Open cases"
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minWidth: 130 }}>
              {bucketSegments.map(seg => (
                <div key={seg.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                    <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: seg.color }} />
                    {seg.label}
                  </span>
                  <div style={{ textAlign: 'right' }}>
                    <b className="mono" style={{ display: 'block', fontSize: 12.5, color: '#01143F' }}>{money(seg.value)}</b>
                    <span className="mono" style={{ fontSize: 11, color: '#64748B' }}>{seg.count} cases</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Horizontal Bar Chart: Stage Distribution */}
        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#01143F' }}>Cases by workflow stage</h3>
            <span className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{allCases.length} total</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {stageBars.map(bar => (
              <div key={bar.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: '#334155', fontWeight: 600 }}>{bar.label}</span>
                  <b className="mono" style={{ color: '#01143F' }}>{bar.count}</b>
                </div>
                <div style={{ height: 9, borderRadius: 999, background: '#EEF1F6', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.round((bar.count / maxStage) * 100)}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: bar.color,
                      transition: 'width 260ms ease'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Radial Gauges: SLA Health & CSAT */}
        <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#01143F' }}>Service health</h3>
            <Clock size={14} color="#64748B" aria-hidden="true" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center', flex: 1 }}>
            <GaugeRing
              pct={slaHealthPct}
              color={slaHealthPct >= 75 ? '#059669' : slaHealthPct >= 45 ? '#FFAB4C' : '#DC2626'}
              valueText={`${slaHealthPct}%`}
              label="SLA healthy"
              sub={`${slaSafe.length}/${activeReview.length || 0} >30m`}
            />
            <GaugeRing
              pct={csatPct}
              color="#FFAB4C"
              valueText={avgCsat === '—' ? '—' : avgCsat}
              label="CRM CSAT"
              sub={`${rated.length} rated`}
            />
          </div>
        </section>
      </div>

      {/* Row 3: Exposure by Product / Category Bar Chart */}
      <section style={{ padding: 20, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E2E6F0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#01143F' }}>Open exposure by product / category</h3>
          <span className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{categoryRows.length} categories</span>
        </div>
        {categoryRows.length === 0 ? (
          <div style={{ fontSize: 13, color: '#5B677A' }}>Import disputes in L1 or L2 to populate category exposure bars.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            {categoryRows.map(row => (
              <div key={row.category} style={{ padding: 14, borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E6F0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <b style={{ fontSize: 13, color: '#01143F' }}>{row.category}</b>
                  <b className="mono" style={{ fontSize: 13, color: '#022169' }}>{money(row.openValue)}</b>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round((row.openValue / maxCatVal) * 100)}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #022169 0%, #2F4FA3 100%)' }} />
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: '#5B677A' }}>
                  <span><b className="mono" style={{ color: '#01143F' }}>{row.count}</b> cases</span>
                  <span><b className="mono" style={{ color: row.legalHigh ? '#B91C1C' : '#01143F' }}>{row.legalHigh}</b> legal</span>
                  <span><b className="mono" style={{ color: '#01143F' }}>{row.v2}</b> v2</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Row 4: Full Case Ledger */}
      <section style={{ background: '#FFFFFF', border: '1px solid #E2E6F0', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E6F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <h3 style={{ margin: '0 10px 0 0', fontSize: 14.5, fontWeight: 700, color: '#01143F' }}>Full case ledger</h3>
            {LEDGER_TABS.map(tab => {
              const active = ledgerTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerTab(tab.id)}
                  style={{
                    height: 28,
                    padding: '0 10px',
                    borderRadius: 7,
                    border: active ? '1px solid #022169' : '1px solid #E2E6F0',
                    background: active ? '#EFF4FF' : '#FFFFFF',
                    color: active ? '#022169' : '#475569',
                    fontSize: 12,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 10px', border: '1px solid #CBD5E1', borderRadius: 8, background: '#FFFFFF' }}>
            <Search size={13} color="#64748B" aria-hidden="true" />
            <input
              type="text"
              value={ledgerQuery}
              onChange={e => setLedgerQuery(e.target.value)}
              placeholder="Filter ID, CRM ref, category…"
              style={{ border: 0, outline: 0, fontSize: 12, color: '#0F172A', width: 190, background: 'transparent' }}
            />
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: '#5B677A' }}>
            {allCases.length === 0
              ? 'No disputes imported yet. Import cases in L1 or L2 to populate this live dashboard.'
              : 'No disputes match the selected filter.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', maxHeight: 400 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 960 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                <tr>
                  <th style={thBase}>Case ID</th>
                  <th style={thBase}>CRM Ref</th>
                  <th style={thBase}>Category</th>
                  <th style={thBase}>Channel / Lang</th>
                  <th style={thBase}>Queue</th>
                  <th style={thBase}>L1 Checks</th>
                  <th style={thBase}>Risk</th>
                  <th style={thBase}>SLA</th>
                  <th style={thBase}>CRM CSAT</th>
                  <th style={thBase}>Status</th>
                  <th style={{ ...thBase, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredLedger.map(c => {
                  const queue = effectiveQueue(c, state);
                  const checkCount = (c.l1Review?.checks || c._l1Checks || []).length;
                  const repLevel = getReputationalRisk(c).level;
                  const riskLabel = c.legalRisk === 'High'
                    ? 'Legal High'
                    : repLevel === 'High'
                      ? 'Rep High'
                      : classifyBucket(c).toUpperCase();
                  return (
                    <tr key={c.id}>
                      <td style={cellBase}>
                        <b className="mono" style={{ color: '#01143F' }}>{c.id}</b>
                        <div style={{ fontSize: 11.5, color: '#64748B', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                      </td>
                      <td className="mono" style={{ ...cellBase, color: '#475569' }}>{c.rawId || '—'}</td>
                      <td style={{ ...cellBase, color: '#334155' }}>{c.cardType || c.segment}</td>
                      <td style={{ ...cellBase, color: '#475569' }}>{c.channel} · {c.lang}</td>
                      <td style={{ ...cellBase, fontWeight: 600, color: queue === 'L2' ? '#92400E' : '#022169' }}>{queue}</td>
                      <td className="mono" style={{ ...cellBase, color: checkCount >= 5 ? '#047857' : '#64748B' }}>{c.l1Reviewed ? `${checkCount}/5` : '—'}</td>
                      <td style={{ ...cellBase, fontWeight: 600, color: c.legalRisk === 'High' ? '#B91C1C' : repLevel === 'High' ? '#B45309' : '#475569' }}>{riskLabel}</td>
                      <td className="mono" style={{ ...cellBase, color: c.status === 'open' && c.slaMinsLeft <= 30 ? '#B91C1C' : '#475569' }}>
                        {c.status === 'awaiting_customer' ? 'Paused' : c.status === 'open' ? `${c.slaMinsLeft}m` : '—'}
                      </td>
                      <td className="mono" style={{ ...cellBase, color: '#0F172A' }}>
                        {c.rating ? `${c.rating}/5` : 'Pending'}
                      </td>
                      <td style={{ ...cellBase, color: '#475569', textTransform: 'capitalize' }}>
                        {c.status.replace(/_/g, ' ')}
                      </td>
                      <td className="mono" style={{ ...cellBase, textAlign: 'right', fontWeight: 700, color: '#01143F' }}>
                        {money(c.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Governance Footer Strip */}
      <section style={{ background: '#FFFFFF', border: '1px solid #E2E6F0', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <CheckCircle2 size={15} color="#059669" aria-hidden="true" />
          <b style={{ fontSize: 13, color: '#01143F' }}>Rulesets:</b>
          {rulesets.map(rs => {
            const meta = RS_STATUS[rs.status] || RS_STATUS.superseded;
            return (
              <span key={rs.id} className={`badge ${meta.cls}`}>
                {rs.id} · {meta.label}
              </span>
            );
          })}
          {pendingApprovals > 0 && (
            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: '#B45309' }}>
              ({pendingApprovals} awaiting L2 approval)
            </span>
          )}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#475569' }}>
          <span>Operator feedback log: <b className="mono" style={{ color: '#01143F' }}>{feedbackCount}</b></span>
          <span className="badge b-amber">Planned</span>
        </div>
      </section>
    </div>
  );
}
