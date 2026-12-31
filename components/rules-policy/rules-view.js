function renderRules(){
  const rulesets = Array.isArray(STATE.rulesets) ? STATE.rulesets : [];
  const activeRs = getActiveRuleset();
  const rs = getRulesetById(STATE.selectedRulesetId) || activeRs;
  const openCases = STATE.cases.filter(c=>c.status==='open');
  const activeL2 = activeRs ? openCases.filter(c=>evalRule(c, undefined, activeRs).queue==='L2').length : 0;
  const curL2 = rs ? openCases.filter(c=>evalRule(c, undefined, rs).queue==='L2').length : 0;
  const diff = curL2 - activeL2;
  const canEditRules = STATE.role==='RULES';
  const canApprove = STATE.role==='L2';
  const isImmutable = rs.status==='approved_active' || rs.status==='superseded' || rs.status==='pending_approval';
  const mode = STATE.ruleViewMode || 'truth_table';
  const allFeedback = STATE.cases.flatMap(c=>(c.feedback||[]).map(f=>Object.assign({}, f, {caseId:c.id, rawId:c.rawId})));

  const stBadge = st => {
    if(st==='approved_active') return '<span class="badge b-ok">Approved · Active</span>';
    if(st==='pending_approval') return '<span class="badge b-escalation">Pending L2 Approval</span>';
    if(st==='draft') return '<span class="badge b-amber">Draft (Editable)</span>';
    return '<span class="badge b-slate">Superseded (Locked)</span>';
  };

  const truthTableHtml = `
    <div class="tbl-wrap">
      <table class="tbl">
        <thead>
          <tr><th>Rule</th><th>Condition Field</th><th>Condition (Truth Table Input)</th><th>Match Value</th><th>Outcome</th><th>Guardrail Lock</th><th class="r">Action</th></tr>
        </thead>
        <tbody>
          ${rs.rules.map(r=>{
            const dispVal = r.id==='R4' ? money(rs.l2Threshold) : r.id==='R5' ? `>= ${money(rs.platinumCap)}` : String(r.value);
            const dispCond = r.id==='R4' ? `Amount >= ${money(rs.l2Threshold)}` : r.id==='R5' ? `Platinum Credit & Amount >= ${money(rs.platinumCap)}` : r.id==='R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)` : r.cond;
            return `<tr>
              <td class="mono"><b>${esc(r.id)}</b></td>
              <td class="mono" style="font-size:11.5px;color:var(--muted)">${esc(r.field)}</td>
              <td><b>${esc(dispCond)}</b></td>
              <td class="mono">${esc(dispVal)}</td>
              <td><span class="badge ${r.out==='L2'?'b-escalation':'b-blue'}">${r.out==='L2'?'L2 Manager':'L1 Analyst'}</span></td>
              <td style="font-size:12px;color:var(--muted)">${esc(r.lock)}</td>
              <td class="r">${canEditRules && rs.status!=='superseded' && rs.status!=='pending_approval'
                ? `<button type="button" class="btn sm" onclick="openRuleEditorModal('${rs.id}','${r.id}')">${rs.status==='draft'?'Edit':'Clone &amp; Edit'}</button>`
                : `<span class="badge b-slate">Immutable</span>`}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

  const traceCaseId = STATE.ruleTraceCaseId || (STATE.cases.find(x=>x.id==='DSP-2026-8404')?.id) || STATE.cases[0]?.id;
  const traceCase = STATE.cases.find(x=>x.id===traceCaseId) || STATE.cases[0];
  const traceRows = traceCase ? buildRuleTrace(traceCase, undefined, rs) : [];
  const traceById = Object.fromEntries(traceRows.map(t=>[t.id, t]));

  const svgLeftCurve = active => `<svg class="stree-svg" viewBox="0 0 80 44" preserveAspectRatio="none"><path d="M80 22 C45 22, 35 22, 0 22" fill="none" stroke="${active?'#072462':'#CBD5E1'}" stroke-width="${active?2.5:1.6}"/><polygon points="0,22 7,18 7,26" fill="${active?'#072462':'#CBD5E1'}"/></svg>`;
  const svgRightCurve = active => `<svg class="stree-svg" viewBox="0 0 80 44" preserveAspectRatio="none"><path d="M0 22 C35 22, 45 22, 80 22" fill="none" stroke="${active?'#f6a64c':'#CBD5E1'}" stroke-width="${active?2.5:1.6}"/><polygon points="80,22 73,18 73,26" fill="${active?'#f6a64c':'#CBD5E1'}"/></svg>`;

  const decisionTreeHtml = `
    <div class="stree-wrap">
      <div class="stree-bar">
        <div class="stree-legend">
          <span class="badge b-blue">← Left: L1 Analyst</span>
          <span class="badge b-navy">Center: Rule Spine</span>
          <span class="badge b-escalation">Right: L2 Manager →</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <label for="treeTraceSel" style="font-size:11.5px;font-weight:600;color:var(--muted)">Trace Case on Tree:</label>
          <select id="treeTraceSel" onchange="STATE.ruleTraceCaseId=this.value;render()" style="padding:5px 9px;border:1px solid var(--border-strong);border-radius:4px;font-size:12px;background:#fff">
            ${STATE.cases.map(x=>`<option value="${x.id}" ${x.id===traceCaseId?'selected':''}>${x.id} · ${esc(x.rawId)} (${money(x.amount)})</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="stree-root-row">
        <div class="stree-root">START · Incoming Dispute (${esc(rs.id)})</div>
      </div>
      <div class="stree-stem-center"></div>

      ${rs.rules.map((r, idx)=>{
        const isLast = idx === rs.rules.length - 1;
        const tr = traceById[r.id] || {st:'skip'};
        const isMatch = tr.st === 'match';
        const isPass = tr.st === 'pass';
        const dispCond = r.id==='R4' ? `Amount >= ${money(rs.l2Threshold)}` : r.id==='R5' ? `Platinum Credit & Amount >= ${money(rs.platinumCap)}` : r.id==='R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)` : r.cond;

        if(isLast){
          return `
          <div class="stree-row">
            <div></div>
            <div class="stree-center">
              <div class="stree-default ${isMatch?'match':''}">
                <span class="badge b-navy mono">${esc(r.id)}</span>
                <b>${esc(r.name)} (Default)</b>
                <span>→</span>
                <span class="badge ${r.out==='L2'?'b-escalation':'b-blue'}">${r.out==='L2'?'L2 Manager':'L1 Analyst'}</span>
              </div>
            </div>
            <div></div>
          </div>`;
        }

        const goLeft = r.out === 'L1';
        const leftCell = goLeft
          ? `<div class="stree-side left">
               <div class="stree-leaf l1 ${isMatch?'match':''}">
                 <b>Route to L1 Analyst</b>
                 <span>${esc(r.lock)}</span>
               </div>
               <div class="stree-conn">${svgLeftCurve(isMatch)}<span class="stree-yes ${isMatch?'on':''}">YES</span></div>
             </div>`
          : `<div></div>`;

        const rightCell = !goLeft
          ? `<div class="stree-side right">
               <div class="stree-conn">${svgRightCurve(isMatch)}<span class="stree-yes ${isMatch?'on':''}">YES</span></div>
               <div class="stree-leaf l2 ${isMatch?'match':''}">
                 <b>Escalate to L2 Manager</b>
                 <span>${esc(r.lock)}</span>
               </div>
             </div>`
          : `<div></div>`;

        return `
        <div class="stree-row">
          ${leftCell}
          <div class="stree-center">
            <div class="stree-q ${isMatch?'match':isPass?'pass':''}">
              <div class="stree-q-top">
                <span class="badge b-navy mono">${esc(r.id)}</span>
                <b>${esc(r.name)}?</b>
                ${isMatch?'<span class="badge b-ok">MATCHED</span>':isPass?'<span class="badge b-slate">NO</span>':''}
              </div>
              <div class="stree-q-cond">${esc(dispCond)}</div>
            </div>
            <div class="stree-no ${isPass?'active':''}">NO ↓</div>
          </div>
          ${rightCell}
        </div>`;
      }).join('')}
    </div>`;

  return `
  ${!canEditRules && rs.status!=='pending_approval' ? `<div class="alert warn"><div><b>Read-Only Policy View:</b> Only <b>David Chen (Rules Admin)</b> can fork or edit rulesets. Approved rulesets are immutable and can never be deleted.</div></div>` : ''}
  ${rs.status==='pending_approval' ? `<div class="alert escalation" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
    <div><b>Awaiting Checker / Approver Sign-Off:</b> <b>${esc(rs.id)}</b> (${esc(rs.changeSummary)}) was submitted by <b>${esc(rs.maker)}</b>.</div>
    ${canApprove
      ? `<button type="button" class="btn pri sm" onclick="approveRuleset('${rs.id}')">Approve &amp; Activate ${esc(rs.id)} →</button>`
      : `<span class="badge b-escalation">Switch to Priya Menon (L2) to Approve</span>`}
  </div>` : ''}

  <div class="card" style="margin-bottom:16px">
    <div class="card-h" style="flex-wrap:wrap;gap:10px">
      <div><h3>Ruleset Registry &amp; Version Lineage</h3><span style="font-size:11.5px;color:var(--muted)">Approved rulesets are immutable (never deleted). Editing any rule forks a new Ruleset ID.</span></div>
      ${canEditRules ? `<button type="button" class="btn sm pri" onclick="forkRulesetDraft('${rs.id}','Manual draft fork from ${rs.id}');render()">+ Fork New Draft Ruleset</button>` : ''}
    </div>
    <div class="card-b" style="padding:12px 16px">
      <div class="rs-list">
        ${rulesets.map(item=>`
          <button type="button" class="rs-item ${item.id===rs.id?'on':''}" onclick="selectRuleset('${item.id}')">
            <div class="rs-item-top">
              <b class="mono">${esc(item.id)}</b>
              ${stBadge(item.status)}
            </div>
            <div class="rs-item-name">${esc(item.name)} (${esc(item.version)})</div>
            <div class="rs-item-sub">${item.rules.length} rules · ${item.parentId?`Parent: ${esc(item.parentId)}`:'Root'} · ${esc(item.goLiveAt)}</div>
          </button>`).join('')}
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <div class="card-h" style="flex-wrap:wrap;gap:10px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <h3>Ruleset Metadata · <span class="mono">${esc(rs.id)}</span></h3>
        ${stBadge(rs.status)}
        ${isImmutable ? '<span class="badge b-slate">Immutable · Cannot Delete</span>' : ''}
      </div>
      ${rs.status==='draft' && canEditRules ? `<button type="button" class="btn pri sm" onclick="submitRulesetForApproval('${rs.id}')">Submit ${esc(rs.id)} for L2 Approval →</button>` : ''}
    </div>
    <div class="card-b">
      <div class="rs-meta-grid">
        <div class="rs-meta-cell"><span>Go-Live Date &amp; Time</span><b>${esc(rs.goLiveAt)}</b></div>
        <div class="rs-meta-cell"><span>Scope of Applicability</span><b>${esc(rs.scope)}</b></div>
        <div class="rs-meta-cell"><span>Expiry Date</span><b class="mono">${esc(rs.expiryDate)}</b></div>
        <div class="rs-meta-cell"><span>Review Date</span><b class="mono">${esc(rs.reviewDate)}</b></div>
        <div class="rs-meta-cell"><span>Owner(s)</span><b>${esc(rs.owners)}</b></div>
        <div class="rs-meta-cell"><span>Maker / Checker / Approver</span><b>${esc(rs.maker)} / ${esc(rs.checker)} / ${esc(rs.approver)}</b></div>
        <div class="rs-meta-cell"><span>ACLs</span><b>${esc(rs.acls)}</b></div>
        <div class="rs-meta-cell"><span>Regulatory Mandate &amp; Lineage</span><b>${esc(rs.regulatoryMandate)} · ${rs.parentId?`Forked from ${esc(rs.parentId)}`:'Initial'}</b></div>
      </div>
      <div style="margin-top:10px;padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:3px;font-size:12px;color:var(--ink-2)">
        <b>Change Summary:</b> ${esc(rs.changeSummary)}
      </div>
    </div>
  </div>

  <div class="sim-box" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div class="card">
      <div class="card-h"><h3>L2 Financial Threshold</h3><span class="badge b-navy mono">${money(rs.l2Threshold)}</span></div>
      <div class="card-b">
        <p style="margin:0 0 10px;font-size:12px;color:var(--muted)">Adjust L2 escalation threshold (${rs.status==='draft'?'editing Draft':'auto-forks new Ruleset'}).</p>
        <input type="range" min="100" max="600" step="50" value="${rs.l2Threshold}" ${canEditRules?'':'disabled'} onchange="updateDraftParam('${rs.id}','l2Threshold',Number(this.value))" style="width:100%">
        <div style="display:flex;justify-content:space-between;margin-top:8px">
          <button type="button" class="btn sm" ${canEditRules?'':'disabled'} onclick="updateDraftParam('${rs.id}','l2Threshold',200)">$200 Standard</button>
          <button type="button" class="btn sm amb" ${canEditRules?'':'disabled'} onclick="updateDraftParam('${rs.id}','l2Threshold',500)">$500 High-Value</button>
        </div>
        <div class="alert blue" style="margin-top:10px;margin-bottom:0">
          <div><b>Live Impact:</b> <b>${curL2}</b> open cases route to L2 (${diff===0?'matches active':diff<0?`${Math.abs(diff)} shifted to L1`:`+${diff} shifted to L2`}).</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Platinum Credit Cap (R5)</h3><span class="badge b-escalation mono">${money(rs.platinumCap)}</span></div>
      <div class="card-b">
        <p style="margin:0 0 10px;font-size:12px;color:var(--muted)">Product-specific auto-cap for <b>Platinum Credit</b> before L2 escalation.</p>
        <input type="range" min="150" max="600" step="50" value="${rs.platinumCap}" ${canEditRules?'':'disabled'} onchange="updateDraftParam('${rs.id}','platinumCap',Number(this.value))" style="width:100%">
        <div style="display:flex;justify-content:space-between;margin-top:8px">
          <button type="button" class="btn sm" ${canEditRules?'':'disabled'} onclick="updateDraftParam('${rs.id}','platinumCap',300)">$300 Default</button>
          <button type="button" class="btn sm amb" ${canEditRules?'':'disabled'} onclick="updateDraftParam('${rs.id}','platinumCap',500)">$500 Premier</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>Missing-Evidence Timeout</h3><span class="badge b-amber">${rs.timeoutDays} Days</span></div>
      <div class="card-b">
        <p style="margin:0 0 10px;font-size:12px;color:var(--muted)">Bank policy window for <i>Awaiting Customer</i> cases before timeout closure.</p>
        <div class="seg">
          ${[7,15,30].map(d=>`<button type="button" class="${rs.timeoutDays===d?'on':''}" ${canEditRules?'':'disabled'} onclick="updateDraftParam('${rs.id}','timeoutDays',${d})">${d} Days</button>`).join('')}
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:18px">
    <div class="card-h" style="flex-wrap:wrap;gap:10px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <h3>Child Rules (${rs.rules.length}) · <span class="mono">${esc(rs.id)}</span></h3>
        <div class="seg">
          <button type="button" class="${mode==='truth_table'?'on':''}" onclick="STATE.ruleViewMode='truth_table';render()">Truth Table</button>
          <button type="button" class="${mode==='decision_tree'?'on':''}" onclick="STATE.ruleViewMode='decision_tree';render()">Decision Tree</button>
        </div>
      </div>
      ${canEditRules && rs.status!=='superseded' && rs.status!=='pending_approval'
        ? `<button type="button" class="btn sm pri" onclick="openRuleEditorModal('${rs.id}','')">+ Add New Rule${rs.status==='draft'?'':' (Forks New Ruleset)'}</button>`
        : '<span class="badge b-ok">Safety Locks Active</span>'}
    </div>
    ${mode==='truth_table' ? truthTableHtml : decisionTreeHtml}
  </div>

  <div class="card">
    <div class="card-h">
      <h3>Operator Feedback &amp; Model Calibration Log</h3>
      <span class="badge b-slate mono">${allFeedback.length} entries</span>
    </div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Case ID</th><th>CRM reference</th><th>Stage / Step</th><th>Verdict</th><th>Operator Note</th><th>Actor</th><th class="r">Case</th></tr></thead>
        <tbody>
          ${allFeedback.length?allFeedback.slice().reverse().map(f=>`<tr>
            <td class="mono"><b>${f.caseId}</b></td>
            <td>${esc(f.rawId)}</td>
            <td>${esc(f.step)}</td>
            <td><span class="badge ${f.verdict==='up'?'b-ok':'b-warn'}">${f.verdict==='up'?'Verified':'Correction'}</span></td>
            <td>${esc(f.reason)}</td>
            <td>${esc(f.actor)}</td>
            <td class="r"><button type="button" class="btn sm" onclick="go('workspace','${f.caseId}')">Open →</button></td>
          </tr>`).join(''):'<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">No operator feedback logged yet. Approve or flag stages in Case Workspace to populate calibration logs.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;
}
