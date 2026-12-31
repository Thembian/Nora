import React, { useEffect, useRef, useState } from 'react';
import { getRulesetById } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';

function HandoffModal({ caseId }) {
  const { state, patchState, finishHandoff } = useNora();
  const c = state.cases.find(x => x.id === caseId);
  if (!c) return null;

  return (
    <div className="modal-bg" onClick={e => { if (e.target === e.currentTarget) finishHandoff(c.id, 'queue_only'); }}>
      <div className="modal-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>CRM Handback &amp; Customer Rating</h3>
          <span className="badge b-ok">✓ CRM Recipient Verified</span>
        </div>
        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--muted)' }}>
          <b>{c.id}</b> ({c.rawId}) is approved for CRM delivery. Optionally record customer closure rating or rejection before moving to the CRM Handback Queue.
        </p>
        <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', fontSize: 12, maxHeight: 110, overflow: 'auto', whiteSpace: 'pre-wrap', marginBottom: 14 }}>
          {c.draft}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Customer Closure Rating (CSAT)</div>
        <div className="stars" style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              type="button"
              className={`star-btn ${state.handoffRating >= n ? 'on' : ''}`}
              onClick={() => patchState({ handoffRating: n })}
            >
              ★
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => finishHandoff(c.id, 'queue_only')}>Queue Only</button>
          <button type="button" className="btn bad" onClick={() => finishHandoff(c.id, 'reject')}>Customer Rejects (v2)</button>
          <button type="button" className="btn ok" onClick={() => finishHandoff(c.id, 'accept')}>Accept &amp; Deliver ({state.handoffRating || 5}★)</button>
        </div>
      </div>
    </div>
  );
}

function TechExceptionModal({ caseId }) {
  const { setModal, submitTechException } = useNora();
  const [reason, setReason] = useState('');

  return (
    <div className="modal-bg" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
      <div className="modal-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Flag AI Mistake → Tech Team</h3>
          <span className="badge b-bad">Exception Route</span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 12.5, color: 'var(--muted)' }}>
          You do not need to diagnose or re-run the AI. Flag what looks wrong on <b>{caseId}</b> and the rules engine will route it to the backend tech team.
        </p>
        <textarea
          id="techFlagReason"
          className="draft-area"
          style={{ minHeight: 90 }}
          placeholder="Briefly note why this AI output is unacceptable..."
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button>
          <button type="button" className="btn bad" onClick={() => submitTechException(caseId, reason)}>Route Exception to Tech Team</button>
        </div>
      </div>
    </div>
  );
}

function RuleEditorModal({ rulesetId, ruleId }) {
  const { state, setModal, saveRuleInDraft } = useNora();
  const rs = getRulesetById(state, rulesetId);
  const existing = ruleId ? rs?.rules.find(r => r.id === ruleId) : null;
  const nextRuleNum = 'R' + (Math.max(8, ...(rs?.rules || []).map(r => parseInt(r.id.replace(/\D/g, ''), 10) || 0)) + 1);

  const [name, setName] = useState(existing ? existing.name : 'Reputational Risk High');
  const [field, setField] = useState(existing ? existing.field : 'reputational_risk');
  const [val, setVal] = useState(existing ? String(existing.value) : 'High');
  const [out, setOut] = useState(existing ? existing.out : 'L2');
  const [cond, setCond] = useState(existing ? existing.cond : 'Reputational Risk = High (Social Media Threat)');
  const [lock, setLock] = useState(existing ? existing.lock : 'Escalates social media threats to L2');

  if (!rs) return null;

  return (
    <div className="modal-bg" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
      <div className="modal-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>{!ruleId ? `Add New Rule (${nextRuleNum})` : `Edit Rule ${existing?.id}`}</h3>
          <span className={`badge ${rs.status === 'draft' ? 'b-amber' : 'b-blue'}`}>
            {rs.status === 'draft' ? `Draft ${rs.id}` : `Will Fork New Ruleset from ${rs.id}`}
          </span>
        </div>
        {rs.status !== 'draft' && (
          <div className="alert warn" style={{ marginBottom: 10 }}>
            <div><b>Immutable Policy Rule:</b> Saving changes to an approved ruleset creates a <b>new Draft Ruleset ID</b>; {rs.id} remains untouched.</div>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div className="fld"><label>Rule Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="fld">
            <label>Condition Field</label>
            <select value={field} onChange={e => setField(e.target.value)} style={{ width: '100%', padding: 8, border: '1px solid var(--border-strong)', borderRadius: 4 }}>
              {[
                ['reputational_risk', 'Reputational Risk (Social Media)'],
                ['sentiment', 'Customer Sentiment'],
                ['legal_risk', 'Legal Liability'],
                ['amount', 'Disputed Amount ($)'],
                ['crm_criticality', 'CRM Priority Tag'],
                ['segment', 'Customer Segment'],
                ['evidence_complete', 'Evidence Complete'],
                ['identity_verified', 'Identity Verified'],
                ['default', 'Default Fallback']
              ].map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div className="fld"><label>Match Value</label><input value={val} onChange={e => setVal(e.target.value)} /></div>
          <div className="fld">
            <label>Route Outcome</label>
            <select value={out} onChange={e => setOut(e.target.value)} style={{ width: '100%', padding: 8, border: '1px solid var(--border-strong)', borderRadius: 4 }}>
              <option value="L2">L2 Manager</option>
              <option value="L1">L1 Analyst</option>
            </select>
          </div>
        </div>
        <div className="fld"><label>Rule Condition Description</label><input value={cond} onChange={e => setCond(e.target.value)} /></div>
        <div className="fld"><label>Guardrail / Lock Note</label><input value={lock} onChange={e => setLock(e.target.value)} /></div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button>
          <button type="button" className="btn pri" onClick={() => saveRuleInDraft(rs.id, ruleId, nextRuleNum, { name, field, val, out, cond, lock })}>
            {rs.status === 'draft' ? 'Save to Draft' : 'Create New Ruleset & Save →'}
          </button>
        </div>
      </div>
    </div>
  );
}

const THOUGHTS = [
  ['Nora is reading incoming dispute context…', 'Normalizing channels & language signals'],
  ['Extracting intent & key entities…', 'Mapping unstructured text into structured fields'],
  ['Scoring sentiment, legal & reputational risk…', 'Detecting thermal tone, social & legal triggers'],
  ['Evaluating evidence & identity signals…', 'Verifying dual-layer trust & completeness'],
  ['Sorting into priority buckets…', 'Organizing Red, Amber & Green workloads']
];

function IngestOverlayModal() {
  const { finishIngestOverlay } = useNora();
  const canvasRef = useRef(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [remSec, setRemSec] = useState(20);
  const [progPct, setProgPct] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = 532;
    const H = 250;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const totalMs = 20000;
    const palette = [[4, 22, 61], [7, 36, 98], [51, 65, 85], [246, 166, 76]];
    const N = 200;
    const phi = Math.PI * (3 - Math.sqrt(5));
    const pts = Array.from({ length: N }, (_, i) => {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = phi * i;
      const rgb = i % 14 === 0 ? palette[3] : i % 4 === 0 ? palette[2] : i % 2 === 0 ? palette[1] : palette[0];
      return { x: Math.cos(th) * r, y, z: Math.sin(th) * r, rgb, phase: i * 0.41 };
    });
    const motes = Array.from({ length: 24 }, (_, i) => ({
      ang: (i / 24) * Math.PI * 2,
      dist: 102 + (i % 5) * 13,
      speed: (i % 2 === 0 ? 1 : -1) * (0.16 + (i % 4) * 0.05),
      r: 1 + (i % 3) * 0.45
    }));

    let start = null;
    let isDone = false;
    let lastStep = -1;
    let rafId = null;

    const drawFrame = (now) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start);
      const prog = Math.min(1, elapsed / totalMs);
      const curStep = Math.min(THOUGHTS.length - 1, Math.max(0, Math.floor(prog * THOUGHTS.length)));
      setProgPct(Math.round(prog * 100));
      if (!isDone) setRemSec(Math.max(0, Math.ceil((totalMs - elapsed) / 1000)));
      if (!isDone && curStep !== lastStep) {
        lastStep = curStep;
        setStepIdx(curStep);
      }

      ctx.clearRect(0, 0, W, H);
      const t = elapsed * 0.001;
      const cx = W / 2;
      const cy = H / 2;
      const baseR = isDone ? 86 : 80 + Math.sin(t * 1.9) * 5;
      const rotY = t * (isDone ? 0.28 : 0.65);
      const rotX = Math.sin(t * 0.42) * 0.36;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 134);
      glow.addColorStop(0, isDone ? 'rgba(5,150,105,0.20)' : 'rgba(29,78,216,0.18)');
      glow.addColorStop(0.45, isDone ? 'rgba(16,185,129,0.07)' : 'rgba(99,102,241,0.08)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 134, 0, Math.PI * 2);
      ctx.fill();

      if (!isDone) {
        const rProg = (t % 2.2) / 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * (0.45 + rProg * 0.95), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(37,99,235,${(1 - rProg) * 0.22})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      [0, 1].forEach(ringIdx => {
        const rRad = baseR + 22 + ringIdx * 10;
        const tilt = ringIdx === 0 ? t * 0.32 : -t * 0.26 + 1.05;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.scale(1, ringIdx === 0 ? 0.33 : 0.42);
        ctx.beginPath();
        ctx.arc(0, 0, rRad, 0, Math.PI * 2);
        ctx.strokeStyle = isDone ? `rgba(5,150,105,${0.22 - ringIdx * 0.06})` : `rgba(29,78,216,${0.20 - ringIdx * 0.06})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        const cAng = t * (ringIdx === 0 ? 1.8 : -1.5) + ringIdx * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(cAng) * rRad, Math.sin(cAng) * rRad, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = isDone ? '#059669' : (ringIdx === 0 ? '#2563EB' : '#F59E0B');
        ctx.fill();
        ctx.restore();
      });

      for (const m of motes) {
        const a = m.ang + t * m.speed;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * m.dist, cy + Math.sin(a) * m.dist * 0.72, m.r, 0, Math.PI * 2);
        ctx.fillStyle = isDone ? 'rgba(5,150,105,0.28)' : 'rgba(99,102,241,0.25)';
        ctx.fill();
      }

      const proj = pts.map(p => {
        const wave = isDone ? 1 : 1 + Math.sin(t * 2.5 + p.phase) * 0.085 + Math.cos(t * 1.8 + p.y * 4) * 0.04;
        const px = p.x * wave, py = p.y * wave, pz = p.z * wave;
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const depth = (z2 + 1.5) / 2.5;
        return { sx: cx + x1 * baseR, sy: cy + y2 * baseR, z: z2, depth, rgb: p.rgb };
      }).sort((a, b) => a.z - b.z);

      ctx.lineWidth = 0.85;
      for (let i = 0; i < proj.length; i++) {
        const a = proj[i];
        if (a.z < -0.1) continue;
        for (let j = i + 1; j < proj.length; j++) {
          const b = proj[j];
          const dx = a.sx - b.sx, dy = a.sy - b.sy;
          const d2 = dx * dx + dy * dy;
          if (d2 < 520) {
            const alpha = (1 - d2 / 520) * 0.22 * a.depth;
            ctx.strokeStyle = isDone ? `rgba(5,150,105,${alpha})` : `rgba(29,78,216,${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      for (const p of proj) {
        const r = 1.15 + p.depth * 2.25;
        const alpha = 0.2 + p.depth * 0.8;
        const [cr, cg, cb] = isDone ? [5, 150, 105] : p.rgb;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
        ctx.fill();
      }

      if (elapsed >= totalMs && !isDone) {
        isDone = true;
        setDone(true);
      }
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => { if (rafId !== null) cancelAnimationFrame(rafId); };
  }, []);

  const pills = ['01 Context', '02 Entities', '03 Risk & Heat', '04 Trust', '05 Buckets'];

  return (
    <div className="ai-overlay" role="dialog" aria-modal="true" aria-label="Nora Live Triage">
      <div className="ai-sheet">
        <div className="ai-sheet-top">
          <span>Nora · Live Triage Engine</span>
          <span id="aiTimerTxt">{done ? 'Complete · Ready' : `00:${String(remSec).padStart(2, '0')} · Active`}</span>
        </div>
        <div className="ai-sheet-body">
          <div className="ai-canvas-wrap"><canvas ref={canvasRef} id="aiSphereCanvas" /></div>
          <div id="aiPills" className="ai-pills">
            {pills.map((lbl, idx) => (
              <span key={lbl} className={done || idx < stepIdx ? 'ok' : idx === stepIdx ? 'act' : ''}>{lbl}</span>
            ))}
          </div>
          <div className="ai-prog-track"><div id="aiProgFill" className={`ai-prog-fill ${done ? 'done' : ''}`} style={{ width: `${done ? 100 : progPct}%` }} /></div>
          <h3 id="aiThoughtTxt" className={`ai-shimmer ${done ? 'done' : ''}`}>
            {done ? 'All sorted — Nora is ready for you.' : THOUGHTS[stepIdx][0]}
          </h3>
          <p id="aiSubTxt" className="ai-sub">
            {done ? 'Classification complete — priority buckets and sentiment heatmap are live.' : THOUGHTS[stepIdx][1]}
          </p>
          {done && (
            <div id="aiDoneArea">
              <div className="ai-chirp">Nora organized your queue cleanly — <b>Red</b> needs your attention first.</div>
              <button type="button" className="btn pri" style={{ width: '100%', marginTop: 14, padding: '11px 16px' }} onClick={finishIngestOverlay}>
                Open Disputes Queue →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ModalHost() {
  const { modal } = useNora();
  if (!modal) return null;
  if (modal.type === 'handoff') return <HandoffModal caseId={modal.caseId} />;
  if (modal.type === 'techException') return <TechExceptionModal caseId={modal.caseId} />;
  if (modal.type === 'ruleEditor') return <RuleEditorModal rulesetId={modal.rulesetId} ruleId={modal.ruleId} />;
  if (modal.type === 'ingest') return <IngestOverlayModal />;
  return null;
}
