import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Database, Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
import { buildTenSampleDisputes } from '../../data/sampleDisputes.js';
import { classifyBucket, evalRule, getActiveRuleset } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';
import {
  PARTNER_LOGO_EVENT,
  PARTNER_LOGO_KEY,
  PartnerLogo,
  readStoredPartnerLogo
} from '../shared/PartnerLogo.jsx';

export function CrmIntake() {
  const { state, go, toast, loadSampleDisputes, resetWorkspaceData } = useNora();
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [expandedPreviewId, setExpandedPreviewId] = useState(null);
  const [hasCustomLogo, setHasCustomLogo] = useState(() => Boolean(readStoredPartnerLogo()));
  const [logoDragActive, setLogoDragActive] = useState(false);
  const logoInputRef = useRef(null);

  const processLogoFile = file => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
      toast('Please upload a PNG, JPG, WebP, or SVG image.');
      return;
    }
    if (file.size > 500 * 1024) {
      toast('Logo must be 500 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        window.localStorage.setItem(PARTNER_LOGO_KEY, String(reader.result || ''));
        setHasCustomLogo(true);
        window.dispatchEvent(new Event(PARTNER_LOGO_EVENT));
        toast('Partner logo updated in this browser.');
      } catch {
        toast('Could not save logo — browser storage is full.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    processLogoFile(file);
  };

  const handleLogoDrop = e => {
    e.preventDefault();
    setLogoDragActive(false);
    processLogoFile(e.dataTransfer?.files?.[0]);
  };

  const handleLogoReset = () => {
    try {
      window.localStorage.removeItem(PARTNER_LOGO_KEY);
    } catch {
      // ignore storage errors
    }
    setHasCustomLogo(false);
    window.dispatchEvent(new Event(PARTNER_LOGO_EVENT));
    toast('Partner logo reset to Thembian.');
  };

  const activeRs = getActiveRuleset(state);
  const cases = state.cases || [];
  const openCount = cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer').length;
  const totalAmt = cases.reduce((sum, c) => sum + (c.amount || 0), 0);

  const previewCases = useMemo(
    () => (showPreview ? buildTenSampleDisputes(state) : []),
    [showPreview, state]
  );

  const handleConfirmReset = () => {
    resetWorkspaceData();
    setConfirmReset(false);
  };

  const handleLoad = () => {
    loadSampleDisputes();
    setShowPreview(false);
    setExpandedPreviewId(null);
  };

  const isConfigTab = state.intakeTab === 'config';

  if (isConfigTab) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <small style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
            ADMIN CONFIGURATION
          </small>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading, var(--font))', fontSize: 32, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.08, color: '#01143F' }}>
            Configuration<span style={{ color: '#FFAB4C' }}>.</span>
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#5B677A' }}>
            Customize partner branding shown on the login screen and workspace topbar.
          </p>
        </div>

        <section
          style={{
            padding: 22,
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid #E2E6F0',
            display: 'flex',
            flexDirection: 'column',
            gap: 18
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#01143F' }}>
                  Partner logo
                </h3>
                <span className={`badge ${hasCustomLogo ? 'b-ok' : 'b-blue'}`}>
                  {hasCustomLogo ? 'Custom active' : 'Default · Thembian'}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#5B677A' }}>
                Drag &amp; drop an image below or click Upload. Saved in this browser (max 500 KB · PNG, JPG, WebP, or SVG).
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoUpload}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="btn pri"
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload size={14} strokeWidth={2} aria-hidden="true" />
                <span>Upload logo</span>
              </button>
              {hasCustomLogo && (
                <button
                  type="button"
                  className="btn bad"
                  onClick={handleLogoReset}
                >
                  Reset to Thembian
                </button>
              )}
            </div>
          </div>

          <div
            onDragOver={e => { e.preventDefault(); setLogoDragActive(true); }}
            onDragLeave={() => setLogoDragActive(false)}
            onDrop={handleLogoDrop}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 14,
              padding: 16,
              borderRadius: 12,
              border: logoDragActive ? '2px dashed #022169' : '1.5px dashed #CBD5E1',
              background: logoDragActive ? '#EFF4FF' : '#F8FAFC',
              transition: 'border-color 140ms ease, background 140ms ease'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B' }}>
                Topbar preview (Light)
              </span>
              <div style={{ height: 68, padding: '0 18px', borderRadius: 10, border: '1px solid #E2E6F0', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#64748B' }}>Workspace</span>
                <PartnerLogo height={32} variant="light" />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B' }}>
                Login preview (Dark)
              </span>
              <div style={{ height: 68, padding: '0 18px', borderRadius: 10, border: '1px solid #0A2558', background: '#01143F', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.02em' }}>nora<span style={{ color: '#FFAB4C' }}>.</span></span>
                <PartnerLogo height={30} variant="dark" />
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <small style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B', marginBottom: 4 }}>
            ADMIN INTAKE
          </small>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading, var(--font))', fontSize: 32, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.08, color: '#01143F' }}>
            Data intake<span style={{ color: '#FFAB4C' }}>.</span>
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#5B677A' }}>
            Load 10 sample disputes into browser storage or reset case data. Rulesets stay intact.
          </p>
        </div>

        {state.role !== 'RULES' && (
          <button
            type="button"
            onClick={() => go('queue')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              height: 36,
              padding: '0 14px',
              border: '1px solid #D8DEE9',
              borderRadius: 'var(--radius-control, 9px)',
              background: '#FFFFFF',
              color: '#01143F',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <span>Open queue</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Primary Action Grid: Load 10 Sample Cases + Reset */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', gap: 14, alignItems: 'stretch' }}>
        <section
          style={{
            padding: 22,
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid #E2E6F0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <b style={{ display: 'block', fontSize: 16, fontWeight: 600, color: '#01143F' }}>
                Seed 10 fresh disputes
              </b>
              <p style={{ margin: '5px 0 0', fontSize: 13, lineHeight: 1.5, color: '#5B677A', maxWidth: 520 }}>
                Creates 10 fresh, unworked opaque CRM cases (all <b>open · v1</b>, no pre-written email drafts) across Red, Amber, Green, EN &amp; ES. Only <b>Step 09 routing rules</b> run at intake — you review each case and generate drafts step by step inside NORA.
              </p>
            </div>
            <Database size={20} style={{ color: '#022169', flex: 'none' }} aria-hidden="true" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12.5, color: '#475569' }}>
              <span><b style={{ color: '#01143F' }}>{cases.length}</b> stored</span>
              <span><b style={{ color: '#01143F' }}>{openCount}</b> open</span>
              <span><b style={{ color: '#01143F' }}>{money(totalAmt)}</b> total</span>
              <span>Ruleset <b style={{ color: '#01143F' }}>{activeRs ? activeRs.id : '—'}</b></span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={() => setShowPreview(prev => !prev)}
              >
                {showPreview ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span>{showPreview ? 'Hide preview' : 'Preview sample data'}</span>
              </button>

              <button
                type="button"
                className="btn pri"
                onClick={handleLoad}
              >
                <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Load 10 sample disputes</span>
              </button>
            </div>
          </div>
        </section>

        <section
          style={{
            padding: 22,
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid #E2E6F0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 14
          }}
        >
          <div>
            <b style={{ display: 'block', fontSize: 16, fontWeight: 600, color: '#01143F' }}>
              Reset workspace data
            </b>
            <p style={{ margin: '5px 0 0', fontSize: 13, lineHeight: 1.5, color: '#5B677A' }}>
              Deletes all dispute records from <code className="mono">localStorage</code> so you can start completely fresh. Your rulesets stay intact.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              disabled={cases.length === 0}
              onClick={() => setConfirmReset(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                height: 40,
                padding: '0 14px',
                border: '1px solid #FECACA',
                borderRadius: 'var(--radius-control, 9px)',
                background: cases.length === 0 ? '#F8FAFC' : '#FEF2F2',
                color: cases.length === 0 ? '#94A3B8' : '#B91C1C',
                fontSize: 13,
                fontWeight: 600,
                cursor: cases.length === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Reset all data</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={handleConfirmReset}
                style={{
                  flex: 1,
                  height: 40,
                  border: 0,
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#B91C1C',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Delete {cases.length} cases
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                style={{
                  height: 40,
                  padding: '0 12px',
                  border: '1px solid #D8DEE9',
                  borderRadius: 'var(--radius-control, 9px)',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Optional read-only preview before seeding */}
      {showPreview && (
        <section
          style={{
            borderRadius: 14,
            background: '#FFFFFF',
            border: '1px solid #D8DEE9',
            overflow: 'hidden'
          }}
        >
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <b style={{ fontSize: 15, fontWeight: 600, color: '#01143F' }}>Sample batch preview</b>
              <span style={{ marginLeft: 10, fontSize: 12, color: '#64748B' }}>
                Read-only · not saved to localStorage yet · click a row to inspect message &amp; draft
              </span>
            </div>
            <span className="mono" style={{ fontSize: 12, color: '#475569' }}>
              {previewCases.length} records · {money(previewCases.reduce((s, c) => s + (c.amount || 0), 0))} total
            </span>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820 }}>
              <thead>
                <tr style={{ background: '#FAFBFE', borderBottom: '1px solid #EEF1F6', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', textAlign: 'left' }}>
                  <th style={{ padding: '10px 18px' }}>Case</th>
                  <th style={{ padding: '10px 12px' }}>Account / Card</th>
                  <th style={{ padding: '10px 12px' }}>Channel</th>
                  <th style={{ padding: '10px 12px' }}>Rule → Queue</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 18px', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {previewCases.map(c => {
                  const b = classifyBucket(c);
                  const dot = b === 'red' ? '#DC2626' : b === 'green' ? '#059669' : '#D97706';
                  const rule = evalRule(c, state.l2Threshold, null, state);
                  const open = expandedPreviewId === c.id;
                  return (
                    <React.Fragment key={c.id}>
                      <tr
                        onClick={() => setExpandedPreviewId(open ? null : c.id)}
                        style={{ borderBottom: '1px solid #EEF1F6', cursor: 'pointer', fontSize: 13, background: open ? '#F8FAFC' : '#FFFFFF' }}
                      >
                        <td style={{ padding: '11px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {open ? <ChevronDown size={14} style={{ color: '#64748B', flex: 'none' }} /> : <ChevronRight size={14} style={{ color: '#64748B', flex: 'none' }} />}
                            <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: dot, flex: 'none' }} />
                            <b className="mono" style={{ color: '#01143F' }}>{c.id}</b>
                            <span style={{ color: '#334155' }}>{c.title}</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 12px', color: '#475569' }}>{c.cardType || c.segment}</td>
                        <td style={{ padding: '11px 12px', fontSize: 12, color: '#475569' }}>{c.channel} ({c.lang})</td>
                        <td className="mono" style={{ padding: '11px 12px', fontSize: 12, color: '#334155' }}>
                          {rule.id} → {rule.queue}
                        </td>
                        <td style={{ padding: '11px 12px', fontSize: 12, color: '#475569' }}>{c.status.replace(/_/g, ' ')}</td>
                        <td className="mono" style={{ padding: '11px 18px', textAlign: 'right', fontWeight: 600, color: '#01143F' }}>
                          {money(c.amount)}
                        </td>
                      </tr>
                      {open && (
                        <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #EEF1F6' }}>
                          <td colSpan={6} style={{ padding: '14px 24px 16px 44px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', marginBottom: 6 }}>
                                  CRM message ({c.rawId})
                                </div>
                                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#1E293B', whiteSpace: 'pre-wrap' }}>
                                  {c.msg}
                                </p>
                              </div>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', marginBottom: 6 }}>
                                  Reply draft
                                </div>
                                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#64748B' }}>
                                  Empty on intake — draft is generated only when you open the case and work on it.
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Stored cases preview */}
      <section
        style={{
          borderRadius: 14,
          background: '#FFFFFF',
          border: '1px solid #E2E6F0',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EEF1F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <b style={{ fontSize: 15, fontWeight: 600, color: '#01143F' }}>Stored disputes</b>
          <span className="mono" style={{ fontSize: 12, color: '#64748B' }}>{cases.length} in localStorage</span>
        </div>

        {cases.length === 0 ? (
          <div style={{ padding: '44px 20px', textAlign: 'center', color: '#64748B', fontSize: 13.5 }}>
            No disputes in storage yet. Click <b style={{ color: '#01143F' }}>Load 10 sample disputes</b> above to populate the workspace.
          </div>
        ) : (
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
              <thead>
                <tr style={{ background: '#FAFBFE', borderBottom: '1px solid #EEF1F6', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', textAlign: 'left' }}>
                  <th style={{ padding: '10px 18px' }}>Case</th>
                  <th style={{ padding: '10px 12px' }}>Account / Card</th>
                  <th style={{ padding: '10px 12px' }}>Rule → Queue</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 18px', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {cases.slice(0, 20).map(c => {
                  const b = classifyBucket(c);
                  const dot = b === 'red' ? '#DC2626' : b === 'green' ? '#059669' : '#D97706';
                  const rule = evalRule(c, state.l2Threshold, null, state);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => go('workspace', c.id)}
                      style={{ borderBottom: '1px solid #EEF1F6', cursor: 'pointer', fontSize: 13 }}
                    >
                      <td style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: dot, flex: 'none' }} />
                          <b className="mono" style={{ color: '#01143F' }}>{c.id}</b>
                          <span style={{ color: '#475569' }}>{c.title}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px', color: '#475569' }}>{c.cardType || c.segment}</td>
                      <td className="mono" style={{ padding: '12px', fontSize: 12, color: '#334155' }}>
                        {rule.id} → {rule.queue}
                      </td>
                      <td style={{ padding: '12px', fontSize: 12, color: '#475569' }}>
                        {c.status === 'open'
                          ? (c.noraAnalyzed === false || (!c.noraAnalyzed && !String(c.draft || '').trim())
                            ? 'New · Unreviewed'
                            : 'Ready for review')
                          : c.status.replace(/_/g, ' ')}
                      </td>
                      <td className="mono" style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600, color: '#01143F' }}>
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
    </div>
  );
}
