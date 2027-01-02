import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Loader2, ShieldCheck } from 'lucide-react';
import {
  classifyBucket,
  effectiveQueue,
  evalRule,
  getSentiment
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import { useExposureHero } from './useExposureHero.js';

export function Dashboard() {
  const { state, patchState, go, importSampleDisputes } = useNora();
  const heroCanvasRef = useRef(null);
  useExposureHero(heroCanvasRef);

  const [syncStage, setSyncStage] = useState(0); // 0=idle, 1=connect, 2=fetch, 3=sort
  const [syncCount, setSyncCount] = useState(0);
  const syncTimersRef = useRef([]);

  useEffect(() => () => {
    syncTimersRef.current.forEach(clearTimeout);
    syncTimersRef.current = [];
  }, []);

  const syncTarget = state.role === 'L2' ? 5 : 10;

  const handleImportClick = () => {
    if (syncStage !== 0) return;
    const mode = state.role === 'L2' ? 'l2_rules' : 'l1_all';
    const target = mode === 'l2_rules' ? 5 : 10;
    syncTimersRef.current.forEach(clearTimeout);
    syncTimersRef.current = [];

    setSyncStage(1);
    setSyncCount(0);

    const schedule = (fn, ms) => {
      syncTimersRef.current.push(setTimeout(fn, ms));
    };

    schedule(() => setSyncStage(2), 650);
    for (let i = 1; i <= target; i++) {
      schedule(() => setSyncCount(i), 650 + Math.round((i / target) * 780));
    }
    schedule(() => setSyncStage(3), 1520);
    schedule(() => {
      importSampleDisputes(mode);
      setSyncStage(0);
      setSyncCount(0);
    }, 2200);
  };

  const cases = state.role === 'L2'
    ? state.cases.filter(c => effectiveQueue(c, state) === 'L2')
    : state.role === 'L1'
      ? state.cases.filter(c => !(c.directL2 || (c.manualQueue === 'L2' && !c.l1Reviewed)))
      : state.cases;
  const openCases = cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer');
  const openCount = openCases.length;
  const openExposure = openCases.reduce((s, c) => s + c.amount, 0);

  const reviewCases = cases.filter(c => c.status === 'open');
  const awaitingCases = cases.filter(c => c.status === 'awaiting_customer');
  const outboxCases = cases.filter(c => c.status === 'crm_handback');
  const deliveredCases = cases.filter(c => c.status === 'delivered' || c.status === 'closed');
  const exceptionCases = cases.filter(c => c.status === 'tech_exception');

  const l1Count = reviewCases.filter(c => effectiveQueue(c, state) === 'L1').length;
  const l2Count = reviewCases.filter(c => effectiveQueue(c, state) === 'L2').length;
  const urgentSlaCount = reviewCases.filter(c => c.slaMinsLeft <= 30).length;
  const v2Count = cases.filter(c => c.version > 1).length;

  const bCounts = {
    red: openCases.filter(c => classifyBucket(c) === 'red'),
    amber: openCases.filter(c => classifyBucket(c) === 'amber'),
    green: openCases.filter(c => classifyBucket(c) === 'green')
  };
  const bAmt = k => bCounts[k].reduce((s, c) => s + c.amount, 0);

  const pipelineTotal = Math.max(1, cases.length);
  const pipelineStages = [
    {
      step: 'Step 11',
      label: 'Human review',
      sub: `${l1Count} L1 · ${l2Count} L2`,
      cnt: reviewCases.length,
      col: 'var(--navy-700, #022169)',
      onClick: () => {
        patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'all' });
        go('queue');
      }
    },
    {
      step: 'Step 15',
      label: 'Awaiting evidence',
      sub: `Paused (${state.timeoutDays}d window)`,
      cnt: awaitingCases.length,
      col: 'var(--orange-500, #FFAB4C)',
      onClick: () => {
        patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'awaiting' });
        go('queue');
      }
    },
    {
      step: 'Step 12',
      label: 'Outbox queued',
      sub: 'Approved for CRM pickup',
      cnt: outboxCases.length,
      col: 'var(--navy-500, #2F4FA3)',
      onClick: () => go('handback')
    },
    {
      step: 'Steps 13–14',
      label: 'Delivered / closed',
      sub: 'Official status in CRM',
      cnt: deliveredCases.length,
      col: 'var(--ok, #047857)',
      onClick: () => go('handback')
    }
  ];

  const radarTab = state.dashRadarTab || 'urgent';
  const radarPool = openCases.filter(c => {
    if (radarTab === 'urgent') return classifyBucket(c) === 'red';
    if (radarTab === 'awaiting') return c.status === 'awaiting_customer';
    if (radarTab === 'v2') return c.version > 1;
    return c.uc || classifyBucket(c) === 'red';
  });

  return (
    <div className="lunar-dash">
      <div className="lunar-intro">
        <div>
          <small className="lunar-eyebrow">OPERATIONS OVERVIEW</small>
          <h2 className="lunar-h1">Live operations<span className="lunar-dot">.</span></h2>
          <p className="lunar-sub">
            {openCount} active disputes · {urgentSlaCount} SLA at risk (≤30m) · {outboxCases.length} ready for CRM outbox
          </p>
        </div>

        <div className="lunar-intro-actions" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {(state.role === 'L1' || state.role === 'L2') && (
            <button
              type="button"
              className="btn pri"
              disabled={syncStage !== 0}
              onClick={handleImportClick}
              title={
                state.role === 'L2'
                  ? 'Import sample disputes assigned directly to L2 by routing rules'
                  : 'Import 10 sample disputes into your queue'
              }
            >
              {syncStage !== 0 ? (
                <Loader2 size={14} strokeWidth={2} className="nora-sync-spin" aria-hidden="true" />
              ) : (
                <Download size={14} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{syncStage !== 0 ? 'Syncing…' : 'Import disputes'}</span>
            </button>
          )}

          <button
            type="button"
            className="btn amb"
            onClick={() => {
              patchState({ qBucket: 'red', qConsoleTab: 'todo', qFilter: 'all' });
              go('queue');
            }}
          >
            Urgent queue ↗
          </button>
        </div>
      </div>

      <div className="lunar-grid">
        {syncStage !== 0 && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1200,
              display: 'grid',
              placeItems: 'center',
              padding: 20,
              background: 'rgba(1, 14, 42, 0.48)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)'
            }}
          >
            <div
              className="nora-sync-card"
              style={{
                width: '100%',
                maxWidth: 420,
                borderRadius: 16,
                background: '#FFFFFF',
                border: '1px solid #C5CFE0',
                boxShadow: '0 24px 60px rgba(1, 20, 63, 0.30)',
                overflow: 'hidden'
              }}
            >
              <div style={{ padding: '16px 20px', background: '#01143F', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ShieldCheck size={18} color="#FFAB4C" aria-hidden="true" />
                  <b style={{ color: '#FFFFFF', fontSize: 15, fontWeight: 600 }}>CRM Secure Sync</b>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#C7D6F5', background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: 999 }}>
                  Read-only · Sample data
                </span>
              </div>

              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: '#01143F' }}>
                    {syncStage === 1
                      ? 'Connecting to Northbridge CRM…'
                      : syncStage === 2
                        ? 'Pulling dispute references…'
                        : 'Preparing queue & sorting priority…'}
                  </span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#022169' }}>
                    {syncStage === 1 ? '0' : syncCount} / {syncTarget}
                  </span>
                </div>

                <div style={{ height: 6, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${syncStage === 1 ? 18 : syncStage === 2 ? Math.max(24, Math.round((syncCount / syncTarget) * 85)) : 100}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: syncStage === 3 ? '#059669' : '#FFAB4C',
                      transition: 'width 180ms ease, background 180ms ease'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
                  {[
                    [1, 'Authenticated read-only CRM handshake'],
                    [2, `Fetched ${syncStage >= 2 ? `${syncCount} of ${syncTarget}` : syncTarget} ${state.role === 'L2' ? 'L2-assigned' : 'pending'} disputes`],
                    [3, 'Applied routing rules & sorted Red first']
                  ].map(([stepNum, label]) => {
                    const done = syncStage > stepNum || (syncStage === 3 && stepNum === 3);
                    const active = syncStage === stepNum && !done;
                    return (
                      <div key={stepNum} style={{ display: 'flex', alignItems: 'center', gap: 8, color: done ? '#047857' : active ? '#01143F' : '#94A3B8', fontWeight: active || done ? 600 : 400 }}>
                        {done ? (
                          <CheckCircle2 size={14} color="#059669" aria-hidden="true" />
                        ) : active ? (
                          <Loader2 size={14} className="nora-sync-spin" color="#022169" aria-hidden="true" />
                        ) : (
                          <span style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #CBD5E1', display: 'inline-block' }} aria-hidden="true" />
                        )}
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Row 1: 4 Live KPIs */}
        <section className="lunar-card lunar-hero">
          <svg
            className="lunar-hero-bg"
            viewBox="0 0 680 220"
            fill="none"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="heroBg" x1="0" y1="0" x2="680" y2="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#022169" />
                <stop offset="56%" stopColor="#011746" />
                <stop offset="100%" stopColor="#011033" />
              </linearGradient>
              <radialGradient id="heroNavyGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(565 24) rotate(135) scale(340 240)">
                <stop offset="0%" stopColor="#4A6FD1" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#2F4FA3" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#01143F" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heroAmberGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(610 212) rotate(-145) scale(220 140)">
                <stop offset="0%" stopColor="#FFAB4C" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#FFAB4C" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="heroWaveFill" x1="360" y1="120" x2="680" y2="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#9AACE0" stopOpacity="0" />
                <stop offset="55%" stopColor="#9AACE0" stopOpacity="0.075" />
                <stop offset="100%" stopColor="#9AACE0" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="heroWave1" x1="340" y1="160" x2="680" y2="70" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#9AACE0" stopOpacity="0" />
                <stop offset="45%" stopColor="#9AACE0" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#E3E8F6" stopOpacity="0.14" />
              </linearGradient>
              <linearGradient id="heroWave2" x1="380" y1="190" x2="680" y2="118" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFAB4C" stopOpacity="0" />
                <stop offset="52%" stopColor="#FFAB4C" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#FFCB8F" stopOpacity="0.10" />
              </linearGradient>
              <linearGradient id="heroArcFade" x1="420" y1="0" x2="680" y2="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
                <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <pattern id="heroDots" width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="#C7D6F5" fillOpacity="0.22" />
              </pattern>
              <radialGradient id="heroDotMaskGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(560 95) scale(210 150)">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
              <mask id="heroDotMask">
                <rect width="680" height="220" fill="url(#heroDotMaskGrad)" />
              </mask>
            </defs>

            <rect width="680" height="220" fill="url(#heroBg)" />
            <rect width="680" height="220" fill="url(#heroNavyGlow)" />
            <rect width="680" height="220" fill="url(#heroAmberGlow)" />
            <rect x="330" y="0" width="350" height="220" fill="url(#heroDots)" mask="url(#heroDotMask)" />

            <g stroke="url(#heroArcFade)" strokeWidth="1">
              <circle cx="628" cy="12" r="118" />
              <circle cx="628" cy="12" r="176" strokeOpacity="0.7" />
              <circle cx="628" cy="12" r="236" strokeOpacity="0.45" />
              <circle cx="628" cy="12" r="296" strokeOpacity="0.25" />
            </g>

            <g stroke="#E3E8F6" strokeOpacity="0.14" strokeWidth="1">
              <path d="M452 108h10M457 103v10" />
              <path d="M598 156h8M602 152v8" />
            </g>

            <path d="M330 220 C405 188, 458 176, 518 144 C578 112, 622 92, 680 76 L680 220 Z" fill="url(#heroWaveFill)" />
            <path d="M330 220 C405 188, 458 176, 518 144 C578 112, 622 92, 680 76" stroke="url(#heroWave1)" strokeWidth="1.25" />
            <path d="M372 220 C438 196, 488 190, 542 168 C596 146, 636 130, 680 120" stroke="url(#heroWave2)" strokeWidth="1.1" />

            <circle cx="518" cy="144" r="2.75" fill="#E3E8F6" fillOpacity="0.78" />
            <circle cx="614" cy="140" r="2.5" fill="#FFCB8F" fillOpacity="0.88" />
          </svg>
          <canvas ref={heroCanvasRef} className="lunar-hero-bg" aria-hidden="true" />
          <div className="lunar-between">
            <small>TOTAL OPEN EXPOSURE</small>
          </div>
          <div className="lunar-big mono">{money(openExposure)}</div>
          <small>{openCount} open disputes · {v2Count} reopened (v2)</small>
          <button
            type="button"
            className="lunar-hero-link"
            onClick={() => {
              patchState({ qBucket: 'red', qConsoleTab: 'todo', qFilter: 'all' });
              go('queue');
            }}
          >
            {bCounts.red.length} urgent cases require attention ↗
          </button>
        </section>

        <section
          className="lunar-card lunar-metric lunar-metric-click"
          role="button"
          tabIndex={0}
          onClick={() => {
            patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'all' });
            go('queue');
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'all' });
              go('queue');
            }
          }}
        >
          <div className="lunar-between">
            <small>Needs review</small>
            <span className={`lunar-dot-chip ${urgentSlaCount ? 'bad' : 'ok'}`} aria-hidden="true" />
          </div>
          <strong className={urgentSlaCount ? 'lunar-red mono' : 'mono'}>
            {String(reviewCases.length).padStart(2, '0')}
          </strong>
          <small>{l1Count} L1 · {l2Count} L2 · {urgentSlaCount} SLA ≤30m</small>
        </section>

        <section
          className="lunar-card lunar-metric lunar-metric-click"
          role="button"
          tabIndex={0}
          onClick={() => {
            patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'awaiting' });
            go('queue');
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'awaiting' });
              go('queue');
            }
          }}
        >
          <div className="lunar-between">
            <small>Awaiting evidence</small>
            <span className="lunar-pill">Step 15</span>
          </div>
          <strong className="mono">
            {String(awaitingCases.length).padStart(2, '0')}
          </strong>
          <small>{state.timeoutDays}d customer reply window</small>
        </section>

        <section
          className="lunar-card lunar-metric lunar-metric-click"
          role="button"
          tabIndex={0}
          onClick={() => go('handback')}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') go('handback'); }}
        >
          <div className="lunar-between">
            <small>CRM outbox</small>
            <span className="lunar-pill lunar-pill-ok">Step 12</span>
          </div>
          <strong className="mono">
            {String(outboxCases.length).padStart(2, '0')}
          </strong>
          <small>{deliveredCases.length} delivered by CRM</small>
        </section>

        {/* Row 2: Reimagined Case Pipeline (4-stage flow) + Queue Health (exposure share) */}
        <section
          className="lunar-card lunar-wide"
          style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h3 className="lunar-h2" style={{ margin: 0 }}>Case pipeline</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
                Live workflow progression from review to CRM close
              </p>
            </div>
            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: '#475569', paddingTop: 2 }}>
              {cases.length} total
            </span>
          </div>

          {/* 4-column clickable horizontal stage cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 10,
              flex: 1
            }}
          >
            {pipelineStages.map(st => {
              const pct = Math.round((st.cnt / pipelineTotal) * 100);
              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={st.onClick}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '14px 14px 12px',
                    borderRadius: 'var(--radius-control, 9px)',
                    border: '1px solid #E2E6F0',
                    background: '#FAFBFE',
                    textAlign: 'left',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B', letterSpacing: '0.02em' }}>
                      {st.step}
                    </span>
                    <span className="mono" style={{ fontSize: 11, fontWeight: 600, color: '#475569' }}>
                      {pct}%
                    </span>
                  </div>

                  <div>
                    <strong
                      className="mono"
                      style={{
                        display: 'block',
                        fontSize: 30,
                        fontWeight: 700,
                        letterSpacing: '-0.04em',
                        lineHeight: 1.05,
                        color: '#01143F'
                      }}
                    >
                      {st.cnt}
                    </strong>
                    <b style={{ display: 'block', marginTop: 6, fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                      {st.label}
                    </b>
                    <small style={{ display: 'block', marginTop: 2, fontSize: 12, color: '#64748B' }}>
                      {st.sub}
                    </small>
                  </div>

                  <span
                    aria-hidden="true"
                    style={{
                      display: 'block',
                      height: 3,
                      width: '100%',
                      borderRadius: 999,
                      background: st.col
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Single proportional progress bar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              aria-label="Case pipeline proportional distribution"
              style={{
                display: 'flex',
                height: 6,
                gap: 3,
                borderRadius: 999,
                overflow: 'hidden',
                background: '#EEF1F6'
              }}
            >
              {pipelineStages.map(st => (
                <span
                  key={st.label}
                  title={`${st.label}: ${st.cnt}`}
                  style={{ flex: Math.max(0.25, st.cnt), background: st.col, display: 'block', borderRadius: 999 }}
                />
              ))}
            </div>

            {exceptionCases.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  patchState({ qConsoleTab: 'todo', qBucket: 'all', qFilter: 'all' });
                  go('queue');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 12px',
                  border: '1px solid #FDE68A',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#FFFBEB',
                  color: '#92400E',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <span>
                  <b className="mono">{exceptionCases.length}</b> exception case{exceptionCases.length === 1 ? '' : 's'} held for human review
                </span>
                <span style={{ fontWeight: 600 }}>Open queue →</span>
              </button>
            )}
          </div>
        </section>

        <section
          className="lunar-card lunar-side"
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h3 className="lunar-h2" style={{ margin: 0 }}>Queue health</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
                Open exposure by priority bucket
              </p>
            </div>
            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: '#01143F', paddingTop: 2 }}>
              {money(openExposure)}
            </span>
          </div>

          <div
            style={{
              border: '1px solid #E2E6F0',
              borderRadius: 'var(--radius-control, 9px)',
              overflow: 'hidden',
              background: '#FFFFFF',
              flex: 1,
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {[
              { key: 'red', label: 'Urgent', cnt: bCounts.red.length, amt: bAmt('red'), color: '#DC2626' },
              { key: 'amber', label: 'Review', cnt: bCounts.amber.length, amt: bAmt('amber'), color: '#D97706' },
              { key: 'green', label: 'Easy', cnt: bCounts.green.length, amt: bAmt('green'), color: '#059669' }
            ].map((row, idx) => {
              const share = openExposure > 0 ? Math.round((row.amt / openExposure) * 100) : 0;
              return (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => {
                    patchState({ qBucket: row.key, qConsoleTab: 'todo' });
                    go('queue');
                  }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '14px 16px',
                    border: 0,
                    borderBottom: idx < 2 ? '1px solid #EEF1F6' : '0',
                    background: '#FFFFFF',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>
                      <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: row.color }} />
                      {row.label}
                      <span className="mono" style={{ fontSize: 12, fontWeight: 500, color: '#64748B' }}>
                        {row.cnt} {row.cnt === 1 ? 'case' : 'cases'}
                      </span>
                    </span>
                    <span className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: '#01143F' }}>
                      {money(row.amt)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 5, borderRadius: 999, background: '#EEF1F6', overflow: 'hidden' }}>
                      <i style={{ display: 'block', height: '100%', width: `${share}%`, borderRadius: 999, background: row.color }} />
                    </div>
                    <span className="mono" style={{ width: 32, textAlign: 'right', fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
                      {share}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              color: '#64748B'
            }}
          >
            <span><b className="mono" style={{ color: '#01143F' }}>{openCount}</b> open disputes</span>
            <span>Routing · Step 09</span>
          </div>
        </section>

        {/* Row 3: Reimagined Requires Attention — crisp hairline list, zero orphan cards or pill soup */}
        <section
          className="lunar-card lunar-full"
          id="queue"
          style={{ padding: 0, overflow: 'hidden' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              flexWrap: 'wrap',
              padding: '18px 22px',
              borderBottom: '1px solid #EEF1F6'
            }}
          >
            <div>
              <h3 className="lunar-h2" style={{ margin: 0 }}>Requires attention</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
                Prioritized disputes ready for human review (Step 11)
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter attention queue"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 3,
                borderRadius: 'var(--radius-control, 9px)',
                background: '#EEF1F6',
                border: '1px solid #E2E6F0'
              }}
            >
              {[
                ['urgent', 'Urgent', bCounts.red.length],
                ['awaiting', 'Awaiting info', awaitingCases.length],
                ['v2', 'Reopened', v2Count],
                ['all', 'All priority', null]
              ].map(([key, label, cnt]) => {
                const active = radarTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => patchState({ dashRadarTab: key })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 11px',
                      border: 0,
                      borderRadius: 7,
                      background: active ? '#FFFFFF' : 'transparent',
                      color: active ? '#01143F' : '#5B677A',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 3px rgba(1, 20, 63, 0.08)' : 'none'
                    }}
                  >
                    <span>{label}</span>
                    {cnt !== null && (
                      <span className="mono" style={{ fontSize: 11, color: active ? '#475569' : '#64748B' }}>
                        {cnt}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            {radarPool.length ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
                }}
              >
                {radarPool.map((c, idx) => {
                  const b = classifyBucket(c);
                  const sent = getSentiment(c);
                  const dotColor = b === 'red' ? '#DC2626' : b === 'green' ? '#059669' : '#D97706';
                  const isSlaHot = c.slaMinsLeft <= 15 && c.status === 'open';
                  const isPaused = c.status === 'awaiting_customer';
                  const matchedRule = evalRule(c, state.l2Threshold, null, state);
                  const queueLbl = effectiveQueue(c, state);
                  const isLeftCol = idx % 2 === 0;
                  const lastRowStart = radarPool.length % 2 === 0 ? radarPool.length - 2 : radarPool.length - 1;
                  const isLastRow = idx >= lastRowStart;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => go('workspace', c.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        padding: '18px 22px',
                        border: 0,
                        borderRight: isLeftCol ? '1px solid #EEF1F6' : '0',
                        borderBottom: isLastRow ? '0' : '1px solid #EEF1F6',
                        background: '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: dotColor, flex: 'none' }} />
                          <b style={{ fontSize: 14, fontWeight: 600, color: '#01143F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {c.title}
                          </b>
                        </div>
                        <span style={{ display: 'block', marginTop: 4, marginLeft: 15, fontSize: 12, color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <span className="mono" style={{ color: '#475569' }}>{c.id}</span> · {c.channel} ({c.lang}) · <span className="mono">{matchedRule.id} → {queueLbl}</span>
                        </span>
                      </div>

                      <div style={{ textAlign: 'right', flex: 'none' }}>
                        <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: '#01143F' }}>
                          {money(c.amount)}
                        </div>
                        <div
                          className="mono"
                          style={{
                            marginTop: 3,
                            fontSize: 11.5,
                            fontWeight: isSlaHot ? 600 : 500,
                            color: isSlaHot ? '#B91C1C' : isPaused ? '#92400E' : '#64748B',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {isPaused ? `Paused ${state.timeoutDays}d` : `${c.slaMinsLeft}m left`} · {sent.label}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p style={{ margin: 0, padding: '30px 22px', textAlign: 'center', fontSize: 13, color: '#64748B' }}>
                No cases match this filter.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
