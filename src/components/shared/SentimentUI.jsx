import React from 'react';
import { getSentiment } from '../../engine/rulesEngine.js';

export function SentimentBadge({ c }) {
  const s = getSentiment(c);
  return (
    <span className={`heat-pill ${s.cls}`} title={s.hint}>
      <span className="heat-bars" aria-hidden="true">
        {[1, 2, 3].map(i => <i key={i} className={i <= s.heat ? 'on' : ''} />)}
      </span>
      {s.label}
    </span>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const INCOMING = [
  { g: 52, a: 30, r: 18 }, { g: 50, a: 31, r: 19 }, { g: 48, a: 32, r: 20 }, { g: 46, a: 33, r: 21 },
  { g: 44, a: 33, r: 23 }, { g: 36, a: 36, r: 28 }, { g: 40, a: 34, r: 26 }, { g: 43, a: 33, r: 24 },
  { g: 45, a: 32, r: 23 }, { g: 42, a: 34, r: 24 }, { g: 40, a: 33, r: 27 }, { g: 38, a: 34, r: 28 }
];
const POST_RES = [
  { g: 78, a: 16, r: 6 }, { g: 79, a: 15, r: 6 }, { g: 80, a: 14, r: 6 }, { g: 79, a: 15, r: 6 },
  { g: 77, a: 16, r: 7 }, { g: 74, a: 18, r: 8 }, { g: 76, a: 17, r: 7 }, { g: 79, a: 15, r: 6 },
  { g: 81, a: 14, r: 5 }, { g: 80, a: 15, r: 5 }, { g: 79, a: 15, r: 6 }, { g: 82, a: 13, r: 5 }
];

function HeatmapPanel({ title, statChip, series, markThis, bandKey }) {
  return (
    <div className="hm-panel">
      <div className="hm-p-head">
        <b>{title}</b>
        <span className="hm-p-stat">{statChip}</span>
      </div>
      <div className="hm-bands">
        <div className="hm-y-labels">
          <span className="hm-yl r">Angry</span>
          <span className="hm-yl a">Frustrated</span>
          <span className="hm-yl g">Calm</span>
        </div>
        <div className="hm-months">
          {MONTHS.map((m, mi) => {
            const d = series[mi];
            const isDec = mi === 11;
            const renderBand = (n, cls, isHit) => {
              const cnt = Math.max(1, Math.round(n / 10));
              return (
                <div className={`hm-band ${cls} ${isHit ? 'hit' : ''}`} title={`${m}: ${n}%`}>
                  {Array.from({ length: cnt }).map((_, i) => <i key={i} />)}
                  {isHit && <b className="hm-here">THIS</b>}
                </div>
              );
            };
            return (
              <div className="hm-col" key={m}>
                <div className="hm-stack">
                  {renderBand(d.r, 'r', markThis && isDec && bandKey === 'red')}
                  {renderBand(d.a, 'a', markThis && isDec && bandKey === 'amber')}
                  {renderBand(d.g, 'g', markThis && isDec && bandKey === 'green')}
                </div>
                <div className={`hm-m-lbl ${isDec && markThis ? 'cur' : ''}`}>{m}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SentimentHeatmap({ c }) {
  const s = getSentiment(c);
  const bandKey = s.heat === 3 ? 'red' : s.heat === 2 ? 'amber' : 'green';
  const bandLbl = bandKey === 'red' ? 'Angry' : bandKey === 'amber' ? 'Frustrated' : 'Calm';

  return (
    <div className="hm-box">
      <div className="hm-head">
        <div>
          <b>Normalized Sentiment Heatmaps (% Share by Month · Jan–Dec)</b>
          <span>{c.id} lands in <b>Dec · {bandLbl}</b> on Incoming, vs. Post-Resolution shift (82% Calm)</span>
        </div>
        <SentimentBadge c={c} />
      </div>
      <div className="hm-dual">
        <HeatmapPanel
          title="1. Incoming Dispute Sentiment"
          statChip="Dec: 28% Angry · 34% Frustrated · 38% Calm"
          series={INCOMING}
          markThis
          bandKey={bandKey}
        />
        <HeatmapPanel
          title="2. Post-Resolution Sentiment"
          statChip="Dec: 5% Angry · 13% Frustrated · 82% Calm (+44% Calm)"
          series={POST_RES}
          markThis={false}
          bandKey={bandKey}
        />
      </div>
    </div>
  );
}
