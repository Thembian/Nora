import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ShieldCheck, Star } from 'lucide-react';
import noraHorizontalDark from '../../assets/brand/horizontal-dark.svg';
import noraHorizontalLight from '../../assets/brand/horizontal-light.svg';
import { buildDraft } from '../../data/sampleDisputes.js';
import { getRulesetById } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

const CSAT_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Okay', 4: 'Good', 5: 'Excellent' };

function HandoffModal({ caseId }) {
  const { state, patchState, finishHandoff } = useNora();
  const c = state.cases.find(x => x.id === caseId);
  if (!c) return null;
  const rating = state.handoffRating || 5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoffModalTitle"
      onClick={e => { if (e.target === e.currentTarget) finishHandoff(c.id, 'queue_only'); }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background: 'rgba(1, 14, 42, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)"
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 500,
          background: '#FFFFFF',
          border: '1px solid #01143F',
          borderRadius: 16,
          boxShadow: '0 28px 64px -18px rgba(1, 20, 63, 0.42)',
          overflow: 'hidden'
        }}
      >
        {/* High-contrast navy header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '15px 22px',
            background: '#01143F'
          }}
        >
          <div>
            <h3 id="handoffModalTitle" style={{ margin: 0, fontSize: 16.5, fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.015em' }}>
              CRM handback
            </h3>
            <div style={{ fontSize: 12, color: '#C7D6F5', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
              {c.id} · {c.rawId} · {money(c.amount)}
            </div>
          </div>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: '#6EE7B7' }}>
            <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
            Recipient verified
          </span>
        </div>

        {/* Body */}
        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#475569' }}>
            Approved for delivery via Northbridge CRM. Record optional customer closure feedback before queuing.
          </p>

          {/* Clean reply preview well */}
          <div style={{ border: '1px solid #CBD5E1', borderRadius: 'var(--radius-control, 9px)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 12px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#475569' }}>
              <span>Approved reply</span>
              <span>{c.channel} · {c.lang}</span>
            </div>
            <div style={{ padding: '11px 13px', fontSize: 12.5, lineHeight: 1.55, color: '#0F172A', maxHeight: 132, overflowY: 'auto', whiteSpace: 'pre-wrap', background: '#FFFFFF' }}>
              {c.draft}
            </div>
          </div>

          {/* Modern CSAT rating tray */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#01143F' }}>Customer closure rating (CSAT)</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                {rating} / 5 · {CSAT_LABELS[rating]}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: 6,
                padding: 5,
                borderRadius: 12,
                background: 'linear-gradient(180deg, rgba(220, 228, 240, 0.65), rgba(235, 240, 248, 0.78))',
                border: '1px solid #C5CFE0'
              }}
            >
              {[1, 2, 3, 4, 5].map(n => {
                const active = rating >= n;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-label={`Rate ${n} out of 5`}
                    onClick={() => patchState({ handoffRating: n })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      height: 36,
                      borderRadius: 'var(--radius-control, 9px)',
                      border: active ? '1px solid rgba(100, 116, 139, 0.4)' : '1px solid rgba(148, 163, 184, 0.25)',
                      background: active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)',
                      color: active ? '#D97706' : '#64748B',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: active ? '0 2px 6px rgba(1, 20, 63, 0.08)' : 'none',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    <Star size={14} fill={active ? '#FFAB4C' : 'none'} strokeWidth={2} aria-hidden="true" />
                    <span style={{ color: active ? '#01143F' : '#64748B' }}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '14px 22px',
            borderTop: '1px solid #E2E8F0',
            background: '#F8FAFC',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            onClick={() => finishHandoff(c.id, 'queue_only')}
            style={{
              height: 38,
              padding: '0 14px',
              border: '1px solid #CBD5E1',
              borderRadius: 'var(--radius-control, 9px)',
              background: '#FFFFFF',
              color: '#334155',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Queue only
          </button>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => finishHandoff(c.id, 'reject')}
              style={{
                height: 38,
                padding: '0 14px',
                border: '1px solid #FCA5A5',
                borderRadius: 'var(--radius-control, 9px)',
                background: '#FFFFFF',
                color: '#B91C1C',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Reject (v2)
            </button>
            <button
              type="button"
              onClick={() => finishHandoff(c.id, 'accept')}
              style={{
                height: 38,
                padding: '0 16px',
                border: 0,
                borderRadius: 'var(--radius-control, 9px)',
                background: '#01143F',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Accept &amp; deliver
            </button>
          </div>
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
          <span style={{ fontSize: 12, fontWeight: 600, color: '#B91C1C' }}>Exception route</span>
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

const RULE_FIELD_OPTIONS = [
  { key: 'reputational_risk', label: 'Reputational risk', values: ['High', 'Medium', 'Low'] },
  { key: 'sentiment', label: 'Customer sentiment', values: ['Angry', 'Frustrated', 'Calm'] },
  { key: 'legal_risk', label: 'Legal risk', values: ['High', 'Medium', 'Low'] },
  { key: 'amount', label: 'Disputed amount ($)', numeric: true },
  { key: 'crm_criticality', label: 'CRM priority', values: ['High', 'Medium', 'Low'] },
  { key: 'segment', label: 'Account segment', values: ['Corporate', 'SME', 'Retail'] },
  { key: 'card_type', label: 'Account / card type', values: ['Corporate Checking', 'Platinum Credit', 'SME Business', 'Standard Checking', 'Savings / Deposit'] },
  { key: 'evidence_complete', label: 'Evidence complete', values: ['false', 'true'] },
  { key: 'identity_verified', label: 'Identity verified', values: ['false', 'true'] },
  { key: 'default', label: 'No earlier rule matched (default)', isDefault: true }
];

const R_CTRL = 'var(--radius-control, 9px)';

const inputBase = {
  width: '100%',
  height: 38,
  padding: '0 12px',
  border: '1px solid #D8DEE9',
  borderRadius: R_CTRL,
  background: '#FFFFFF',
  color: '#01143F',
  fontSize: 13,
  fontFamily: 'inherit',
  outline: 'none'
};

const labelBase = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#475569',
  marginBottom: 6
};

function RuleEditorModal({ rulesetId, ruleId }) {
  const { state, setModal, saveRuleInDraft } = useNora();
  const rs = getRulesetById(state, rulesetId);
  const existing = ruleId ? rs?.rules.find(r => r.id === ruleId) : null;
  const nextRuleNum = 'R' + (Math.max(8, ...(rs?.rules || []).map(r => parseInt(r.id.replace(/\D/g, ''), 10) || 0)) + 1);

  const [name, setName] = useState(existing ? existing.name : 'Reputational risk high');
  const [field, setField] = useState(existing ? existing.field : 'reputational_risk');
  const [val, setVal] = useState(existing ? String(existing.value) : 'High');
  const [out, setOut] = useState(existing ? existing.out : 'L2');
  const [lock, setLock] = useState(existing ? existing.lock : 'Escalates high-risk cases to a manager');

  if (!rs) return null;

  const fieldMeta = RULE_FIELD_OPTIONS.find(o => o.key === field) || RULE_FIELD_OPTIONS[0];
  const isDraft = rs.status === 'draft';
  const condText = fieldMeta.isDefault
    ? 'All earlier rules did not match'
    : fieldMeta.numeric
      ? `Disputed amount ≥ $${val || '0'}`
      : `${fieldMeta.label} = ${val}`;
  const outLabel = out === 'L2' ? 'L2 Manager' : 'L1 Analyst';

  const handleFieldChange = (nextKey) => {
    setField(nextKey);
    const meta = RULE_FIELD_OPTIONS.find(o => o.key === nextKey);
    if (!meta) return;
    if (meta.isDefault) setVal('');
    else if (meta.numeric) setVal('500');
    else setVal(meta.values[0]);
  };

  return (
    <div
      className="modal-bg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ruleEditorTitle"
      onClick={e => { if (e.target === e.currentTarget) setModal(null); }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 520,
          background: '#FFFFFF',
          border: '1px solid #E2E6F0',
          borderRadius: 16,
          boxShadow: '0 24px 64px rgba(1, 20, 63, 0.18)',
          overflow: 'hidden',
          fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)"
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #EEF1F6', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
              {isDraft ? `Draft ${rs.id}` : `Forks from ${rs.id}`}
            </div>
            <h3 id="ruleEditorTitle" style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em', color: '#01143F' }}>
              {!ruleId ? `New rule (${nextRuleNum})` : `Edit rule ${existing?.id}`}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setModal(null)}
            style={{
              width: 32,
              height: 32,
              border: '1px solid #E2E6F0',
              borderRadius: R_CTRL,
              background: '#FFFFFF',
              color: '#475569',
              fontSize: 16,
              lineHeight: 1,
              cursor: 'pointer'
            }}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!isDraft && (
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#64748B' }}>
              Saving creates a new draft ruleset. <b style={{ color: '#01143F' }}>{rs.id}</b> stays unchanged.
            </p>
          )}

          {/* Condition builder */}
          <div style={{ display: 'grid', gridTemplateColumns: fieldMeta.isDefault ? '1fr' : '1.35fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="ruleFieldSel" style={labelBase}>When</label>
              <select
                id="ruleFieldSel"
                value={field}
                onChange={e => handleFieldChange(e.target.value)}
                style={inputBase}
              >
                {RULE_FIELD_OPTIONS.map(o => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
            </div>

            {!fieldMeta.isDefault && (
              <div>
                <label htmlFor="ruleValInput" style={labelBase}>
                  {fieldMeta.numeric ? 'Is at least ($)' : 'Equals'}
                </label>
                {fieldMeta.values ? (
                  <select
                    id="ruleValInput"
                    value={val}
                    onChange={e => setVal(e.target.value)}
                    style={inputBase}
                  >
                    {fieldMeta.values.map(v => (
                      <option key={v} value={v}>
                        {v === 'true' ? 'Yes (true)' : v === 'false' ? 'No (false)' : v}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="ruleValInput"
                    type="number"
                    min={0}
                    step={25}
                    value={val}
                    onChange={e => setVal(e.target.value)}
                    style={{ ...inputBase, fontVariantNumeric: 'tabular-nums' }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Route outcome toggle */}
          <div>
            <span style={labelBase}>Then route to</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { id: 'L1', label: 'L1 Analyst', dot: '#022169' },
                { id: 'L2', label: 'L2 Manager', dot: '#D97706' }
              ].map(opt => {
                const active = out === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOut(opt.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      height: 40,
                      border: active ? `1.5px solid ${opt.dot}` : '1px solid #D8DEE9',
                      borderRadius: R_CTRL,
                      background: active ? '#F8FAFC' : '#FFFFFF',
                      color: active ? '#01143F' : '#475569',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: opt.dot }} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plain-English preview */}
          <div style={{ padding: '10px 14px', borderRadius: R_CTRL, background: '#F8FAFC', border: '1px solid #E9EEF5', fontSize: 13, color: '#334155', lineHeight: 1.45 }}>
            <span style={{ color: '#64748B' }}>If </span>
            <b style={{ color: '#01143F' }}>{condText}</b>
            <span style={{ color: '#64748B' }}> → route to </span>
            <b style={{ color: out === 'L2' ? '#92400E' : '#022169' }}>{outLabel}</b>.
          </div>

          {/* Name & guardrail note */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="ruleNameInput" style={labelBase}>Rule name</label>
              <input
                id="ruleNameInput"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Short label"
                style={inputBase}
              />
            </div>
            <div>
              <label htmlFor="ruleLockInput" style={labelBase}>Policy note</label>
              <input
                id="ruleLockInput"
                value={lock}
                onChange={e => setLock(e.target.value)}
                placeholder="Why this rule exists"
                style={inputBase}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 22px', borderTop: '1px solid #EEF1F6', background: '#FAFBFC', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            onClick={() => setModal(null)}
            style={{
              height: 36,
              padding: '0 14px',
              border: '1px solid #D8DEE9',
              borderRadius: R_CTRL,
              background: '#FFFFFF',
              color: '#334155',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => saveRuleInDraft(rs.id, ruleId, nextRuleNum, { name: name.trim(), field, val, out, cond: condText, lock: lock.trim() })}
            style={{
              height: 36,
              padding: '0 16px',
              border: 0,
              borderRadius: R_CTRL,
              background: !name.trim() ? '#94A3B8' : '#01143F',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 600,
              cursor: !name.trim() ? 'not-allowed' : 'pointer'
            }}
          >
            {isDraft ? 'Save to draft' : 'Fork draft & save'}
          </button>
        </div>
      </div>
    </div>
  );
}

const TRIAGE_STAGES = [
  { label: 'Context & channel', detail: 'Normalizing intake metadata & locale' },
  { label: 'Dispute entities', detail: 'Extracting reason, amount & network refs' },
  { label: 'Risk & sentiment', detail: 'Checking legal, reputational & tone signals' },
  { label: 'Identity & evidence', detail: 'Verifying contact match & required proof' },
  { label: 'Routing & draft', detail: 'Applying policy rules & preparing reply' }
];

function IngestOverlayModal({ caseId }) {
  const { state, setModal, updateCase, go, finishIngestOverlay } = useNora();
  const isSingleCase = Boolean(caseId);
  const targetCase = isSingleCase ? state.cases.find(x => x.id === caseId) : null;
  const totalMs = isSingleCase ? 4600 : 12000;
  const canvasRef = useRef(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [remSec, setRemSec] = useState(Math.ceil(totalMs / 1000));
  const [progPct, setProgPct] = useState(0);
  const [done, setDone] = useState(false);

  const handleFinish = () => {
    if (isSingleCase && targetCase) {
      const generatedDraft = targetCase.draft?.trim()
        ? targetCase.draft
        : buildDraft(targetCase, state.timeoutDays || 15);
      updateCase(targetCase.id, { noraAnalyzed: true, draft: generatedDraft });
      setModal(null);
      go('workspace', targetCase.id);
      return;
    }
    finishIngestOverlay();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const SIZE = 204;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    let start = null;
    let doneAt = null;
    let isDone = false;
    let lastStep = -1;
    let rafId = null;

    const drawFrame = (now) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start);
      const prog = Math.min(1, elapsed / totalMs);
      const curStep = Math.min(TRIAGE_STAGES.length - 1, Math.floor(prog * TRIAGE_STAGES.length));

      setProgPct(Math.round(prog * 100));
      if (!isDone) setRemSec(Math.max(0, Math.ceil((totalMs - elapsed) / 1000)));
      if (!isDone && curStep !== lastStep) {
        lastStep = curStep;
        setStepIdx(curStep);
      }

      if (elapsed >= totalMs && !isDone) {
        isDone = true;
        doneAt = now;
        setDone(true);
      }

      ctx.clearRect(0, 0, SIZE, SIZE);
      const t = elapsed * 0.001;
      const cx = SIZE / 2;
      const cy = SIZE / 2;
      const breath = isDone ? 0 : Math.sin(t * 2.1) * 2.2;
      const baseR = 58 + breath;
      const finishEase = isDone ? Math.min(1, (now - doneAt) / 420) : 0;

      // Ambient outer nebula halo
      const halo = ctx.createRadialGradient(cx, cy, baseR * 0.4, cx, cy, baseR * 1.68);
      if (isDone) {
        halo.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
        halo.addColorStop(0.55, 'rgba(5, 150, 105, 0.12)');
        halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else {
        halo.addColorStop(0, 'rgba(99, 102, 241, 0.32)');
        halo.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
        halo.addColorStop(0.75, 'rgba(255, 171, 76, 0.1)');
        halo.addColorStop(1, 'rgba(1, 20, 63, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.68, 0, Math.PI * 2);
      ctx.fill();

      // Subtle track ring
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Sweeping progress ring around the orb
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (isDone ? 1 : prog));
      const ringGrad = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
      if (isDone) {
        ringGrad.addColorStop(0, '#6EE7B7');
        ringGrad.addColorStop(1, '#10B981');
      } else {
        ringGrad.addColorStop(0, '#38BDF8');
        ringGrad.addColorStop(0.55, '#818CF8');
        ringGrad.addColorStop(1, '#FFAB4C');
      }
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Delicate rotating inner orbital ellipse
      if (!isDone) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.45);
        ctx.scale(1, 0.38);
        ctx.beginPath();
        ctx.arc(0, 0, baseR + 24, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Clipped circular orb interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.clip();

      const coreGrad = ctx.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, baseR * 1.15);
      if (isDone) {
        coreGrad.addColorStop(0, '#34D399');
        coreGrad.addColorStop(0.55, '#059669');
        coreGrad.addColorStop(1, '#064E3B');
      } else {
        coreGrad.addColorStop(0, '#172F6E');
        coreGrad.addColorStop(0.65, '#071847');
        coreGrad.addColorStop(1, '#020B26');
      }
      ctx.fillStyle = coreGrad;
      ctx.fillRect(cx - baseR - 4, cy - baseR - 4, baseR * 2 + 8, baseR * 2 + 8);

      // Luminous screen-blended swirling Siri-inspired petals (glow vividly on dark navy)
      const petals = isDone
        ? [
            { col: 'rgba(167, 243, 208, 0.65)', spd: 0.7, rx: 0.96, ry: 0.6, off: 0.22 },
            { col: 'rgba(16, 185, 129, 0.7)', spd: -0.55, rx: 0.85, ry: 0.56, off: 0.2 }
          ]
        : [
            { col: 'rgba(56, 189, 248, 0.88)', spd: 1.65, rx: 0.98, ry: 0.56, off: 0.34 },
            { col: 'rgba(129, 140, 248, 0.82)', spd: -1.3, rx: 0.94, ry: 0.52, off: 0.32 },
            { col: 'rgba(255, 171, 76, 0.86)', spd: 2.0, rx: 0.84, ry: 0.44, off: 0.3 },
            { col: 'rgba(196, 181, 253, 0.68)', spd: -1.8, rx: 0.88, ry: 0.4, off: 0.26 },
            { col: 'rgba(255, 255, 255, 0.52)', spd: 2.45, rx: 0.72, ry: 0.24, off: 0.16 }
          ];

      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const ang = t * pt.spd + i * 1.25;
        const ox = Math.cos(ang) * baseR * pt.off;
        const oy = Math.sin(ang * 1.12) * baseR * pt.off;
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(ang);
        ctx.scale(pt.rx, pt.ry);
        const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 0.88);
        pg.addColorStop(0, pt.col);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Delicate rotating internal light ribbons for depth
      if (!isDone) {
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * (r === 0 ? 1.1 : -0.85) + r * 1.4);
          ctx.scale(1, 0.44);
          ctx.beginPath();
          ctx.arc(0, 0, baseR * (r === 0 ? 0.72 : 0.56), 0, Math.PI * 1.35);
          ctx.strokeStyle = r === 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 203, 143, 0.48)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
      }

      // Top-left glass dome specular gloss
      const gloss = ctx.createRadialGradient(cx - baseR * 0.32, cy - baseR * 0.38, 2, cx, cy, baseR);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
      gloss.addColorStop(0.32, 'rgba(255, 255, 255, 0.08)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle completion checkmark inside the emerald orb
      if (isDone) {
        const s = 0.7 + 0.3 * finishEase;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.globalAlpha = finishEase;
        ctx.beginPath();
        ctx.moveTo(-14, 1);
        ctx.lineTo(-4, 11);
        ctx.lineTo(15, -10);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Crisp specular outer glass edge
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.strokeStyle = isDone ? 'rgba(167, 243, 208, 0.55)' : 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => { if (rafId !== null) cancelAnimationFrame(rafId); };
  }, [totalMs]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NORA Analysis"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background: 'rgba(1, 14, 42, 0.68)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)"
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 668,
          display: 'flex',
          flexWrap: 'wrap',
          borderRadius: 20,
          overflow: 'hidden',
          background: '#FFFFFF',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 36px 80px -18px rgba(1, 14, 42, 0.58), 0 8px 24px rgba(1, 14, 42, 0.24)'
        }}
      >
        {/* Left optical chamber: deep midnight navy with glowing circular orb */}
        <div
          style={{
            flex: '1 1 248px',
            minWidth: 240,
            padding: '22px 24px 24px',
            background: 'radial-gradient(circle at 50% 44%, #0B2561 0%, #01143F 68%, #010D2B 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative'
          }}
        >
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <img src={noraHorizontalDark} alt="NORA" style={{ height: 17, width: 'auto', display: 'block', opacity: 0.96 }} />
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: done ? '#34D399' : '#FFAB4C',
                boxShadow: done ? '0 0 10px #34D399' : '0 0 10px #FFAB4C'
              }}
              aria-hidden="true"
            />
          </div>

          <canvas
            ref={canvasRef}
            aria-hidden="true"
            style={{ width: 204, height: 204, display: 'block', margin: '10px 0 6px' }}
          />

          <div style={{ textAlign: 'center', width: '100%' }}>
            <div
              style={{
                fontSize: 34,
                lineHeight: 1,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: '#FFFFFF',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              {done ? '100%' : `${progPct}%`}
            </div>
            <div
              style={{
                marginTop: 7,
                fontSize: 12,
                fontWeight: 500,
                color: done ? '#6EE7B7' : 'rgba(203, 213, 225, 0.8)',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              {done ? 'All checks complete' : `About ${remSec}s remaining`}
            </div>
          </div>
        </div>

        {/* Right workspace panel: clean connected vertical step rail + action */}
        <div
          style={{
            flex: '1.45 1 320px',
            padding: '26px 28px 24px',
            background: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 356
          }}
        >
          {/* Header eyebrow + opaque ref */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: done ? '#047857' : '#64748B'
              }}
            >
              {isSingleCase ? 'Case analysis' : 'Queue triage'}
            </span>
            {isSingleCase && (
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#334155',
                  background: '#F1F5F9',
                  border: '1px solid #E2E8F0',
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {caseId}
              </span>
            )}
          </div>

          <h3
            style={{
              margin: '10px 0 0',
              fontSize: 21,
              lineHeight: 1.2,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: '#01143F'
            }}
          >
            {done
              ? (isSingleCase ? 'Ready to review.' : 'Queue organized.')
              : TRIAGE_STAGES[stepIdx].label}
          </h3>
          <p style={{ margin: '5px 0 20px', fontSize: 13, color: '#475569', lineHeight: 1.45 }}>
            {done
              ? (isSingleCase
                  ? 'Risk checks, routing, and an editable reply draft are ready.'
                  : 'All incoming cases have been scored into priority buckets.')
              : TRIAGE_STAGES[stepIdx].detail}
          </p>

          {/* Single source of truth: connected vertical rail */}
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {TRIAGE_STAGES.map((st, idx) => {
              const isComplete = done || idx < stepIdx;
              const isCurrent = !done && idx === stepIdx;
              const isLast = idx === TRIAGE_STAGES.length - 1;
              return (
                <li
                  key={st.label}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '9px 10px',
                    borderRadius: 9,
                    background: isCurrent ? '#F8FAFC' : 'transparent',
                    transition: 'background 180ms ease'
                  }}
                >
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 19,
                        top: 29,
                        bottom: -11,
                        width: 1.5,
                        background: isComplete ? '#10B981' : '#E2E8F0',
                        transition: 'background 220ms ease'
                      }}
                    />
                  )}
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative', zIndex: 1 }}>
                    <span
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        flexShrink: 0,
                        display: 'grid',
                        placeItems: 'center',
                        background: isComplete ? '#059669' : '#FFFFFF',
                        border: isComplete
                          ? '1.5px solid #059669'
                          : isCurrent
                            ? '1.5px solid #01143F'
                            : '1.5px solid #CBD5E1',
                        boxShadow: isCurrent ? '0 0 0 3px rgba(255, 171, 76, 0.28)' : 'none',
                        transition: 'all 220ms ease'
                      }}
                    >
                      {isComplete ? (
                        <Check size={11} strokeWidth={3} color="#FFFFFF" aria-hidden="true" />
                      ) : isCurrent ? (
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFAB4C' }} />
                      ) : null}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: isCurrent ? 600 : isComplete ? 500 : 500,
                        color: isCurrent ? '#01143F' : isComplete ? '#334155' : '#94A3B8'
                      }}
                    >
                      {st.label}
                    </span>
                  </span>

                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: isComplete ? '#047857' : isCurrent ? '#B45309' : 'transparent',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {isComplete ? 'Done' : isCurrent ? 'Running' : '—'}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Footer */}
          <div style={{ marginTop: 'auto', paddingTop: 20 }}>
            {done ? (
              <button
                type="button"
                onClick={handleFinish}
                style={{
                  width: '100%',
                  height: 44,
                  border: 0,
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#01143F',
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 6px 18px -6px rgba(1, 20, 63, 0.45)'
                }}
              >
                {isSingleCase ? 'Open case workflow' : 'Open disputes queue'}
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  paddingTop: 14,
                  borderTop: '1px solid #F1F5F9',
                  fontSize: 12,
                  color: '#64748B'
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#64748B" aria-hidden="true" />
                  Nothing is sent until you approve.
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: '#475569' }}>
                  {stepIdx + 1}/{TRIAGE_STAGES.length}
                </span>
              </div>
            )}
          </div>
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
  if (modal.type === 'analyzeCase') return <IngestOverlayModal caseId={modal.caseId} />;
  return null;
}
