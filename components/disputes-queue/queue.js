function renderQueue(){
  const q = STATE.search.trim().toLowerCase();
  const isDoneStatus = c => c.status==='crm_handback' || c.status==='delivered' || c.status==='closed' || c.status==='parked' || (c.status==='tech_exception' && STATE.role!=='TECH') || (STATE.role==='L1' && c.l1Reviewed && effectiveQueue(c)!=='L1');
  const todoCases = STATE.cases.filter(c=>!isDoneStatus(c));
  const doneCases = STATE.cases.filter(c=>isDoneStatus(c));
  const pool = STATE.qConsoleTab==='done' ? doneCases : todoCases;

  const bucketCnt = b => todoCases.filter(c=>classifyBucket(c)===b).length;
  const bucketAmt = b => todoCases.filter(c=>classifyBucket(c)===b).reduce((s,c)=>s+c.amount,0);

  const prio = {red:0, amber:1, green:2};
  const list = pool.filter(c=>{
    if(STATE.qBucket!=='all' && classifyBucket(c)!==STATE.qBucket) return false;
    if(STATE.qFilter==='L1' && effectiveQueue(c)!=='L1') return false;
    if(STATE.qFilter==='L2' && effectiveQueue(c)!=='L2') return false;
    if(STATE.qFilter==='awaiting' && c.status!=='awaiting_customer') return false;
    if(STATE.qFilter==='v2' && c.version<2) return false;
    if(STATE.qChan!=='all' && c.channel!==STATE.qChan) return false;
    if(STATE.qLang!=='all' && c.lang!==STATE.qLang) return false;
    if(q && !(c.id+c.rawId+c.reason+c.title).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b)=>{
    const pa = prio[classifyBucket(a)] ?? 9;
    const pb = prio[classifyBucket(b)] ?? 9;
    if(pa !== pb) return pa - pb;
    const na = a.justIngested || (a.segment==='Imported' ? 1 : 0);
    const nb = b.justIngested || (b.segment==='Imported' ? 1 : 0);
    if(na !== nb) return nb - na;
    return STATE.cases.indexOf(a) - STATE.cases.indexOf(b);
  });

  const bucketPool = STATE.qBucket==='all' ? pool : pool.filter(c=>classifyBucket(c)===STATE.qBucket);
  const cnt = fn => bucketPool.filter(fn).length;
  const bucketLbl = STATE.qBucket==='all' ? 'All in View' : `All in ${STATE.qBucket.charAt(0).toUpperCase()+STATE.qBucket.slice(1)}`;
  const pills = [
    ['all',bucketLbl,bucketPool.length],
    ['L1','L1 Operator',cnt(c=>effectiveQueue(c)==='L1')],
    ['L2','L2 Manager',cnt(c=>effectiveQueue(c)==='L2')],
    ['awaiting','Awaiting Customer',cnt(c=>c.status==='awaiting_customer')],
    ['v2','v2 Reopened',cnt(c=>c.version>1)]
  ];

  const bBadge = b => b==='red' ? '<span class="badge b-bad">Red · Urgent</span>' : b==='amber' ? '<span class="badge b-amber">Amber · Review</span>' : '<span class="badge b-ok">Green · Easy</span>';
  const stBadge = s => {
    if(s==='tech_exception') return '<span class="badge b-bad">Tech Exception</span>';
    if(s==='parked') return '<span class="badge b-slate">Parked</span>';
    if(s==='crm_handback') return '<span class="badge b-amber">CRM Handback</span>';
    if(s==='awaiting_customer') return '<span class="badge b-warn">Awaiting Customer</span>';
    if(s==='delivered'||s==='closed') return `<span class="badge b-ok">${s}</span>`;
    return '<span class="badge b-slate">Open</span>';
  };

  return `
  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px">
    <div class="f-pills">
      <button type="button" class="fp ${STATE.qConsoleTab!=='done'?'on':''}" onclick="STATE.qConsoleTab='todo';render()">To Do Queue <span>${todoCases.length}</span></button>
      <button type="button" class="fp ${STATE.qConsoleTab==='done'?'on':''}" onclick="STATE.qConsoleTab='done';render()">Completed / Handed Off <span>${doneCases.length}</span></button>
    </div>
    <button type="button" class="btn pri sm" onclick="if(!STATE.cases.length){toast('Load or drop a CRM file in Dispute Intake first.');go('simulator');}else{runIngestSequence();}">⟳ Ingest CRM Queue</button>
  </div>

  <div class="bucket-grid">
    <button type="button" class="bucket-card red ${STATE.qBucket==='red'?'on':''}" onclick="STATE.qBucket='red';render()">
      <div class="bucket-top"><span class="badge b-bad">Red Bucket</span><span style="font-size:11px;color:var(--bad);font-weight:600">Work First</span></div>
      <div class="bucket-cnt">${bucketCnt('red')}</div>
      <div class="bucket-sub">Immediate attention · ${money(bucketAmt('red'))}</div>
    </button>
    <button type="button" class="bucket-card amber ${STATE.qBucket==='amber'?'on':''}" onclick="STATE.qBucket='amber';render()">
      <div class="bucket-top"><span class="badge b-amber">Amber Bucket</span><span style="font-size:11px;color:var(--warn);font-weight:600">Next</span></div>
      <div class="bucket-cnt">${bucketCnt('amber')}</div>
      <div class="bucket-sub">Human intervention · ${money(bucketAmt('amber'))}</div>
    </button>
    <button type="button" class="bucket-card green ${STATE.qBucket==='green'?'on':''}" onclick="STATE.qBucket='green';render()">
      <div class="bucket-top"><span class="badge b-ok">Green Bucket</span><span style="font-size:11px;color:var(--ok);font-weight:600">Review Last</span></div>
      <div class="bucket-cnt">${bucketCnt('green')}</div>
      <div class="bucket-sub">Easy resolution · ${money(bucketAmt('green'))}</div>
    </button>
    <button type="button" class="bucket-card all ${STATE.qBucket==='all'?'on':''}" onclick="STATE.qBucket='all';render()">
      <div class="bucket-top"><span class="badge b-blue">All Disputes</span><span style="font-size:11px;color:var(--muted);font-weight:600">Full Queue</span></div>
      <div class="bucket-cnt">${todoCases.length}</div>
      <div class="bucket-sub">Combined open workload</div>
    </button>
  </div>

  <div class="card">
    <div class="toolbar">
      <div class="f-pills">
        ${pills.map(([k,lbl,n])=>`<button class="fp ${STATE.qFilter===k?'on':''}" onclick="STATE.qFilter='${k}';render()">${lbl} <span>${n}</span></button>`).join('')}
      </div>
      <div style="margin-left:auto;display:flex;gap:8px">
        <select onchange="STATE.qChan=this.value;render()">
          <option value="all" ${STATE.qChan==='all'?'selected':''}>All Channels</option>
          <option value="Email" ${STATE.qChan==='Email'?'selected':''}>Email</option>
          <option value="Web Form" ${STATE.qChan==='Web Form'?'selected':''}>Web Form</option>
          <option value="Chat" ${STATE.qChan==='Chat'?'selected':''}>Chat</option>
        </select>
        <select onchange="STATE.qLang=this.value;render()">
          <option value="all" ${STATE.qLang==='all'?'selected':''}>EN &amp; ES</option>
          <option value="EN" ${STATE.qLang==='EN'?'selected':''}>English</option>
          <option value="ES" ${STATE.qLang==='ES'?'selected':''}>Español</option>
        </select>
      </div>
    </div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead>
          <tr><th>Case ID</th><th>Bucket</th><th>CRM Profile</th><th>Dispute &amp; Legal Review</th><th>Sentiment</th><th class="r">Amount</th><th>SLA</th><th>Route</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          ${list.length?list.map(c=>{
            const r = evalRule(c, STATE.l2Threshold);
            const qTarget = effectiveQueue(c);
            const b = classifyBucket(c);
            const pct = c.slaTotalMins ? Math.max(4, Math.min(100, Math.round((c.slaMinsLeft/c.slaTotalMins)*100))) : 0;
            const barCol = c.slaMinsLeft<=15 ? 'var(--bad)' : c.slaMinsLeft<=60 ? 'var(--warn)' : 'var(--ok)';
            const leg = getAiLegalReview(c);
            const rep = getReputationalRisk(c);
            return `<tr>
              <td class="mono"><b>${c.id}</b> ${c.justIngested?'<span class="badge b-blue">NEW</span>':''} ${c.version>1?`<span class="badge b-warn">v${c.version}</span>`:''} ${c.children.length?`<span class="badge b-blue">Split (${c.children.length})</span>`:''}</td>
              <td>${bBadge(b)}</td>
              <td><b>${esc(c.rawId)}</b><div style="font-size:11.5px;color:var(--muted)">${c.segment} · ${c.channel} · ${c.lang}</div></td>
              <td>
                <div>${esc(c.reason)}</div>
                <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">
                  <span class="badge ${leg.startsWith('High')?'b-bad':leg.startsWith('Watch')?'b-amber':'b-ok'}">Legal: ${esc(leg)}</span>
                  ${c.recordConflict?'<span class="badge b-bad">Record Conflict</span>':''}
                  ${rep.level==='High'?'<span class="badge b-bad">Social Risk</span>':''}
                </div>
              </td>
              <td>${renderSentimentBadge(c)}</td>
              <td class="r mono"><b>${money(c.amount)}</b></td>
              <td>${c.status==='awaiting_customer'?`<span class="badge b-warn">Paused (${STATE.timeoutDays}d max)</span>`:c.status!=='open'?'<span style="color:var(--muted)">—</span>':`<span class="mono" style="font-size:12px;color:${c.slaMinsLeft<=15?'var(--bad)':'var(--ink)'}">${c.slaMinsLeft}m left</span><div class="sla-bar"><i style="width:${pct}%;background:${barCol}"></i></div>`}</td>
              <td><span class="badge ${qTarget==='Tech'?'b-bad':qTarget==='Senior'?'b-bad':qTarget==='L2'?'b-escalation':'b-blue'}" title="${esc(r.label)}">${qTarget==='L1'?'L1 Review':qTarget==='L2'?'L2 Manager':qTarget}</span>${c.l1Reviewed&&qTarget==='L2'?' <span class="badge b-ok">L1 Reviewed</span>':''}${c.claimedBy?` <span class="badge b-slate">${esc(c.claimedBy)}</span>`:''}<div style="font-size:11px;color:var(--muted);margin-top:2px">${esc(r.label)}</div></td>
              <td>${stBadge(c.status)}</td>
              <td class="r"><button class="btn sm pri" onclick="go('workspace','${c.id}')">Open</button></td>
            </tr>`;
          }).join(''):(STATE.cases.length===0
            ?'<tr><td colspan="10" style="text-align:center;padding:36px;color:var(--muted)">Queue is empty. <button type="button" class="btn sm pri" style="margin-left:8px" onclick="go(\'simulator\')">Import Disputes from CRM Intake →</button></td></tr>'
            :STATE.qBucket==='red'&&STATE.qConsoleTab!=='done'&&bucketCnt('red')===0
              ?'<tr><td colspan="10" style="text-align:center;padding:32px;color:var(--muted)">All Red disputes are cleared! <button type="button" class="btn sm pri" style="margin-left:8px" onclick="STATE.qBucket=\'amber\';render()">Move to Amber Bucket →</button></td></tr>'
              :'<tr><td colspan="10" style="text-align:center;padding:32px;color:var(--muted)">No disputes match the current filter.</td></tr>')}
        </tbody>
      </table>
    </div>
  </div>`;
}
