import React, { useState } from 'react';
import { ArrowDown, ArrowUp, GitBranch, Lock, Pencil, Plus, Table } from 'lucide-react';
import {
  buildRuleTrace,
  evalRule,
  getActiveRuleset,
  getRulesetById
} from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

const STATUS_META = {
  approved_active: { label: 'Active', color: '#047857', dot: '#059669' },
  pending_approval: { label: 'Pending L2', color: '#B45309', dot: '#D97706' },
  draft: { label: 'Draft', color: '#022169', dot: '#2F4FA3' },
  superseded: { label: 'Superseded', color: '#475569', dot: '#64748B' }
};

export function RulesPolicy() {
  const {
    state,
    patchState,
    go,
    selectRuleset,
    updateDraftParam,
    updateCategoryRuleset,
    addCategoryRuleset,
    openRuleEditorModal,
    moveRuleInDraft,
    submitRulesetForApproval,
    rejectRuleset,
    approveRuleset
  } = useNora();

  const [addingProfile, setAddingProfile] = useState(false);
  const [newProfile, setNewProfile] = useState({ category: '', tier: 'Retail', l2Threshold: 250, slaMins: 60, evidenceDays: 15, escalation: '' });
  const [traceEnabled, setTraceEnabled] = useState(false);

  const rulesets = Array.isArray(state.rulesets) ? state.rulesets : [];
  const categoryRulesets = Array.isArray(state.categoryRulesets) ? state.categoryRulesets : [];
  const selectedCategoryId = state.selectedCategoryId || 'default';
  const selectedCat = selectedCategoryId !== 'default'
    ? categoryRulesets.find(cat => cat.id === selectedCategoryId) || null
    : null;

  const activeRs = getActiveRuleset(state);
  const rs = getRulesetById(state, state.selectedRulesetId) || activeRs;
  const effThreshold = selectedCat ? selectedCat.l2Threshold : rs.l2Threshold;
  const effTimeoutDays = selectedCat ? selectedCat.evidenceDays : rs.timeoutDays;

  const openCases = state.cases.filter(c => c.status === 'open');
  const scopedOpenCases = selectedCat ? openCases.filter(c => c.cardType === selectedCat.category) : openCases;
  const activeL2 = activeRs ? scopedOpenCases.filter(c => evalRule(c, selectedCat ? effThreshold : undefined, activeRs, state).queue === 'L2').length : 0;
  const curL2 = rs ? scopedOpenCases.filter(c => evalRule(c, selectedCat ? effThreshold : undefined, rs, state).queue === 'L2').length : 0;
  const diff = curL2 - activeL2;
  const isAdmin = state.role === 'RULES';
  const isImmutable = rs.status === 'approved_active' || rs.status === 'superseded' || rs.status === 'pending_approval';
  const canEditRows = isAdmin && rs.status !== 'superseded' && rs.status !== 'pending_approval';
  const mode = state.ruleViewMode || 'truth_table';
  const allFeedback = state.cases.flatMap(c => (c.feedback || []).map(f => ({ ...f, caseId: c.id, rawId: c.rawId })));
  const stMeta = STATUS_META[rs.status] || STATUS_META.superseded;

  const scopedCasesForTrace = selectedCat
    ? (state.cases.filter(x => x.cardType === selectedCat.category).length ? state.cases.filter(x => x.cardType === selectedCat.category) : state.cases)
    : state.cases;
  const traceCaseId = scopedCasesForTrace.some(x => x.id === state.ruleTraceCaseId)
    ? state.ruleTraceCaseId
    : (scopedCasesForTrace[0]?.id || '');
  const traceCase = traceEnabled
    ? (scopedCasesForTrace.find(x => x.id === traceCaseId) || scopedCasesForTrace[0])
    : null;
  const traceRows = traceCase ? buildRuleTrace(traceCase, selectedCat ? effThreshold : undefined, rs, state) : [];
  const traceById = Object.fromEntries(traceRows.map(t => [t.id, t]));

  const handleSaveNewProfile = () => {
    if (!newProfile.category.trim()) return;
    addCategoryRuleset(newProfile);
    setNewProfile({ category: '', tier: 'Retail', l2Threshold: 250, slaMins: 60, evidenceDays: 15, escalation: '' });
    setAddingProfile(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Clean Page Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <small style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#475569', marginBottom: 4 }}>
            POLICY RULES
          </small>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading, var(--font))', fontSize: 32, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.08, color: '#01143F' }}>
            Rules &amp; policies<span style={{ color: '#FFAB4C' }}>.</span>
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#334155' }}>
            Manage the ordered rules that decide case routing, SLAs, and escalations before AI drafts a reply.
          </p>
        </div>

        {isAdmin ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {rs.status === 'draft' && (
              <button
                type="button"
                className="btn amb"
                onClick={() => submitRulesetForApproval(rs.id)}
              >
                Submit {rs.id} for L2 approval →
              </button>
            )}
            <button
              type="button"
              className="btn pri"
              onClick={() => openRuleEditorModal(rs.id, '')}
            >
              {rs.status === 'draft' ? (
                <>
                  <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>Add rule</span>
                </>
              ) : (
                <>
                  <Pencil size={13.5} strokeWidth={2.1} aria-hidden="true" />
                  <span>Edit rules (new draft)</span>
                </>
              )}
            </button>
          </div>
        ) : state.role === 'L2' && rs.status === 'pending_approval' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn bad"
              onClick={() => rejectRuleset(rs.id)}
            >
              Send back to draft
            </button>
            <button
              type="button"
              className="btn ok"
              onClick={() => approveRuleset(rs.id)}
            >
              Approve &amp; activate {rs.id}
            </button>
          </div>
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px', borderRadius: 'var(--radius-control, 9px)', border: '1px solid #E2E6F0', background: '#FFFFFF', fontSize: 12, fontWeight: 600, color: '#475569' }}>
            <Lock size={12} aria-hidden="true" />
            Read-only
          </div>
        )}
      </div>

      {/* Pending L2 Approval Banner */}
      {state.role === 'L2' && rs.status === 'pending_approval' && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            padding: '12px 18px',
            borderRadius: 12,
            border: '1px solid #A7F3D0',
            background: '#ECFDF5',
            color: '#065F46',
            fontSize: 13
          }}
        >
          <div>
            <b>Pending L2 approval · {rs.id}</b>
            <span style={{ marginLeft: 8, color: '#047857' }}>
              Submitted by Rules Admin. Live rules remain active until you approve.
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn bad sm"
              onClick={() => rejectRuleset(rs.id)}
            >
              Send back to draft
            </button>
            <button
              type="button"
              className="btn ok sm"
              onClick={() => approveRuleset(rs.id)}
            >
              Approve &amp; activate
            </button>
          </div>
        </div>
      )}

      {/* Draft Edit Banner */}
      {isAdmin && rs.status === 'draft' && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            padding: '12px 18px',
            borderRadius: 12,
            border: '1px solid #F3D9A4',
            background: '#FFF8EB',
            color: '#7C4300',
            fontSize: 13
          }}
        >
          <div>
            <b>Editing Draft {rs.id}</b>
            <span style={{ marginLeft: 8, color: '#92400E' }}>
              {diff === 0
                ? 'No shift in open L2 queue vs. active ruleset.'
                : `${diff > 0 ? `+${diff}` : diff} open case${Math.abs(diff) === 1 ? '' : 's'} shifted to L2 vs. active ruleset.`}
            </span>
          </div>
          <button
            type="button"
            className="btn amb sm"
            onClick={() => submitRulesetForApproval(rs.id)}
          >
            Submit for L2 approval →
          </button>
        </div>
      )}

      {/* Unified Policy Scope + Thresholds Sheet */}
      <section
        style={{
          borderRadius: 14,
          background: '#FFFFFF',
          border: '1px solid #E5E9F0',
          overflow: 'hidden'
        }}
      >
        {/* Top Scope Bar */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid #CBD5E1',
            background: '#EEF2F7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="policyScopeSel" style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
              Applies to
            </label>
            <select
              id="policyScopeSel"
              value={selectedCat ? selectedCat.id : 'default'}
              onChange={e => patchState({ selectedCategoryId: e.target.value })}
              style={{
                height: 36,
                minWidth: 235,
                padding: '0 12px',
                border: '1px solid #CBD5E1',
                borderRadius: 'var(--radius-control, 9px)',
                background: '#FFFFFF',
                color: '#01143F',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="default">Default · All accounts &amp; cards</option>
              {categoryRulesets.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.category} ({cat.tier})
                </option>
              ))}
            </select>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAddingProfile(v => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: 36,
                  padding: '0 12px',
                  border: '1px solid #D8DEE9',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: addingProfile ? '#EEF1F6' : '#FFFFFF',
                  color: '#01143F',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Plus size={13} aria-hidden="true" />
                {addingProfile ? 'Cancel' : 'New profile'}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginRight: 2 }}>
              Version
            </span>
            {rulesets.map(item => {
              const active = item.id === rs.id;
              const meta = STATUS_META[item.status] || STATUS_META.superseded;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectRuleset(item.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    height: 32,
                    padding: '0 10px',
                    border: `1px solid ${active ? '#01143F' : '#E2E6F0'}`,
                    borderRadius: 'var(--radius-control, 9px)',
                    background: active ? '#01143F' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: active ? '#FFCB8F' : meta.dot }} />
                  <span>{item.id}</span>
                  <span style={{ fontSize: 11, fontWeight: 500, opacity: active ? 0.92 : 0.85 }}>{meta.label}</span>
                </button>
              );
            })}
            {isAdmin && isImmutable && (
              <span
                title="Live and past versions are protected. Click Edit rules (new draft) to make changes safely."
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 500, color: '#64748B', marginLeft: 4 }}
              >
                <Lock size={11} aria-hidden="true" />
                {rs.status === 'approved_active' ? 'Read-only (Live)' : 'Read-only'}
              </span>
            )}
          </div>
        </div>

        {/* Inline Admin New Profile Form */}
        {isAdmin && addingProfile && (
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid #EEF1F6',
              background: '#FFFFFF',
              display: 'grid',
              gridTemplateColumns: '1.4fr 1fr 0.7fr 0.7fr 0.7fr auto',
              gap: 10,
              alignItems: 'end'
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4 }}>Profile name</label>
              <input
                placeholder="e.g. Private Wealth Card"
                value={newProfile.category}
                onChange={e => setNewProfile(p => ({ ...p, category: e.target.value }))}
                style={{ width: '100%', height: 34, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12.5 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4 }}>Tier</label>
              <input
                value={newProfile.tier}
                onChange={e => setNewProfile(p => ({ ...p, tier: e.target.value }))}
                style={{ width: '100%', height: 34, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12.5 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4 }}>L2 ($)</label>
              <input
                type="number"
                value={newProfile.l2Threshold}
                onChange={e => setNewProfile(p => ({ ...p, l2Threshold: Number(e.target.value) }))}
                style={{ width: '100%', height: 34, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4 }}>SLA (m)</label>
              <input
                type="number"
                value={newProfile.slaMins}
                onChange={e => setNewProfile(p => ({ ...p, slaMins: Number(e.target.value) }))}
                style={{ width: '100%', height: 34, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4 }}>Proof (d)</label>
              <input
                type="number"
                value={newProfile.evidenceDays}
                onChange={e => setNewProfile(p => ({ ...p, evidenceDays: Number(e.target.value) }))}
                style={{ width: '100%', height: 34, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
            <button
              type="button"
              disabled={!newProfile.category.trim()}
              onClick={handleSaveNewProfile}
              style={{
                height: 34,
                padding: '0 14px',
                border: 0,
                borderRadius: 'var(--radius-control, 9px)',
                background: newProfile.category.trim() ? '#01143F' : '#94A3B8',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: newProfile.category.trim() ? 'pointer' : 'not-allowed',
                whiteSpace: 'nowrap'
              }}
            >
              Add profile
            </button>
          </div>
        )}

        {/* Scoped Threshold Columns */}
        {selectedCat ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div style={{ padding: '18px 20px', borderRight: '1px solid #EEF1F6', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>{selectedCat.category} L2 threshold</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{money(selectedCat.l2Threshold)}</b>
              </div>
              {isAdmin && (
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={50}
                  value={selectedCat.l2Threshold}
                  onChange={e => updateCategoryRuleset(selectedCat.id, { l2Threshold: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#01143F' }}
                />
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>
                Overrides default R4 ({money(rs.l2Threshold)}) · {curL2} open L2
              </div>
            </div>

            <div style={{ padding: '18px 20px', borderRight: '1px solid #EEF1F6', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>SLA target</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{selectedCat.slaMins} mins</b>
              </div>
              {isAdmin && (
                <div style={{ display: 'flex', gap: 6 }}>
                  {[30, 45, 60, 120].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateCategoryRuleset(selectedCat.id, { slaMins: m })}
                      style={{
                        padding: '4px 9px',
                        border: `1px solid ${selectedCat.slaMins === m ? '#01143F' : '#E2E6F0'}`,
                        borderRadius: 'var(--radius-control, 9px)',
                        background: selectedCat.slaMins === m ? '#F1F5F9' : '#FFFFFF',
                        color: '#01143F',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>Tier: {selectedCat.tier}</div>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>Evidence window</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{selectedCat.evidenceDays} days</b>
              </div>
              {isAdmin && (
                <div style={{ display: 'flex', gap: 6 }}>
                  {[7, 10, 15, 30].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => updateCategoryRuleset(selectedCat.id, { evidenceDays: d })}
                      style={{
                        padding: '4px 9px',
                        border: `1px solid ${selectedCat.evidenceDays === d ? '#01143F' : '#E2E6F0'}`,
                        borderRadius: 'var(--radius-control, 9px)',
                        background: selectedCat.evidenceDays === d ? '#F1F5F9' : '#FFFFFF',
                        color: '#01143F',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>{selectedCat.escalation}</div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div style={{ padding: '18px 20px', borderRight: '1px solid #EEF1F6', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>L2 escalation threshold</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{money(rs.l2Threshold)}</b>
              </div>
              {isAdmin && (
                <>
                  <input
                    type="range"
                    min={100}
                    max={600}
                    step={50}
                    value={rs.l2Threshold}
                    onChange={e => updateDraftParam(rs.id, 'l2Threshold', Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#01143F' }}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[200, 500].map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateDraftParam(rs.id, 'l2Threshold', v)}
                        style={{
                          padding: '4px 9px',
                          border: `1px solid ${rs.l2Threshold === v ? '#01143F' : '#E2E6F0'}`,
                          borderRadius: 'var(--radius-control, 9px)',
                          background: rs.l2Threshold === v ? '#F1F5F9' : '#FFFFFF',
                          color: '#01143F',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        ${v}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>
                {curL2} open L2{diff !== 0 ? ` (${diff > 0 ? '+' : ''}${diff} vs active)` : ''}
              </div>
            </div>

            <div style={{ padding: '18px 20px', borderRight: '1px solid #EEF1F6', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>Platinum Credit cap (R5)</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{money(rs.platinumCap)}</b>
              </div>
              {isAdmin && (
                <>
                  <input
                    type="range"
                    min={150}
                    max={600}
                    step={50}
                    value={rs.platinumCap}
                    onChange={e => updateDraftParam(rs.id, 'platinumCap', Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#01143F' }}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[300, 500].map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateDraftParam(rs.id, 'platinumCap', v)}
                        style={{
                          padding: '4px 9px',
                          border: `1px solid ${rs.platinumCap === v ? '#01143F' : '#E2E6F0'}`,
                          borderRadius: 'var(--radius-control, 9px)',
                          background: rs.platinumCap === v ? '#F1F5F9' : '#FFFFFF',
                          color: '#01143F',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        ${v}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>Applies to Platinum Credit cards</div>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748B' }}>Evidence timeout</span>
                <b style={{ fontSize: 20, fontWeight: 700, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{rs.timeoutDays} days</b>
              </div>
              {isAdmin && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 4,
                    padding: 3,
                    borderRadius: 'var(--radius-control, 9px)',
                    background: '#F1F5F9'
                  }}
                >
                  {[7, 15, 30].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => updateDraftParam(rs.id, 'timeoutDays', d)}
                      style={{
                        height: 30,
                        border: 0,
                        borderRadius: 'var(--radius-control, 9px)',
                        background: rs.timeoutDays === d ? '#FFFFFF' : 'transparent',
                        color: rs.timeoutDays === d ? '#01143F' : '#5B677A',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        boxShadow: rs.timeoutDays === d ? '0 1px 2px rgba(1, 20, 63, 0.08)' : 'none'
                      }}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 12, color: '#64748B' }}>Window for missing customer proof</div>
            </div>
          </div>
        )}
      </section>

      {/* Routing Rules — Ordered First-Match Policy Ledger */}
      <section
        style={{
          borderRadius: 14,
          background: '#FFFFFF',
          border: '1px solid #E2E6F0',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEF1F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#01143F', letterSpacing: '-0.01em' }}>
              Routing rules
              <span style={{ marginLeft: 8, fontSize: 13, fontWeight: 500, color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                {rs.rules.length}
              </span>
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#475569' }}>
              Checked in order from 01 down. First matching rule decides the queue.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'inline-flex', padding: 3, gap: 2, borderRadius: 'var(--radius-control, 9px)', background: '#F1F5F9', border: '1px solid #E2E8F0' }}>
              <button
                type="button"
                onClick={() => patchState({ ruleViewMode: 'truth_table' })}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  height: 28, padding: '0 10px', border: 0,
                  borderRadius: 'var(--radius-control, 9px)',
                  background: mode === 'truth_table' ? '#FFFFFF' : 'transparent',
                  boxShadow: mode === 'truth_table' ? '0 1px 2px rgba(1,20,63,0.06)' : 'none',
                  color: mode === 'truth_table' ? '#01143F' : '#64748B',
                  fontSize: 12, fontWeight: 600, cursor: 'pointer'
                }}
              >
                <Table size={13} aria-hidden="true" />
                List
              </button>
              <button
                type="button"
                onClick={() => patchState({ ruleViewMode: 'decision_tree' })}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  height: 28, padding: '0 10px', border: 0,
                  borderRadius: 'var(--radius-control, 9px)',
                  background: mode === 'decision_tree' ? '#FFFFFF' : 'transparent',
                  boxShadow: mode === 'decision_tree' ? '0 1px 2px rgba(1,20,63,0.06)' : 'none',
                  color: mode === 'decision_tree' ? '#01143F' : '#64748B',
                  fontSize: 12, fontWeight: 600, cursor: 'pointer'
                }}
              >
                <GitBranch size={13} aria-hidden="true" />
                Tree
              </button>
            </div>

            {canEditRows && (
              <button
                type="button"
                className="btn sm pri"
                onClick={() => openRuleEditorModal(rs.id, '')}
              >
                + Add rule
              </button>
            )}
          </div>
        </div>

        {mode === 'truth_table' ? (
          <div style={{ padding: '4px 20px' }}>
            {rs.rules.map((r, idx) => {
              const isLast = idx === rs.rules.length - 1;
              const dispCond = r.id === 'R4' ? `Disputed amount ≥ ${money(effThreshold)}`
                : r.id === 'R5' ? `Platinum Credit & amount ≥ ${money(rs.platinumCap)}`
                  : r.id === 'R6' ? `Missing customer evidence (${effTimeoutDays}-day window)`
                    : r.cond;
              const isL2 = r.out === 'L2';
              return (
                <div
                  key={r.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: canEditRows ? '44px minmax(0, 1.5fr) 150px minmax(0, 1fr) 168px' : '44px minmax(0, 1.5fr) 150px minmax(0, 1fr)',
                    alignItems: 'center',
                    gap: 16,
                    padding: '15px 0',
                    borderBottom: isLast ? 0 : '1px solid #EEF1F6',
                    fontSize: 13
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 34,
                      height: 26,
                      borderRadius: 'var(--radius-control, 9px)',
                      background: isLast ? '#F1F5F9' : '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#334155',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#01143F', lineHeight: 1.35 }}>
                      <span style={{ fontWeight: 500, color: '#64748B', marginRight: 6 }}>
                        {isLast ? 'Else' : 'If'}
                      </span>
                      {dispCond}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                      {r.id} · {r.name}
                    </div>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600, color: isL2 ? '#92400E' : '#022169', whiteSpace: 'nowrap' }}>
                    <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: isL2 ? '#D97706' : '#022169', flex: 'none' }} />
                    {isL2 ? 'L2 Manager' : 'L1 Analyst'}
                  </div>

                  <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.4 }}>
                    {r.lock}
                  </div>

                  {canEditRows && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                      {rs.status === 'draft' && (
                        <>
                          <button
                            type="button"
                            className="btn sm"
                            aria-label={`Move ${r.name} up`}
                            title={isLast ? 'Fallback rule must stay last.' : 'Move up in priority'}
                            disabled={idx === 0 || isLast}
                            onClick={() => moveRuleInDraft(rs.id, r.id, -1)}
                            style={{ padding: '5px 7px' }}
                          >
                            <ArrowUp size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn sm"
                            aria-label={`Move ${r.name} down`}
                            title={isLast ? 'Fallback rule must stay last.' : 'Move down in priority'}
                            disabled={idx >= rs.rules.length - 2}
                            onClick={() => moveRuleInDraft(rs.id, r.id, 1)}
                            style={{ padding: '5px 7px' }}
                          >
                            <ArrowDown size={13} aria-hidden="true" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => openRuleEditorModal(rs.id, r.id)}
                      >
                        {rs.status === 'draft' ? 'Edit' : 'Edit in draft'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: '20px 20px 26px', background: '#FAFBFD', overflowX: 'auto' }}>
            {/* Top bar: legend + optional live trace */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #E9EEF5' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 12, color: '#475569', fontWeight: 500 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: '#022169' }} />
                  Left branch · L1 Analyst
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: '#D97706' }} />
                  Right branch · L2 Manager
                </span>
              </div>

              {scopedCasesForTrace.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <label htmlFor="treeTraceSel" style={{ fontSize: 12, fontWeight: 600, color: '#64748B' }}>Test a case</label>
                  <select
                    id="treeTraceSel"
                    value={traceEnabled ? traceCaseId : ''}
                    onChange={e => {
                      if (!e.target.value) {
                        setTraceEnabled(false);
                      } else {
                        setTraceEnabled(true);
                        patchState({ ruleTraceCaseId: e.target.value });
                      }
                    }}
                    style={{ height: 32, padding: '0 10px', border: '1px solid #D8DEE9', borderRadius: 'var(--radius-control, 9px)', fontSize: 12, background: '#FFFFFF', color: '#01143F', fontVariantNumeric: 'tabular-nums' }}
                  >
                    <option value="">Off (clean view)</option>
                    {scopedCasesForTrace.map(x => (
                      <option key={x.id} value={x.id}>{x.id} · {x.rawId} ({money(x.amount)})</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div style={{ minWidth: 820, maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
              {/* Start node */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px 1fr', alignItems: 'center' }}>
                <div />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 14px',
                      borderRadius: 'var(--radius-control, 9px)',
                      background: '#01143F',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 600,
                      letterSpacing: '0.01em'
                    }}
                  >
                    <span>Incoming dispute</span>
                    <span style={{ color: '#9AACE0', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{rs.id}</span>
                  </div>
                  <div style={{ width: 1.5, height: 22, background: '#CBD5E1' }} />
                </div>
                <div />
              </div>

              {/* Branching rule rows */}
              {rs.rules.map((r, idx) => {
                const isLast = idx === rs.rules.length - 1;
                const tr = state.cases.length > 0 ? (traceById[r.id] || { st: 'skip' }) : null;
                const isMatch = tr?.st === 'match';
                const isPass = tr?.st === 'pass';
                const isSkip = tr?.st === 'skip';
                const isL2 = r.out === 'L2';
                const goLeft = !isL2;
                const dispCond = r.id === 'R4' ? `Amount ≥ ${money(effThreshold)}`
                  : r.id === 'R5' ? `Platinum Credit & ≥ ${money(rs.platinumCap)}`
                    : r.id === 'R6' ? `Missing evidence (${effTimeoutDays}d)`
                      : r.cond;

                const branchColor = isMatch ? (isL2 ? '#B45309' : '#022169') : '#94A3B8';
                const spineColor = isPass ? '#334155' : '#94A3B8';

                if (isLast) {
                  return (
                    <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '1fr 310px 1fr', alignItems: 'center', opacity: isSkip ? 0.78 : 1 }}>
                      <div />
                      <div
                        style={{
                          padding: '13px 16px',
                          borderRadius: 12,
                          background: isMatch ? '#FFFFFF' : '#F8FAFC',
                          border: isMatch ? `1.5px solid ${isL2 ? '#D97706' : '#01143F'}` : '1px solid #CBD5E1',
                          boxShadow: isMatch ? '0 6px 18px rgba(1,20,63,0.08)' : 'none',
                          textAlign: 'center'
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
                          {String(idx + 1).padStart(2, '0')} · {r.id} · Else (Default)
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#01143F', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <i aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: isL2 ? '#D97706' : '#022169' }} />
                          Route to {isL2 ? 'L2 Manager' : 'L1 Analyst'}
                        </div>
                        {isMatch && (
                          <div style={{ fontSize: 11.5, fontWeight: 600, color: '#047857', marginTop: 4 }}>Matched default</div>
                        )}
                      </div>
                      <div />
                    </div>
                  );
                }

                return (
                  <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '1fr 310px 1fr', alignItems: 'start', opacity: isSkip ? 0.78 : 1 }}>
                    {/* Left branch (L1) */}
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>
                      {goLeft ? (
                        <>
                          <div
                            style={{
                              flex: 1,
                              padding: '11px 14px',
                              borderRadius: 12,
                              background: isMatch ? '#FFFFFF' : '#F8FAFC',
                              border: isMatch ? '1.5px solid #022169' : '1px solid #CBD5E1',
                              boxShadow: isMatch ? '0 6px 18px rgba(2,33,105,0.09)' : 'none',
                              minWidth: 0
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#022169' }}>
                              <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#022169', flex: 'none' }} />
                              <span>L1 Analyst</span>
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3, lineHeight: 1.35 }}>
                              {r.lock}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', width: 52, flex: 'none', position: 'relative' }}>
                            <div style={{ width: '100%', height: isMatch ? 2 : 1.5, background: branchColor }} />
                            <span
                              style={{
                                position: 'absolute',
                                top: -16,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                fontSize: 10,
                                fontWeight: 700,
                                letterSpacing: '0.05em',
                                color: isMatch ? '#022169' : '#334155'
                              }}
                            >
                              YES
                            </span>
                          </div>
                        </>
                      ) : null}
                    </div>

                    {/* Center decision node + vertical NO spine */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div
                        style={{
                          width: '100%',
                          padding: '12px 14px',
                          borderRadius: 12,
                          background: '#FFFFFF',
                          border: isMatch ? `1.5px solid ${isL2 ? '#B45309' : '#01143F'}` : isPass ? '1px solid #475569' : '1px solid #CBD5E1',
                          boxShadow: isMatch ? '0 8px 20px rgba(1,20,63,0.08)' : '0 1px 2px rgba(1,20,63,0.03)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                            {String(idx + 1).padStart(2, '0')} · {r.id}
                          </span>
                          {tr && (
                            <span style={{ fontSize: 11, fontWeight: 600, color: isMatch ? '#047857' : isPass ? '#64748B' : '#94A3B8' }}>
                              {isMatch ? 'Matched' : isPass ? 'No' : 'Skipped'}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#01143F', lineHeight: 1.3 }}>
                          {r.name}?
                        </div>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 3, lineHeight: 1.35 }}>
                          {dispCond}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: isPass ? 2 : 1.5, height: 10, background: spineColor }} />
                        <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.06em', color: isPass ? '#0F172A' : '#475569', lineHeight: 1.2 }}>
                          NO
                        </span>
                        <div style={{ width: isPass ? 2 : 1.5, height: 12, background: spineColor }} />
                      </div>
                    </div>

                    {/* Right branch (L2) */}
                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>
                      {!goLeft ? (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', width: 52, flex: 'none', position: 'relative' }}>
                            <div style={{ width: '100%', height: isMatch ? 2 : 1.5, background: branchColor }} />
                            <span
                              style={{
                                position: 'absolute',
                                top: -16,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                fontSize: 10,
                                fontWeight: 700,
                                letterSpacing: '0.05em',
                                color: isMatch ? '#92400E' : '#334155'
                              }}
                            >
                              YES
                            </span>
                          </div>
                          <div
                            style={{
                              flex: 1,
                              padding: '11px 14px',
                              borderRadius: 12,
                              background: isMatch ? '#FFFFFF' : '#F8FAFC',
                              border: isMatch ? '1.5px solid #B45309' : '1px solid #CBD5E1',
                              boxShadow: isMatch ? '0 6px 18px rgba(217,119,6,0.12)' : 'none',
                              minWidth: 0
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#92400E' }}>
                              <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: '#D97706', flex: 'none' }} />
                              <span>L2 Manager</span>
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3, lineHeight: 1.35 }}>
                              {r.lock}
                            </div>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Admin-only bottom static table removed — managed via top Account / card profile selector */}

      {/* Collapsible Governance Metadata & Lineage */}
      <details
        style={{
          borderRadius: 14,
          background: '#FFFFFF',
          border: '1px solid #E2E6F0',
          overflow: 'hidden'
        }}
      >
        <summary style={{ padding: '13px 20px', fontSize: 13.5, fontWeight: 600, color: '#01143F', cursor: 'pointer' }}>
          Ruleset metadata &amp; audit lineage ({rs.id})
        </summary>
        <div style={{ padding: '0 18px 18px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid #EEF1F6' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, paddingTop: 14 }}>
            {[
              ['Go-live', rs.goLiveAt],
              ['Scope', rs.scope],
              ['Expiry', rs.expiryDate],
              ['Review date', rs.reviewDate],
              ['Owner(s)', rs.owners],
              ['Maker / Checker / Approver', `${rs.maker} / ${rs.checker} / ${rs.approver}`],
              ['ACLs', rs.acls],
              ['Mandate & lineage', `${rs.regulatoryMandate} · ${rs.parentId ? `From ${rs.parentId}` : 'Root'}`]
            ].map(([k, v]) => (
              <div key={k}>
                <span style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748B', marginBottom: 3 }}>{k}</span>
                <b style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A' }}>{v}</b>
              </div>
            ))}
          </div>
          <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-control, 9px)', background: '#F8FAFD', border: '1px solid #EEF1F6', fontSize: 12.5, color: '#334155' }}>
            <b>Change summary:</b> {rs.changeSummary}
          </div>
        </div>
      </details>

      {/* Operator Feedback Log */}
      <section style={{ borderRadius: 14, background: '#FFFFFF', border: '1px solid #E2E6F0', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <b style={{ fontSize: 15, fontWeight: 600, color: '#01143F' }}>Operator feedback log</b>
            <span className="badge b-amber">Planned</span>
          </div>
          <span className="mono" style={{ fontSize: 12, color: '#64748B' }}>{allFeedback.length} entries</span>
        </div>
        {allFeedback.length === 0 ? (
          <div style={{ padding: '20px 18px', fontSize: 13, color: '#5B677A' }}>
            No operator corrections captured yet. Corrections flagged via <b>Report AI error</b> appear here for human review.
          </div>
        ) : (
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
              <thead>
                <tr style={{ background: '#FAFBFE', borderBottom: '1px solid #EEF1F6', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', textAlign: 'left' }}>
                  <th style={{ padding: '10px 18px' }}>Case</th>
                  <th style={{ padding: '10px 12px' }}>Stage</th>
                  <th style={{ padding: '10px 12px' }}>Verdict</th>
                  <th style={{ padding: '10px 12px' }}>Note</th>
                  <th style={{ padding: '10px 12px' }}>Actor</th>
                  <th style={{ padding: '10px 18px', textAlign: 'right' }}>Open</th>
                </tr>
              </thead>
              <tbody>
                {allFeedback.slice().reverse().map((f, idx) => (
                  <tr key={`${f.caseId}-${idx}`} style={{ borderBottom: idx < allFeedback.length - 1 ? '1px solid #EEF1F6' : 0, fontSize: 13 }}>
                    <td className="mono" style={{ padding: '12px 18px', fontWeight: 600, color: '#01143F' }}>{f.caseId}</td>
                    <td style={{ padding: '12px', color: '#475569' }}>{f.step}</td>
                    <td style={{ padding: '12px', fontWeight: 600, color: f.verdict === 'up' ? '#047857' : '#B45309' }}>
                      {f.verdict === 'up' ? 'Verified' : 'Correction'}
                    </td>
                    <td style={{ padding: '12px', color: '#334155' }}>{f.reason}</td>
                    <td style={{ padding: '12px', color: '#475569' }}>{f.actor}</td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => go('workspace', f.caseId)}
                      >
                        Open →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
