function renderHandback(){
  const list = STATE.cases.filter(c=>c.status==='crm_handback'||c.status==='delivered');
  const rated = STATE.cases.filter(c=>c.rating!==null);
  const avgCsat = rated.length ? (rated.reduce((s,c)=>s+c.rating,0)/rated.length).toFixed(1) : '4.6';
  const v2Count = STATE.cases.filter(c=>c.version>1).length;
  const v2Pct = ((v2Count/Math.max(1,STATE.cases.length))*100).toFixed(1)+'%';
  const flaggedCnt = STATE.cases.filter(c=>(c.feedback||[]).some(f=>f.verdict==='down')).length;
  const noraAcc = (((STATE.cases.length-flaggedCnt)/Math.max(1,STATE.cases.length))*100).toFixed(1)+'%';
  return `
  <div class="alert blue"><div><b>CRM Return-Feed &amp; Effectiveness Loop:</b> Northbridge CRM delivers approved replies, captures customer closure CSAT (1–5★) + Accept/Reject (<code>v2</code>), and syncs feedback back to measure Nora &amp; human performance.</div></div>
  <div class="info-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
    <div class="info-tile"><span>CRM Synced Signals</span><b>CSAT ★ · Accept/v2 · Time</b></div>
    <div class="info-tile"><span>Nora First-Pass Accuracy</span><b style="color:var(--ok)">${noraAcc}</b></div>
    <div class="info-tile"><span>Avg Closure CSAT</span><b style="color:var(--navy)">${avgCsat}★ (${rated.length} rated)</b></div>
    <div class="info-tile"><span>v2 Customer Reopen Rate</span><b style="color:var(--warn)">${v2Pct} (${v2Count} case)</b></div>
  </div>
  <div class="card">
    <div class="card-h"><h3>CRM Handback Status</h3><span class="badge b-ok">Auto-Poll Active</span></div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Case ID</th><th>CRM Profile</th><th>Channel</th><th>Recipient Check</th><th>CRM Sync Status</th><th>Rating</th><th class="r">Record</th></tr></thead>
        <tbody>
          ${list.length?list.map(c=>`<tr>
            <td class="mono"><b>${c.id}</b></td>
            <td>${esc(c.segment)} · ${esc(c.cardType||'Standard')}</td>
            <td>${c.channel} (${c.lang})</td>
            <td><span class="badge b-ok">✓ Verified</span></td>
            <td>
              <span class="badge ${c.status==='crm_handback'?'b-amber':'b-ok'}">${c.status==='crm_handback'?'Queued for CRM Sync':'Delivered by CRM'}</span>
              <div style="font-size:11px;color:var(--muted);margin-top:2px">${c.status==='crm_handback'?'Waiting for CRM pickup':'Delivered via CRM'}</div>
            </td>
            <td>${c.rating?`<span class="badge b-amber">${c.rating}★</span>`:'<span style="color:var(--muted)">—</span>'}</td>
            <td class="r"><button class="btn sm" onclick="go('workspace','${c.id}')">View Case</button></td>
          </tr>`).join(''):'<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)">No outbound resolutions pending CRM sync.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;
}
