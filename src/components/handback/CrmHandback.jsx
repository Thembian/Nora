import React from 'react';
import { useNora } from '../../state/NoraContext.jsx';

export function CrmHandback() {
  const { state, go } = useNora();
  const list = state.cases.filter(c => c.status === 'crm_handback' || c.status === 'delivered');
  const rated = state.cases.filter(c => c.rating !== null);
  const avgCsat = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : '4.6';
  const v2Count = state.cases.filter(c => c.version > 1).length;
  const v2Pct = ((v2Count / Math.max(1, state.cases.length)) * 100).toFixed(1) + '%';
  const flaggedCnt = state.cases.filter(c => (c.feedback || []).some(f => f.verdict === 'down')).length;
  const noraAcc = (((state.cases.length - flaggedCnt) / Math.max(1, state.cases.length)) * 100).toFixed(1) + '%';

  return (
    <>
      <div className="alert blue">
        <div>
          <b>CRM Return-Feed &amp; Effectiveness Loop:</b> Northbridge CRM delivers approved replies, captures customer closure CSAT (1–5★) + Accept/Reject (<code>v2</code>), and syncs feedback back to measure Nora &amp; human performance.
        </div>
      </div>

      <div className="info-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <div className="info-tile"><span>CRM Synced Signals</span><b>CSAT ★ · Accept/v2 · Time</b></div>
        <div className="info-tile"><span>Nora First-Pass Accuracy</span><b style={{ color: 'var(--ok)' }}>{noraAcc}</b></div>
        <div className="info-tile"><span>Avg Closure CSAT</span><b style={{ color: 'var(--navy)' }}>{avgCsat}★ ({rated.length} rated)</b></div>
        <div className="info-tile"><span>v2 Customer Reopen Rate</span><b style={{ color: 'var(--warn)' }}>{v2Pct} ({v2Count} case)</b></div>
      </div>

      <div className="card">
        <div className="card-h"><h3>CRM Handback Status</h3><span className="badge b-ok">Auto-Poll Active</span></div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>Case ID</th><th>CRM Profile</th><th>Channel</th><th>Recipient Check</th><th>CRM Sync Status</th><th>Rating</th><th className="r">Record</th></tr>
            </thead>
            <tbody>
              {list.length ? list.map(c => (
                <tr key={c.id}>
                  <td className="mono"><b>{c.id}</b></td>
                  <td>{c.segment} · {c.cardType || 'Standard'}</td>
                  <td>{c.channel} ({c.lang})</td>
                  <td><span className="badge b-ok">✓ Verified</span></td>
                  <td>
                    <span className={`badge ${c.status === 'crm_handback' ? 'b-amber' : 'b-ok'}`}>
                      {c.status === 'crm_handback' ? 'Queued for CRM Sync' : 'Delivered by CRM'}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                      {c.status === 'crm_handback' ? 'Waiting for CRM pickup' : 'Delivered via CRM'}
                    </div>
                  </td>
                  <td>{c.rating ? <span className="badge b-amber">{c.rating}★</span> : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                  <td className="r"><button type="button" className="btn sm" onClick={() => go('workspace', c.id)}>View Case</button></td>
                </tr>
              )) : (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>No outbound resolutions pending CRM sync.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
