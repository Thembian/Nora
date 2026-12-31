import React from 'react';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

const R = 'var(--radius-control, 9px)';

const dotStyle = (color) => ({
  display: 'inline-block',
  width: 7,
  height: 7,
  borderRadius: '50%',
  background: color,
  flexShrink: 0
});

const thStyle = {
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: '#64748B',
  borderBottom: '1px solid #EEF1F6',
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '13px 14px',
  fontSize: 13,
  color: '#0F172A',
  borderBottom: '1px solid #F1F5F9',
  verticalAlign: 'middle'
};

export function CrmHandback() {
  const { state, go, patchState, setModal } = useNora();
  const isAdmin = state.role === 'RULES';
  const total = state.cases.length;
  const list = state.cases.filter(c => c.status === 'crm_handback' || c.status === 'delivered');
  const queuedCount = list.filter(c => c.status === 'crm_handback').length;
  const deliveredCount = list.filter(c => c.status === 'delivered').length;
  const rated = state.cases.filter(c => c.rating !== null && c.rating !== undefined);
  const avgCsat = rated.length
    ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1)
    : null;
  const v2Count = state.cases.filter(c => (c.version || 1) > 1).length;
  const v2Pct = total ? `${((v2Count / total) * 100).toFixed(1)}%` : '0%';
  const flaggedCount = state.cases.filter(c => (c.feedback || []).some(f => f.verdict === 'down')).length;
  const noraAcc = total ? `${(((total - flaggedCount) / total) * 100).toFixed(1)}%` : '—';

  const metrics = [
    {
      label: 'Queued for sync',
      value: String(queuedCount),
      note: 'Approved replies waiting for CRM pickup',
      color: queuedCount > 0 ? '#D97706' : '#0F172A'
    },
    {
      label: 'Delivered by CRM',
      value: String(deliveredCount),
      note: 'Official status recorded upstream',
      color: '#059669'
    },
    {
      label: 'First-pass accuracy',
      value: noraAcc,
      note: total ? `${flaggedCount} flagged of ${total} cases` : 'No disputes loaded yet',
      color: '#01143F'
    },
    {
      label: 'Avg CSAT / v2 reopen',
      value: avgCsat ? `${avgCsat} / 5` : '—',
      note: `${rated.length} rated · ${v2Pct} reopened (${v2Count})`,
      color: '#0F172A'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: "var(--font-body, 'Inter', system-ui, -apple-system, sans-serif)" }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#64748B', marginBottom: 6 }}>
            CRM Handback · Steps 12–14
          </div>
          <h1 style={{ margin: 0, fontSize: 32, lineHeight: 1.12, fontWeight: 700, letterSpacing: '-0.03em', color: '#01143F' }}>
            Handback queue<span style={{ color: '#FFAB4C' }}>.</span>
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#64748B', maxWidth: 640 }}>
            Northbridge CRM delivers approved replies, records closure ratings and v2 reopens, and returns outcomes to this queue.
          </p>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderRadius: R, border: '1px solid #E2E8F0', background: '#FFFFFF', fontSize: 12, fontWeight: 500, color: '#334155' }}>
          <span style={dotStyle('#059669')} aria-hidden="true" />
          Auto-poll active
        </div>
      </header>

      {/* Unified 4-column frosted-glass KPI tray */}
      <section
        aria-label="CRM handback summary"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 6,
          padding: 6,
          background: 'linear-gradient(180deg, rgba(220, 228, 240, 0.65) 0%, rgba(235, 240, 248, 0.78) 100%)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: '1px solid #C5CFE0',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 1px 3px rgba(1, 20, 63, 0.05)',
          borderRadius: 15
        }}
      >
        {metrics.map((m) => (
          <div
            key={m.label}
            style={{
              padding: '15px 18px',
              borderRadius: 10,
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFE 100%)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(148, 163, 184, 0.34)',
              boxShadow: '0 4px 12px -6px rgba(1, 20, 63, 0.14), 0 1px 2px rgba(1, 20, 63, 0.04), inset 0 1px 0 #FFFFFF',
              minWidth: 0
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 8 }}>{m.label}</div>
            <div style={{ fontSize: 28, lineHeight: 1.08, fontWeight: 700, letterSpacing: '-0.025em', color: m.color, fontVariantNumeric: 'tabular-nums' }}>
              {m.value}
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>{m.note}</div>
          </div>
        ))}
      </section>

      {/* Flat hairline table */}
      <section
        style={{
          background: '#FFFFFF',
          border: '1px solid #E5E9F0',
          borderRadius: 14,
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #EEF1F6' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#01143F' }}>Outbound sync log</h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
              {list.length} {list.length === 1 ? 'case' : 'cases'} in return feed
            </p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#FAFBFC' }}>
                <th style={thStyle}>Case</th>
                <th style={thStyle}>Account / Card</th>
                <th style={thStyle}>Channel</th>
                <th style={thStyle}>Recipient</th>
                <th style={thStyle}>Sync status</th>
                <th style={thStyle}>Rating</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.length ? list.map(c => {
                const queued = c.status === 'crm_handback';
                return (
                  <tr key={c.id}>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 600, color: '#01143F', fontVariantNumeric: 'tabular-nums' }}>{c.id}</div>
                      <div style={{ fontSize: 12, color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>{c.rawId} · {money(c.amount)}</div>
                    </td>
                    <td style={{ ...tdStyle, color: '#334155' }}>
                      {c.segment || 'Retail'} · {c.cardType || 'Standard'}
                    </td>
                    <td style={{ ...tdStyle, color: '#334155' }}>
                      {c.channel} ({c.lang})
                    </td>
                    <td style={tdStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, color: '#065F46' }}>
                        <span style={dotStyle('#059669')} aria-hidden="true" />
                        Verified
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: queued ? '#92400E' : '#065F46' }}>
                        <span style={dotStyle(queued ? '#D97706' : '#059669')} aria-hidden="true" />
                        {queued ? 'Queued for CRM pickup' : 'Delivered by CRM'}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        {queued ? 'Awaiting upstream sync' : `Version v${c.version || 1} synced`}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, fontVariantNumeric: 'tabular-nums', color: '#334155' }}>
                      {c.rating ? (
                        <span style={{ fontWeight: 600, color: '#01143F' }}>{c.rating} / 5</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            patchState({ handoffRating: 5 });
                            setModal({ type: 'handoff', caseId: c.id });
                          }}
                          style={{
                            height: 28,
                            padding: '0 10px',
                            borderRadius: R,
                            border: '1px solid #CBD5E1',
                            background: '#FFFFFF',
                            color: '#01143F',
                            fontSize: 11.5,
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Add rating
                        </button>
                      )}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => go('workspace', c.id)}
                        style={{
                          height: 32,
                          padding: '0 12px',
                          borderRadius: R,
                          border: '1px solid #D8DEE9',
                          background: '#FFFFFF',
                          color: '#01143F',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        View case →
                      </button>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={7} style={{ padding: '44px 20px', textAlign: 'center' }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#01143F', marginBottom: 4 }}>
                      {total ? 'No outbound replies queued for CRM sync' : 'No disputes loaded yet'}
                    </div>
                    <div style={{ fontSize: 13, color: '#64748B', marginBottom: 16 }}>
                      {total
                        ? 'Approved resolutions will appear here automatically before CRM pickup.'
                        : isAdmin
                          ? 'Load sample disputes from Admin Intake to test the handback loop.'
                          : 'Waiting for an administrator to ingest disputes from CRM.'}
                    </div>
                    {total ? (
                      <button
                        type="button"
                        onClick={() => go('queue')}
                        style={{
                          height: 34,
                          padding: '0 14px',
                          borderRadius: R,
                          border: '1px solid #D8DEE9',
                          background: '#FFFFFF',
                          color: '#01143F',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Open Disputes queue
                      </button>
                    ) : isAdmin ? (
                      <button
                        type="button"
                        onClick={() => go('intake')}
                        style={{
                          height: 34,
                          padding: '0 14px',
                          borderRadius: R,
                          border: 0,
                          background: '#01143F',
                          color: '#FFFFFF',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Go to Intake
                      </button>
                    ) : null}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
