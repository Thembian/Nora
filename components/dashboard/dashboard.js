function dashSparkSvg(vals, col){
  const max = Math.max(...vals), min = Math.min(...vals), span = Math.max(1, max - min);
  const pts = vals.map((v,i)=>{
    const x = 2 + i*(64/Math.max(1, vals.length-1));
    const y = 21 - ((v - min)/span)*18;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="kpi-spark" viewBox="0 0 68 24" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

function dashAreaSvg(vals, maxV, col, fillCol, labels, targetVal){
  const W = 380, H = 152, padL = 34, padR = 12, padT = 14, padB = 24;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yTicks = [0, Math.round(maxV/2), maxV];
  const grid = yTicks.map(t=>{
    const y = padT + plotH - (t/maxV)*plotH;
    return `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="${t===0?'':'3 3'}"/><text x="${padL-6}" y="${y+3}" font-size="9.5" fill="#64748B" text-anchor="end">${t}</text>`;
  }).join('');
  const coords = vals.map((v,i)=>{
    const x = padL + i*(plotW/Math.max(1, vals.length-1));
    const y = padT + plotH - (Math.min(maxV, v)/maxV)*plotH;
    return [x, y, v];
  });
  const pts = coords.map(c=>`${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
  const areaPts = `${padL},${padT+plotH} ${pts} ${coords[coords.length-1][0].toFixed(1)},${padT+plotH}`;
  const targetLine = targetVal !== undefined ? (()=>{
    const ty = padT + plotH - (targetVal/maxV)*plotH;
    return `<line x1="${padL}" y1="${ty}" x2="${W-padR}" y2="${ty}" stroke="#DC2626" stroke-dasharray="4 3" stroke-width="1.2"/>`;
  })() : '';
  const dots = coords.map((c,i)=>`<circle cx="${c[0]}" cy="${c[1]}" r="3.2" fill="${col}" stroke="#fff" stroke-width="1.5"><title>${labels[i]}: ${c[2]}</title></circle><text x="${c[0]}" y="${H-6}" text-anchor="middle" font-size="9.5" fill="#64748B">${labels[i]}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}${targetLine}<polygon points="${areaPts}" fill="${fillCol}" opacity="0.18"/><polyline fill="none" stroke="${col}" stroke-width="2.2" points="${pts}"/>${dots}</svg>`;
}

function renderDashCommandBar(showGranularity){
  const openCases = STATE.cases.filter(c=>c.status==='open'||c.status==='awaiting_customer');
  const bCounts = {
    red: openCases.filter(c=>classifyBucket(c)==='red'),
    amber: openCases.filter(c=>classifyBucket(c)==='amber'),
    green: openCases.filter(c=>classifyBucket(c)==='green')
  };
  const bAmt = k => bCounts[k].reduce((s,c)=>s+c.amount,0);
  const mode = STATE.dashMode || 'command';
  const defMode = getDefaultDashboard();
  const isDef = mode === defMode;

  return `
  <div class="dash-cmd">
    <div class="dash-pulse-pills">
      <span class="dash-pulse-lbl">Live Queue Pulse</span>
      <button type="button" class="pulse-pill red" onclick="STATE.qBucket='red';go('queue')"><i></i> Red · ${bCounts.red.length} <span class="mono" style="color:var(--muted)">(${money(bAmt('red'))})</span></button>
      <button type="button" class="pulse-pill amber" onclick="STATE.qBucket='amber';go('queue')"><i></i> Amber · ${bCounts.amber.length} <span class="mono" style="color:var(--muted)">(${money(bAmt('amber'))})</span></button>
      <button type="button" class="pulse-pill green" onclick="STATE.qBucket='green';go('queue')"><i></i> Green · ${bCounts.green.length} <span class="mono" style="color:var(--muted)">(${money(bAmt('green'))})</span></button>
    </div>

    <div class="dash-cmd-right">
      ${showGranularity ? `
        <div class="seg" role="group" aria-label="Dashboard timeframe">
          ${['Hour','Day','Month','Year'].map(g=>`<button type="button" class="${STATE.granularity===g?'on':''}" onclick="STATE.granularity='${g}';render()">${g}</button>`).join('')}
        </div>` : ''}
      <button type="button" class="btn pri sm" onclick="STATE.qBucket='red';go('queue')">Work Red Bucket →</button>
    </div>
  </div>

  <div class="dash-float-widget" role="region" aria-label="Dashboard view switcher">
    <label for="dashModeSel" class="dash-float-lbl">Dashboard</label>
    <select id="dashModeSel" class="dash-select" onchange="STATE.dashMode=this.value;render()">
      <option value="command" ${mode==='command'?'selected':''}>Executive Command Center</option>
      <option value="triage_ops" ${mode==='triage_ops'?'selected':''}>Triage &amp; SLA Operations Floor</option>
      <option value="ai_quality" ${mode==='ai_quality'?'selected':''}>Nora AI &amp; Quality Scorecard</option>
      <option value="financial_risk" ${mode==='financial_risk'?'selected':''}>Financial Exposure &amp; Legal Risk</option>
      <option value="customer_cx" ${mode==='customer_cx'?'selected':''}>Customer Experience &amp; Closure Pulse</option>
    </select>
    ${isDef
      ? `<span class="dash-default-ok" title="This dashboard loads automatically">✓ Default</span>`
      : `<button type="button" class="dash-default-btn" onclick="setDefaultDashboard('${mode}')">Set Default</button>`}
  </div>`;
}

function renderDashboardCommand(){
  const d = DASH_SERIES[STATE.granularity];
  const openCases = STATE.cases.filter(c=>c.status==='open'||c.status==='awaiting_customer');
  const openCount = openCases.length;
  const openExposure = openCases.reduce((s,c)=>s+c.amount,0);
  const urgentSlaCount = openCases.filter(c=>c.status==='open'&&c.slaMinsLeft<=30).length;
  const handbackCount = STATE.cases.filter(c=>c.status==='crm_handback').length;
  const v2Count = STATE.cases.filter(c=>c.version>1).length;
  const rated = STATE.cases.filter(c=>c.rating!==null);
  const unsatCount = rated.filter(c=>c.rating<=2).length;
  const liveUnsatPct = rated.length ? ((unsatCount/rated.length)*100).toFixed(1)+'%' : d.kpi.unsat;

  const bCounts = {
    red: openCases.filter(c=>classifyBucket(c)==='red'),
    amber: openCases.filter(c=>classifyBucket(c)==='amber'),
    green: openCases.filter(c=>classifyBucket(c)==='green')
  };
  const totalOpen = Math.max(1, openCount);
  const bPct = k => Math.round((bCounts[k].length / totalOpen) * 100);
  const bAmt = k => bCounts[k].reduce((s,c)=>s+c.amount,0);

  const sentCounts = [
    { lbl:'1/3 · Calm', cnt:openCases.filter(c=>getSentiment(c).key==='Calm').length, fill:'#047857' },
    { lbl:'2/3 · Frustrated', cnt:openCases.filter(c=>getSentiment(c).key==='Frustrated').length, fill:'#f6a64c' },
    { lbl:'3/3 · Angry', cnt:openCases.filter(c=>getSentiment(c).key==='Angry').length, fill:'#991B1B' }
  ];

  const maxV = Math.max(...d.handled, 1);
  const yTop = Math.ceil(maxV * 1.15);
  const W = 620, H = 205, padL = 44, padR = 12, padT = 18, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yGrid = [0, 0.5, 1].map(f=>{
    const val = Math.round(yTop * f);
    const y = padT + plotH - f * plotH;
    return `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="${f===0?'':'3 3'}"/><text x="${padL-6}" y="${y+3}" font-size="10" fill="#64748B" text-anchor="end">${val>=1000?(val/1000).toFixed(1)+'k':val}</text>`;
  }).join('');
  const slotW = plotW / d.labels.length;
  const bw = Math.min(34, Math.max(14, Math.floor(slotW * 0.44)));
  const bars = d.labels.map((lbl,i)=>{
    const x = padL + i*slotW + (slotW - (bw + 12))/2;
    const h1 = Math.max(3, Math.round((d.handled[i]/yTop)*plotH));
    const y1 = padT + plotH - h1;
    const h2 = Math.max(4, Math.round((d.open[i]/yTop)*plotH*3));
    const y2 = padT + plotH - Math.min(plotH, h2);
    const valLbl = d.handled[i] >= 1000 ? (d.handled[i]/1000).toFixed(1)+'k' : d.handled[i];
    return `
      <rect x="${x}" y="${y1}" width="${bw}" height="${h1}" rx="3" fill="#072462" opacity="0.92"><title>${lbl} Handled: ${d.handled[i]}</title></rect>
      <text x="${x+bw/2}" y="${y1-4}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#072462">${valLbl}</text>
      <rect x="${x+bw+3}" y="${y2}" width="9" height="${Math.min(plotH, h2)}" rx="2" fill="#f6a64c"><title>${lbl} Open: ${d.open[i]}</title></rect>
      <text x="${x+bw/2+4}" y="${H-8}" text-anchor="middle" font-size="10.5" fill="#64748B">${lbl}</text>
    `;
  }).join('');

  const radarTab = STATE.dashRadarTab || 'urgent';
  const radarPool = openCases.filter(c=>{
    if(radarTab==='urgent') return classifyBucket(c)==='red';
    if(radarTab==='awaiting') return c.status==='awaiting_customer';
    if(radarTab==='v2') return c.version>1;
    return c.uc || classifyBucket(c)==='red';
  });

  const accVal = parseFloat(d.kpi.acc) || 95;
  const agreeVal = parseFloat(d.kpi.agree) || 89;
  const l1Val = parseInt(d.kpi.l1u, 10) || 71;
  const l2Val = parseInt(d.kpi.l2u, 10) || 78;

  return `
  ${renderDashCommandBar(true)}

  <div class="dash-kpi-5">
    <div class="card kpi">
      <div class="kpi-top-row">
        <div><div class="lbl">Disputes Handled <span>(${STATE.granularity})</span></div><div class="val">${d.kpi.handled}</div></div>
        ${dashSparkSvg(d.handled, '#072462')}
      </div>
      <div class="delta"><b class="up">↑ 12.4%</b> vs prior ${STATE.granularity.toLowerCase()}</div>
    </div>
    <div class="card kpi">
      <div class="kpi-top-row">
        <div><div class="lbl">Avg Disposal Speed <span>(${STATE.granularity})</span></div><div class="val">${d.kpi.disposal}</div></div>
        ${dashSparkSvg(d.disposalMins, '#047857')}
      </div>
      <div class="delta"><b class="up">↓ 41%</b> faster with Nora brief</div>
    </div>
    <div class="card kpi">
      <div class="kpi-top-row">
        <div><div class="lbl">Open Backlog <span>(Live)</span></div><div class="val">${openCount}</div></div>
        <span class="badge b-amber mono">${money(openExposure)}</span>
      </div>
      <div class="delta">${v2Count} reopened as <b>v2</b></div>
    </div>
    <div class="card kpi">
      <div class="kpi-top-row">
        <div><div class="lbl">Unsatisfactory CSAT <span>(≤2★)</span></div><div class="val">${liveUnsatPct}</div></div>
        ${dashSparkSvg(d.unsat, '#DC2626')}
      </div>
      <div class="delta">Target &lt; 5.0% · ${rated.length} live ratings</div>
    </div>
    <div class="card kpi">
      <div class="kpi-top-row">
        <div><div class="lbl">CRM Handback &amp; SLA</div><div class="val">${handbackCount}</div></div>
        <span class="badge ${urgentSlaCount?'b-bad':'b-ok'}">${urgentSlaCount} ≤30m SLA</span>
      </div>
      <div class="delta">Awaiting CRM recipient check</div>
    </div>
  </div>

  <div class="dash-split">
    <div class="card">
      <div class="card-h">
        <h3>Dispute Volume &amp; Open Backlog (${STATE.granularity})</h3>
        <span style="font-size:11.5px;color:var(--muted)"><span style="color:#072462">■</span> Handled &nbsp; <span style="color:#f6a64c">■</span> Open Backlog</span>
      </div>
      <div class="card-b">
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
          ${yGrid}
          ${bars}
        </svg>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Live Triage &amp; 3-Stage Sentiment</h3>
        <span class="badge b-navy">${openCount} Open</span>
      </div>
      <div class="card-b">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">Priority Bucket Share</div>
        <div class="pulse-stack" aria-label="Bucket share">
          <button type="button" style="width:${Math.max(4,bPct('red'))}%;background:var(--bad)" title="Red: ${bCounts.red.length}" onclick="STATE.qBucket='red';go('queue')"></button>
          <button type="button" style="width:${Math.max(4,bPct('amber'))}%;background:var(--warn)" title="Amber: ${bCounts.amber.length}" onclick="STATE.qBucket='amber';go('queue')"></button>
          <button type="button" style="width:${Math.max(4,bPct('green'))}%;background:var(--ok)" title="Green: ${bCounts.green.length}" onclick="STATE.qBucket='green';go('queue')"></button>
        </div>
        <div class="pulse-rows">
          <button type="button" class="pulse-row" onclick="STATE.qBucket='red';go('queue')">
            <span><span class="badge b-bad">Red · Urgent</span></span>
            <span class="mono"><b>${bCounts.red.length}</b> cases · ${money(bAmt('red'))}</span>
          </button>
          <button type="button" class="pulse-row" onclick="STATE.qBucket='amber';go('queue')">
            <span><span class="badge b-amber">Amber · Review</span></span>
            <span class="mono"><b>${bCounts.amber.length}</b> cases · ${money(bAmt('amber'))}</span>
          </button>
          <button type="button" class="pulse-row" onclick="STATE.qBucket='green';go('queue')">
            <span><span class="badge b-ok">Green · Easy</span></span>
            <span class="mono"><b>${bCounts.green.length}</b> cases · ${money(bAmt('green'))}</span>
          </button>
        </div>
        <div style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-top:14px">3-Stage Sentiment Mix (Open Queue)</div>
        <div class="sent-meter-list">
          ${sentCounts.map(s=>`
            <div class="sent-meter-row">
              <span style="font-weight:600;color:var(--ink)">${s.lbl}</span>
              <div class="sent-meter-track"><div class="sent-meter-fill" style="width:${Math.round((s.cnt/totalOpen)*100)}%;background:${s.fill}"></div></div>
              <span class="mono" style="text-align:right"><b>${s.cnt}</b> (${Math.round((s.cnt/totalOpen)*100)}%)</span>
            </div>`).join('')}
        </div>
      </div>
    </div>
  </div>

  <div class="dash-perf-grid">
    <div class="card">
      <div class="card-h">
        <h3>Unsatisfactory CSAT (≤2★)</h3>
        <span class="badge b-ok">Target &lt; 5.0%</span>
      </div>
      <div class="card-b">
        ${dashAreaSvg(d.unsat, 10, '#DC2626', '#FECACA', d.labels, 5)}
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Nora Accuracy &amp; Agreement</h3>
        <span class="badge b-ok">Speed: ${d.kpi.disposal}</span>
      </div>
      <div class="card-b">
        <div class="eff-bars">
          <div>
            <div class="eff-item-h"><span>First-Pass Accuracy</span><b class="mono" style="color:var(--ok)">${d.kpi.acc}</b></div>
            <div class="eff-track"><div class="eff-fill" style="width:${accVal}%;background:var(--ok)"></div></div>
          </div>
          <div>
            <div class="eff-item-h"><span>Human Agreement (Drafts Kept)</span><b class="mono" style="color:var(--navy)">${d.kpi.agree}</b></div>
            <div class="eff-track"><div class="eff-fill" style="width:${agreeVal}%;background:var(--navy)"></div></div>
          </div>
        </div>
        <div style="margin-top:10px">
          ${dashAreaSvg(d.noraAcc, 100, '#047857', '#A7F3D0', d.labels)}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Team Capacity Utilization</h3>
        <span class="badge b-blue">${STATE.granularity}</span>
      </div>
      <div class="card-b">
        <div class="eff-bars">
          <div>
            <div class="eff-item-h"><span>L1 Analyst Load (Freed by Nora)</span><b class="mono" style="color:var(--navy)">${d.kpi.l1u}</b></div>
            <div class="eff-track"><div class="eff-fill" style="width:${l1Val}%;background:var(--navy)"></div></div>
          </div>
          <div>
            <div class="eff-item-h"><span>L2 Manager Load</span><b class="mono" style="color:var(--escalation)">${d.kpi.l2u}</b></div>
            <div class="eff-track"><div class="eff-fill" style="width:${l2Val}%;background:var(--amber)"></div></div>
          </div>
        </div>
        <div style="margin-top:10px">
          ${dashAreaSvg(d.l1Util, 100, '#072462', '#BFDBFE', d.labels)}
        </div>
      </div>
    </div>
  </div>

  <div class="radar-head">
    <div>
      <h3 style="margin:0;font-size:14.5px;font-weight:700">Priority Action Radar</h3>
      <span style="font-size:12px;color:var(--muted)">Live cases sorted for immediate review — click any card to open Workspace</span>
    </div>
    <div class="f-pills">
      <button type="button" class="fp ${radarTab==='urgent'?'on':''}" onclick="STATE.dashRadarTab='urgent';render()">Urgent / Red <span>${bCounts.red.length}</span></button>
      <button type="button" class="fp ${radarTab==='awaiting'?'on':''}" onclick="STATE.dashRadarTab='awaiting';render()">Awaiting Customer <span>${openCases.filter(c=>c.status==='awaiting_customer').length}</span></button>
      <button type="button" class="fp ${radarTab==='v2'?'on':''}" onclick="STATE.dashRadarTab='v2';render()">v2 Reopened <span>${v2Count}</span></button>
      <button type="button" class="fp ${radarTab==='all'?'on':''}" onclick="STATE.dashRadarTab='all';render()">All Hero &amp; Red</button>
    </div>
  </div>

  <div class="radar-grid">
    ${radarPool.length ? radarPool.map(c=>{
      const b = classifyBucket(c);
      const pct = c.slaTotalMins ? Math.max(4, Math.min(100, Math.round((c.slaMinsLeft/c.slaTotalMins)*100))) : 0;
      const barCol = c.slaMinsLeft<=15 ? 'var(--bad)' : c.slaMinsLeft<=60 ? 'var(--warn)' : 'var(--ok)';
      return `
      <div class="card radar-card ${b}" role="button" tabindex="0" onclick="go('workspace','${c.id}')" onkeydown="if(event.key==='Enter'||event.key===' ')go('workspace','${c.id}')">
        <div class="radar-meta">
          <span class="badge b-navy mono">${c.id}</span>
          <div style="display:flex;gap:5px;align-items:center">
            ${renderSentimentBadge(c)}
            <span class="badge ${c.crmCriticality==='High'?'b-bad':c.crmCriticality==='Medium'?'b-amber':'b-slate'}">${c.crmCriticality} CRM</span>
          </div>
        </div>
        <div>
          <div style="font-weight:700;font-size:13.5px;color:var(--ink)">${esc(c.title)}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">${esc(c.rawId)} · <span class="mono">${money(c.amount)}</span> · ${esc(c.channel)} (${c.lang})</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${c.legalRisk==='High'?'<span class="badge b-escalation">Legal High</span>':''}
          ${c.version>1?'<span class="badge b-warn">v2 Reopened</span>':''}
          ${c.recordConflict?'<span class="badge b-bad">Record Conflict</span>':''}
          ${c.cardAction?'<span class="badge b-blue">Card Block Links</span>':''}
          <span class="badge b-slate">${effectiveQueue(c)}</span>
        </div>
        <div class="radar-foot">
          <div style="flex:1;max-width:160px">
            ${c.status==='awaiting_customer'?`<span class="badge b-warn">Paused (${STATE.timeoutDays}d)</span>`:`<span class="mono" style="font-size:11px;color:${c.slaMinsLeft<=15?'var(--bad)':'var(--muted)'}">${c.slaMinsLeft}m SLA left</span><div class="sla-bar"><i style="width:${pct}%;background:${barCol}"></i></div>`}
          </div>
          <span style="font-size:11.5px;font-weight:600;color:var(--navy)">Open Case →</span>
        </div>
      </div>`;
    }).join('') : '<div class="card" style="grid-column:1/-1;padding:24px;text-align:center;color:var(--muted)">No cases in this Priority Radar filter.</div>'}
  </div>`;
}

function renderDashboardTriageOps(){
  const openCases = STATE.cases.filter(c=>c.status==='open'||c.status==='awaiting_customer');
  const breaching = openCases.filter(c=>c.status==='open'&&c.slaMinsLeft<=15);
  const dueSoon = openCases.filter(c=>c.status==='open'&&c.slaMinsLeft>15&&c.slaMinsLeft<=60);
  const paused = openCases.filter(c=>c.status==='awaiting_customer');
  const handback = STATE.cases.filter(c=>c.status==='crm_handback');
  const sumAmt = arr => arr.reduce((s,c)=>s+c.amount,0);

  const bySla = (a,b) => (a.status==='awaiting_customer'?9999:a.slaMinsLeft) - (b.status==='awaiting_customer'?9999:b.slaMinsLeft);
  const lanes = [
    { key:'red', title:'Red · Work First', badge:'b-bad', list:openCases.filter(c=>classifyBucket(c)==='red').sort(bySla) },
    { key:'amber', title:'Amber · Human Review', badge:'b-amber', list:openCases.filter(c=>classifyBucket(c)==='amber').sort(bySla) },
    { key:'green', title:'Green · Easy Resolution', badge:'b-ok', list:openCases.filter(c=>classifyBucket(c)==='green').sort(bySla) }
  ];

  const channels = ['Email','Web Form','Chat'].map(ch=>({ lbl:ch, cnt:openCases.filter(c=>c.channel===ch).length }));
  const langs = ['EN','ES'].map(lg=>({ lbl:lg==='EN'?'English (EN)':'Español (ES)', cnt:openCases.filter(c=>c.lang===lg).length }));
  const risks = [
    { lbl:'Legal Threat (High)', cnt:openCases.filter(c=>c.legalRisk==='High').length, cls:'b-bad' },
    { lbl:'Social / Reputational Risk', cnt:openCases.filter(c=>getReputationalRisk(c).level==='High').length, cls:'b-bad' },
    { lbl:'Record Conflict', cnt:openCases.filter(c=>c.recordConflict).length, cls:'b-bad' },
    { lbl:'v2 Reopened', cnt:openCases.filter(c=>c.version>1).length, cls:'b-warn' }
  ];

  return `
  ${renderDashCommandBar(false)}

  <div class="dash-kpi-5">
    <div class="card kpi"><div class="lbl">Breaching SLA <span>(≤15m)</span></div><div class="val" style="color:var(--bad)">${breaching.length}</div><div class="delta">${money(sumAmt(breaching))} at risk</div></div>
    <div class="card kpi"><div class="lbl">Due Soon <span>(16–60m)</span></div><div class="val" style="color:var(--warn)">${dueSoon.length}</div><div class="delta">${money(sumAmt(dueSoon))} in window</div></div>
    <div class="card kpi"><div class="lbl">Awaiting Customer <span>(Paused)</span></div><div class="val">${paused.length}</div><div class="delta">${STATE.timeoutDays}d evidence timeout</div></div>
    <div class="card kpi"><div class="lbl">CRM Handback Ready</div><div class="val" style="color:var(--ok)">${handback.length}</div><div class="delta">Verified &amp; queued for CRM</div></div>
    <div class="card kpi"><div class="lbl">Total Open Exposure</div><div class="val">${money(sumAmt(openCases))}</div><div class="delta">${openCases.length} active disputes</div></div>
  </div>

  <div class="kanban-3">
    ${lanes.map(l=>`
      <div class="kanban-col">
        <div class="kanban-col-h ${l.key}">
          <span class="badge ${l.badge}">${l.title}</span>
          <span class="mono" style="font-size:12px"><b>${l.list.length}</b> · ${money(sumAmt(l.list))}</span>
        </div>
        <div class="kanban-list">
          ${l.list.length ? l.list.map(c=>`
            <div class="k-card" role="button" tabindex="0" onclick="go('workspace','${c.id}')" onkeydown="if(event.key==='Enter'||event.key===' ')go('workspace','${c.id}')">
              <div class="k-card-top">
                <span class="mono" style="font-weight:700;color:var(--navy)">${c.id}</span>
                ${c.status==='awaiting_customer'?'<span class="badge b-warn">Paused</span>':`<span class="mono" style="font-weight:700;color:${c.slaMinsLeft<=15?'var(--bad)':'var(--muted)'}">${c.slaMinsLeft}m left</span>`}
              </div>
              <div style="font-weight:700;font-size:13px;color:var(--ink)">${esc(c.rawId)} · <span class="mono">${money(c.amount)}</span></div>
              <div style="font-size:11.5px;color:var(--muted)">${esc(c.reason)} · ${esc(c.channel)} (${c.lang})</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px">
                ${renderSentimentBadge(c)}
                <span class="badge b-slate">${effectiveQueue(c)}</span>
              </div>
            </div>`).join('') : '<div style="padding:20px;text-align:center;font-size:12px;color:var(--muted)">No open cases in this lane.</div>'}
        </div>
      </div>`).join('')}
  </div>

  <div class="dash-perf-grid" style="margin-bottom:0">
    <div class="card">
      <div class="card-h"><h3>Intake Channel Mix</h3><span class="badge b-slate">${openCases.length} Open</span></div>
      <div class="card-b">
        <div class="eff-bars">
          ${channels.map(ch=>`
            <div>
              <div class="eff-item-h"><span>${ch.lbl}</span><b class="mono">${ch.cnt}</b></div>
              <div class="eff-track"><div class="eff-fill" style="width:${Math.round((ch.cnt/Math.max(1,openCases.length))*100)}%;background:var(--navy)"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Language Split</h3><span class="badge b-slate">EN / ES</span></div>
      <div class="card-b">
        <div class="eff-bars">
          ${langs.map(lg=>`
            <div>
              <div class="eff-item-h"><span>${lg.lbl}</span><b class="mono">${lg.cnt}</b></div>
              <div class="eff-track"><div class="eff-fill" style="width:${Math.round((lg.cnt/Math.max(1,openCases.length))*100)}%;background:var(--ok)"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Active Risk Drivers</h3><span class="badge b-bad">Live Flags</span></div>
      <div class="card-b">
        <div class="pulse-rows">
          ${risks.map(r=>`
            <div class="pulse-row" style="cursor:default">
              <span>${r.lbl}</span>
              <span class="badge ${r.cnt?r.cls:'b-slate'} mono">${r.cnt}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

function renderDashboardAiQuality(){
  const d = DASH_SERIES[STATE.granularity];
  const rs = getActiveRuleset();
  const diverged = STATE.cases.filter(c=>c.l1Review&&c.l1Review.divergedFromAi);
  const exceptions = STATE.cases.filter(c=>c.status==='tech_exception');
  const rated = STATE.cases.filter(c=>c.rating!==null);
  const totalCases = Math.max(1, STATE.cases.length);

  // Live Ruleset trigger counts across STATE.cases
  const ruleCounts = {};
  (rs ? rs.rules : []).forEach(r=>{ ruleCounts[r.id] = { id:r.id, name:r.name, out:r.out, cnt:0 }; });
  STATE.cases.forEach(c=>{
    const hit = evalRule(c, STATE.l2Threshold);
    if(ruleCounts[hit.id]) ruleCounts[hit.id].cnt++;
  });
  const ruleList = Object.values(ruleCounts);
  const sampleCase = STATE.cases[0] || { id:'Portfolio', sentiment:'Calm' };

  return `
  ${renderDashCommandBar(true)}

  <div class="dash-kpi-5">
    <div class="card kpi"><div class="lbl">Nora First-Pass Accuracy</div><div class="val" style="color:var(--ok)">${d.kpi.acc}</div><div class="delta">Model confidence ≥ 0.85</div></div>
    <div class="card kpi"><div class="lbl">Human Agreement Rate</div><div class="val" style="color:var(--navy)">${d.kpi.agree}</div><div class="delta">L1 drafts kept without rewrite</div></div>
    <div class="card kpi"><div class="lbl">L1 Divergences <span>(Live)</span></div><div class="val" style="color:var(--warn)">${diverged.length}</div><div class="delta">Flagged Amber for L2 Contrast</div></div>
    <div class="card kpi"><div class="lbl">AI Exceptions <span>(Tech Ops)</span></div><div class="val" style="color:var(--bad)">${exceptions.length}</div><div class="delta">Routed to Alex Rivera</div></div>
    <div class="card kpi"><div class="lbl">Disposal Speed Gain</div><div class="val">${d.kpi.disposal}</div><div class="delta"><b class="up">↓ 41%</b> vs manual baseline</div></div>
  </div>

  <div class="dash-split">
    <div class="card">
      <div class="card-h">
        <h3>Live Ruleset Trigger Distribution (${esc(rs?rs.id:'RS-2026-001')})</h3>
        <span class="badge b-navy">${STATE.cases.length} Total Cases</span>
      </div>
      <div class="card-b">
        <div class="rule-dist-list">
          ${ruleList.map(r=>`
            <div class="rule-dist-row">
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b class="mono">${r.id}</b> · ${esc(r.name)}</span>
              <div class="sent-meter-track"><div class="sent-meter-fill" style="width:${Math.round((r.cnt/totalCases)*100)}%;background:${r.out==='L2'?'var(--amber)':'var(--navy)'}"></div></div>
              <span class="mono" style="text-align:right"><b>${r.cnt}</b> · ${r.out}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>L1 Divergence &amp; Exception Feed</h3>
        <span class="badge b-amber">${diverged.length + exceptions.length} Flagged</span>
      </div>
      <div class="card-b">
        <div class="div-feed">
          ${exceptions.map(c=>`
            <div class="div-item bad">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b class="mono">${c.id} · ${esc(c.rawId)}</b>
                <span class="badge b-bad">AI Exception</span>
              </div>
              <div style="font-size:12px;color:var(--ink-2)">${esc(c.techNote||'Reported for Tech Ops calibration.')}</div>
              <div><button type="button" class="btn sm" onclick="go('workspace','${c.id}')">Inspect Case →</button></div>
            </div>`).join('')}
          ${diverged.map(c=>`
            <div class="div-item">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b class="mono">${c.id} · ${esc(c.rawId)}</b>
                <span class="badge b-amber">L1 Diverged</span>
              </div>
              <div style="font-size:12px;color:var(--ink-2)">${esc(c.l1Review.notes)}</div>
              <div><button type="button" class="btn sm" onclick="go('workspace','${c.id}')">Compare Nora vs L1 →</button></div>
            </div>`).join('')}
          ${(diverged.length+exceptions.length)===0?'<div style="padding:18px;text-align:center;color:var(--muted);font-size:12.5px">Zero operator divergences or AI exceptions logged.</div>':''}
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <div class="card-h">
      <h3>Post-Closure Customer CSAT Distribution</h3>
      <span class="badge b-slate">${rated.length} Rated Cases</span>
    </div>
    <div class="card-b">
      <div class="csat-bars">
        ${[5,4,3,2,1].map(star=>{
          const n = rated.filter(c=>c.rating===star).length;
          return `<div class="csat-col"><b>${n}</b><span>${star}★ ${star<=2?'(Unsat)':star>=4?'(Good)':'(Neutral)'}</span></div>`;
        }).join('')}
      </div>
    </div>
  </div>

  ${renderSentimentHeatmap(sampleCase)}
  `;
}

function renderDashboardFinancialRisk(){
  const openCases = STATE.cases.filter(c=>c.status==='open'||c.status==='awaiting_customer');
  const sumAmt = arr => arr.reduce((s,c)=>s+c.amount,0);
  const totalExp = sumAmt(openCases);
  const legalCases = openCases.filter(c=>c.legalRisk==='High');
  const aboveThr = openCases.filter(c=>c.amount>=STATE.l2Threshold);
  const conflictCases = openCases.filter(c=>c.recordConflict);
  const socialCases = openCases.filter(c=>getReputationalRisk(c).level==='High');

  const segMap = {};
  openCases.forEach(c=>{ segMap[c.segment] = (segMap[c.segment]||0) + c.amount; });
  const segList = Object.entries(segMap).sort((a,b)=>b[1]-a[1]);
  const maxSeg = Math.max(1, ...segList.map(x=>x[1]));

  const reasonMap = {};
  openCases.forEach(c=>{
    if(!reasonMap[c.reason]) reasonMap[c.reason] = { cnt:0, amt:0 };
    reasonMap[c.reason].cnt++;
    reasonMap[c.reason].amt += c.amount;
  });
  const reasonList = Object.entries(reasonMap).sort((a,b)=>b[1].amt-a[1].amt).slice(0,6);
  const maxReasonAmt = Math.max(1, ...reasonList.map(x=>x[1].amt));

  const thrGrid = [200, 300, 400, 500].map(lim=>{
    const hit = openCases.filter(c=>c.amount>=lim);
    return { lim, cnt:hit.length, amt:sumAmt(hit), isCur:STATE.l2Threshold===lim };
  });

  const topWatch = [...openCases].sort((a,b)=>{
    const sa = (a.legalRisk==='High'?100000:0) + (getReputationalRisk(a).level==='High'?50000:0) + a.amount;
    const sb = (b.legalRisk==='High'?100000:0) + (getReputationalRisk(b).level==='High'?50000:0) + b.amount;
    return sb - sa;
  });

  return `
  ${renderDashCommandBar(false)}

  <div class="dash-kpi-5">
    <div class="card kpi"><div class="lbl">Open Financial Exposure</div><div class="val">${money(totalExp)}</div><div class="delta">${openCases.length} active disputes</div></div>
    <div class="card kpi"><div class="lbl">Legal Threat Exposure</div><div class="val" style="color:var(--bad)">${money(sumAmt(legalCases))}</div><div class="delta">${legalCases.length} High Legal cases</div></div>
    <div class="card kpi"><div class="lbl">Above L2 Limit <span>(&ge;$${STATE.l2Threshold})</span></div><div class="val" style="color:var(--escalation)">${aboveThr.length}</div><div class="delta">${money(sumAmt(aboveThr))} auto-escalated</div></div>
    <div class="card kpi"><div class="lbl">Record Conflict Stake</div><div class="val" style="color:var(--warn)">${money(sumAmt(conflictCases))}</div><div class="delta">${conflictCases.length} core-bank mismatch</div></div>
    <div class="card kpi"><div class="lbl">Social / Rep Risk Stake</div><div class="val">${money(sumAmt(socialCases))}</div><div class="delta">${socialCases.length} public-threat flags</div></div>
  </div>

  <div class="dash-split">
    <div class="card">
      <div class="card-h">
        <h3>Exposure by Dispute Reason</h3>
        <span class="badge b-navy mono">${money(totalExp)}</span>
      </div>
      <div class="card-b">
        <div class="eff-bars">
          ${reasonList.map(([rsn, info])=>`
            <div>
              <div class="eff-item-h"><span><b>${esc(rsn)}</b> <small style="color:var(--muted)">(${info.cnt} cases)</small></span><b class="mono">${money(info.amt)}</b></div>
              <div class="eff-track"><div class="eff-fill" style="width:${Math.round((info.amt/maxReasonAmt)*100)}%;background:var(--navy)"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Segment &amp; L2 Threshold Sensitivity</h3>
        <button type="button" class="btn sm" onclick="go('rules')">Configure Rules →</button>
      </div>
      <div class="card-b">
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:8px">Exposure by Customer Segment</div>
        <div class="eff-bars" style="margin-bottom:14px">
          ${segList.map(([seg, amt])=>`
            <div>
              <div class="eff-item-h"><span><b>${esc(seg)}</b></span><b class="mono">${money(amt)} (${Math.round((amt/Math.max(1,totalExp))*100)}%)</b></div>
              <div class="eff-track"><div class="eff-fill" style="width:${Math.round((amt/maxSeg)*100)}%;background:var(--amber)"></div></div>
            </div>`).join('')}
        </div>
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:8px">L2 Threshold Simulation ($200 – $500)</div>
        <div class="pulse-rows">
          ${thrGrid.map(t=>`
            <div class="pulse-row" style="cursor:default;${t.isCur?'border-color:var(--navy);background:#EFF4FF':''}">
              <span><b>&ge; $${t.lim}</b> ${t.isCur?'<span class="badge b-navy">Active</span>':''}</span>
              <span class="mono"><b>${t.cnt}</b> L2 cases · ${money(t.amt)}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>
  </div>

  <div class="radar-head">
    <div>
      <h3 style="margin:0;font-size:14.5px;font-weight:700">Exposure &amp; Legal Risk Ledger (${topWatch.length} Open Disputes)</h3>
      <span style="font-size:12px;color:var(--muted)">Ranked by Legal / Reputational severity and dollar amount</span>
    </div>
  </div>
  <div class="radar-grid">
    ${topWatch.map(c=>{
      const rep = getReputationalRisk(c);
      const b = classifyBucket(c);
      return `
      <div class="card radar-card ${b}" role="button" tabindex="0" onclick="go('workspace','${c.id}')" onkeydown="if(event.key==='Enter'||event.key===' ')go('workspace','${c.id}')">
        <div class="radar-meta">
          <span class="badge b-navy mono">${c.id}</span>
          <b class="mono" style="font-size:13px;color:var(--ink)">${money(c.amount)}</b>
        </div>
        <div>
          <div style="font-weight:700;font-size:13px;color:var(--ink)">${esc(c.rawId)} · <span style="font-weight:500;color:var(--muted)">${esc(c.segment)}</span></div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">${esc(c.reason)}</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${c.legalRisk==='High'?`<span class="badge b-bad">Legal: ${esc(c.legalTrigger?c.legalTrigger.code:'High')}</span>`:'<span class="badge b-ok">Legal: Clear</span>'}
          ${rep.level==='High'?'<span class="badge b-bad">Social Risk</span>':''}
          ${c.recordConflict?'<span class="badge b-bad">Record Conflict</span>':''}
          <span class="badge b-slate">${effectiveQueue(c)}</span>
        </div>
        <div class="radar-foot">
          ${renderSentimentBadge(c)}
          <span style="font-size:11.5px;font-weight:600;color:var(--navy)">Open Case →</span>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

function renderDashboardCustomerCx(){
  const rated = STATE.cases.filter(c=>c.rating!==null);
  const avgCsat = rated.length ? (rated.reduce((s,c)=>s+c.rating,0)/rated.length).toFixed(1)+'★' : '4.2★';
  const satCount = rated.filter(c=>c.rating>=4).length;
  const unsatCount = rated.filter(c=>c.rating<=2).length;
  const v2Cases = STATE.cases.filter(c=>c.version>1);
  const awaiting = STATE.cases.filter(c=>c.status==='awaiting_customer');
  const closedOrHandback = STATE.cases.filter(c=>c.status==='crm_handback'||c.status==='delivered'||c.status==='closed');
  const totalAll = Math.max(1, STATE.cases.length);
  const sampleCase = STATE.cases[0] || { id:'Portfolio', sentiment:'Calm' };

  const sentAll = [
    { lbl:'1/3 · Calm', cnt:STATE.cases.filter(c=>getSentiment(c).key==='Calm').length, fill:'#047857' },
    { lbl:'2/3 · Frustrated', cnt:STATE.cases.filter(c=>getSentiment(c).key==='Frustrated').length, fill:'#f6a64c' },
    { lbl:'3/3 · Angry', cnt:STATE.cases.filter(c=>getSentiment(c).key==='Angry').length, fill:'#991B1B' }
  ];

  const chanBreakdown = ['Email','Web Form','Chat'].map(ch=>{
    const sub = STATE.cases.filter(c=>c.channel===ch);
    const angry = sub.filter(c=>getSentiment(c).key==='Angry').length;
    return { lbl:ch, cnt:sub.length, angry };
  });
  const langBreakdown = ['EN','ES'].map(lg=>{
    const sub = STATE.cases.filter(c=>c.lang===lg);
    const angry = sub.filter(c=>getSentiment(c).key==='Angry').length;
    return { lbl:lg==='EN'?'English (EN)':'Español (ES)', cnt:sub.length, angry };
  });

  return `
  ${renderDashCommandBar(false)}

  <div class="dash-kpi-5">
    <div class="card kpi"><div class="lbl">Avg Closure CSAT</div><div class="val" style="color:var(--ok)">${avgCsat}</div><div class="delta">${rated.length} live customer ratings</div></div>
    <div class="card kpi"><div class="lbl">Satisfied <span>(4–5★)</span></div><div class="val">${satCount}</div><div class="delta">Positive closure feedback</div></div>
    <div class="card kpi"><div class="lbl">Unsatisfactory <span>(≤2★)</span></div><div class="val" style="color:var(--bad)">${unsatCount}</div><div class="delta">Flagged for CX review</div></div>
    <div class="card kpi"><div class="lbl">v2 Reopened <span>(Rejected)</span></div><div class="val" style="color:var(--warn)">${v2Cases.length}</div><div class="delta">Escalated to human specialist</div></div>
    <div class="card kpi"><div class="lbl">Awaiting Customer</div><div class="val">${awaiting.length}</div><div class="delta">${STATE.timeoutDays}d policy timeout</div></div>
  </div>

  <div class="dash-perf-grid">
    <div class="card">
      <div class="card-h">
        <h3>Portfolio 3-Stage Sentiment</h3>
        <span class="badge b-slate">${STATE.cases.length} Cases</span>
      </div>
      <div class="card-b">
        <div class="sent-meter-list">
          ${sentAll.map(s=>`
            <div class="sent-meter-row">
              <span style="font-weight:600;color:var(--ink)">${s.lbl}</span>
              <div class="sent-meter-track"><div class="sent-meter-fill" style="width:${Math.round((s.cnt/totalAll)*100)}%;background:${s.fill}"></div></div>
              <span class="mono" style="text-align:right"><b>${s.cnt}</b> (${Math.round((s.cnt/totalAll)*100)}%)</span>
            </div>`).join('')}
        </div>
        <div class="csat-bars" style="margin-top:14px">
          ${[5,4,3,2,1].map(star=>{
            const n = rated.filter(c=>c.rating===star).length;
            return `<div class="csat-col"><b>${n}</b><span>${star}★</span></div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Channel &amp; Language Experience</h3>
        <span class="badge b-blue">EN / ES</span>
      </div>
      <div class="card-b">
        <div class="pulse-rows">
          ${chanBreakdown.map(ch=>`
            <div class="pulse-row" style="cursor:default">
              <span><b>${ch.lbl}</b></span>
              <span class="mono"><b>${ch.cnt}</b> cases · <span style="color:var(--bad)">${ch.angry} Angry</span></span>
            </div>`).join('')}
          ${langBreakdown.map(lg=>`
            <div class="pulse-row" style="cursor:default">
              <span><b>${lg.lbl}</b></span>
              <span class="mono"><b>${lg.cnt}</b> cases · <span style="color:var(--bad)">${lg.angry} Angry</span></span>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>Awaiting Customer &amp; v2 Rejections</h3>
        <span class="badge b-warn">${awaiting.length + v2Cases.length} Active</span>
      </div>
      <div class="card-b">
        <div class="div-feed">
          ${[...v2Cases, ...awaiting, ...closedOrHandback].slice(0, 4).map(c=>`
            <div class="div-item ${c.version>1?'bad':''}" style="${c.status==='awaiting_customer'?'border-left-color:var(--warn)':c.version===1?'border-left-color:var(--ok)':''}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b class="mono">${c.id} · ${esc(c.rawId)}</b>
                ${c.version>1?'<span class="badge b-warn">v2 Reopened</span>':c.status==='awaiting_customer'?`<span class="badge b-warn">Missing Proof (${STATE.timeoutDays}d)</span>`:`<span class="badge b-ok">${esc(c.status)}</span>`}
              </div>
              <div style="font-size:11.5px;color:var(--ink-2)">${c.rating?`Rated ${c.rating}★ · `:''}${c.missingEvidence&&c.missingEvidence.length?`Needs: ${esc(c.missingEvidence.join(', '))}`:esc(c.v2Summary||c.title)}</div>
              <div><button type="button" class="btn sm" onclick="go('workspace','${c.id}')">Inspect Case →</button></div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  </div>

  ${renderSentimentHeatmap(sampleCase)}
  `;
}

function renderDashboard(){
  if(STATE.dashMode==='triage_ops') return renderDashboardTriageOps();
  if(STATE.dashMode==='ai_quality') return renderDashboardAiQuality();
  if(STATE.dashMode==='financial_risk') return renderDashboardFinancialRisk();
  if(STATE.dashMode==='customer_cx') return renderDashboardCustomerCx();
  return renderDashboardCommand();
}
