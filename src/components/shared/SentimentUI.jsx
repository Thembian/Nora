import React from 'react';
import { getSentiment } from '../../engine/rulesEngine.js';

export function SentimentBadge({ c }) {
  const s = getSentiment(c);
  const barColor = s.heat === 3 ? '#DC2626' : s.heat === 2 ? '#D97706' : '#059669';

  return (
    <span
      title={s.hint}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontSize: 12.5,
        fontWeight: 600,
        color: '#0F172A',
        lineHeight: 1.2,
        whiteSpace: 'nowrap'
      }}
    >
      <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 11 }}>
        {[5, 8, 11].map((h, i) => (
          <i
            key={h}
            style={{
              display: 'block',
              width: 3,
              height: h,
              borderRadius: 2,
              background: i + 1 <= s.heat ? barColor : '#CBD5E1'
            }}
          />
        ))}
      </span>
      <span>{s.label}</span>
    </span>
  );
}

// Deterministic demo score inside the case's sentiment band (0–100% heat intensity)
function computeHeatScore(c, heat) {
  const seed = String(c?.id || 'DSP-0000')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 13, 0);
  const frac = ((seed % 190) / 10); // 0.0 – 18.9
  if (heat === 3) return Number((76 + frac * 0.95).toFixed(1));   // Angry: 76.0% – 94.0%
  if (heat === 2) return Number((44 + frac * 1.15).toFixed(1));   // Frustrated: 44.0% – 65.7%
  return Number((14 + frac * 1.05).toFixed(1));                   // Calm: 14.0% – 33.8%
}

const PREV_AVG = 46.0;
const POST_AVG = 18.2;

export function SentimentHeatmap({ c }) {
  const s = getSentiment(c);
  const score = computeHeatScore(c, s.heat);
  const delta = Number((score - PREV_AVG).toFixed(1));
  const zoneColor = s.heat === 3 ? '#DC4A4A' : s.heat === 2 ? '#F5A623' : '#10B981';
  const zoneSoft = s.heat === 3 ? '#FEF2F2' : s.heat === 2 ? '#FFFBEB' : '#ECFDF5';
  const zoneText = s.heat === 3 ? '#B91C1C' : s.heat === 2 ? '#B45309' : '#047857';
  const zoneGlow = s.heat === 3 ? 'rgba(220,74,74,0.34)' : s.heat === 2 ? 'rgba(245,158,11,0.38)' : 'rgba(16,185,129,0.34)';

  return (
    <div
      style={{
        padding: 18,
        borderRadius: 16,
        background:
          `radial-gradient(90% 90% at 95% 0%, ${zoneSoft} 0%, rgba(255,255,255,0) 60%), ` +
          'rgba(255, 255, 255, 0.88)',
        border: '1px solid #E2E6F0',
        boxShadow: '0 8px 24px rgba(1, 20, 63, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        display: 'flex',
        flexDirection: 'column',
        gap: 18
      }}
    >
      {/* Top Score Row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <span
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: '#64748B',
              marginBottom: 4
            }}
          >
            Sentiment heat score
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <strong
              className="mono"
              style={{
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: '#01143F'
              }}
            >
              {score.toFixed(1)}%
            </strong>
            <span
              className="mono"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: delta > 0 ? '#B91C1C' : '#047857',
                background: delta > 0 ? '#FEF2F2' : '#ECFDF5',
                padding: '2px 8px',
                borderRadius: 'var(--radius-control, 9px)'
              }}
            >
              {delta > 0 ? '+' : ''}{delta.toFixed(1)}% vs avg
            </span>
          </div>
        </div>

        <SentimentBadge c={c} />
      </div>

      {/* Revolut-style Continuous Heat Map Gauge */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ position: 'relative', paddingTop: 20, paddingBottom: 6 }}>
          {/* Previous average tick marker */}
          <div
            style={{
              position: 'absolute',
              top: 2,
              left: `${PREV_AVG}%`,
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              pointerEvents: 'none'
            }}
          >
            <span
              className="mono"
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: '#64748B',
                whiteSpace: 'nowrap',
                marginBottom: 3
              }}
            >
              Avg {PREV_AVG.toFixed(0)}%
            </span>
            <span style={{ width: 1.5, height: 18, background: 'rgba(1, 20, 63, 0.28)', borderRadius: 2 }} />
          </div>

          {/* Glowing continuous gradient heat bar */}
          <div
            role="meter"
            aria-label="Sentiment heat score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score}
            style={{
              height: 12,
              borderRadius: 999,
              background: 'linear-gradient(90deg, #10B981 0%, #6EE7B7 22%, #F5A623 50%, #F97316 74%, #DC4A4A 100%)',
              boxShadow: 'inset 0 1px 2px rgba(1, 20, 63, 0.14)'
            }}
          />

          {/* Floating indicator knob at exact score */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: `${Math.max(4, Math.min(96, score))}%`,
              transform: 'translateX(-50%)',
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: '#FFFFFF',
              border: `3px solid ${zoneColor}`,
              boxShadow: `0 4px 14px ${zoneGlow}, 0 0 0 3px rgba(255,255,255,0.9)`,
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#01143F' }} />
          </div>
        </div>

        {/* Scale labels */}
        <div
          className="mono"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10.5,
            fontWeight: 600,
            color: '#64748B'
          }}
        >
          <span>0% · Calm</span>
          <span>50% · Frustrated</span>
          <span>100% · Angry</span>
        </div>
      </div>

      {/* Minimal 3-stat benchmark footer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 10,
          paddingTop: 14,
          borderTop: '1px solid #EEF1F6'
        }}
      >
        <div>
          <span style={{ display: 'block', fontSize: 11, color: '#64748B', marginBottom: 2 }}>Previous avg</span>
          <b className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>{PREV_AVG.toFixed(1)}%</b>
        </div>
        <div>
          <span style={{ display: 'block', fontSize: 11, color: '#64748B', marginBottom: 2 }}>This case</span>
          <b className="mono" style={{ fontSize: 15, fontWeight: 700, color: zoneText }}>{score.toFixed(1)}%</b>
        </div>
        <div>
          <span style={{ display: 'block', fontSize: 11, color: '#64748B', marginBottom: 2 }}>After NORA</span>
          <b className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#047857' }}>{POST_AVG.toFixed(1)}%</b>
        </div>
      </div>
    </div>
  );
}
