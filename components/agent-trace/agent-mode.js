let AGENT_TIMER = null;
function stopAgentTimer(){
  if(AGENT_TIMER){ clearInterval(AGENT_TIMER); AGENT_TIMER = null; }
}
function runAgentWorkflow(){
  stopAgentTimer();
  STATE.agentStep = 0;
  STATE.agentSelected = 0;
  STATE.agentPaused = false;
  render();
  if(STATE.agentSpeedMs === 0) return;
  AGENT_TIMER = setInterval(()=>{
    if(STATE.agentPaused) return;
    if((STATE.agentStep ?? 0) >= 5){ stopAgentTimer(); render(); return; }
    STATE.agentStep = (STATE.agentStep ?? 0) + 1;
    STATE.agentSelected = STATE.agentStep;
    render();
  }, STATE.agentSpeedMs || 2200);
}
function resetAgentTrace(){
  stopAgentTimer();
  STATE.agentStep = 0;
  STATE.agentSelected = 0;
  STATE.agentPaused = true;
  render();
}
function stepAgent(delta){
  stopAgentTimer();
  STATE.agentPaused = true;
  const cur = STATE.agentSelected ?? STATE.agentStep ?? 0;
  const next = Math.max(0, Math.min(5, cur + delta));
  STATE.agentStep = next;
  STATE.agentSelected = next;
  render();
}
function toggleAgentPause(){
  if(AGENT_TIMER){
    STATE.agentPaused = !STATE.agentPaused;
    render();
  } else if((STATE.agentStep ?? 5) < 5){
    STATE.agentPaused = false;
    AGENT_TIMER = setInterval(()=>{
      if(STATE.agentPaused) return;
      if((STATE.agentStep ?? 0) >= 5){ stopAgentTimer(); render(); return; }
      STATE.agentStep = (STATE.agentStep ?? 0) + 1;
      STATE.agentSelected = STATE.agentStep;
      render();
    }, STATE.agentSpeedMs || 2200);
    render();
  } else {
    runAgentWorkflow();
  }
}
function renderAgentMode(){
  const c = STATE.cases.find(x=>x.id===STATE.agentCaseId) || STATE.cases[0];
  if(!c){
    return `<div class="card"><div class="card-b" style="text-align:center;padding:40px 20px">
      <h3 style="margin:0 0 8px">No Disputes to Inspect</h3>
      <p style="margin:0 0 14px;color:var(--muted)">Import disputes from CRM Intake first.</p>
      <button type="button" class="btn pri" onclick="go('simulator')">Go to CRM Intake →</button>
    </div></div>`;
  }
  const r = evalRule(c, STATE.l2Threshold);
  const qTarget = effectiveQueue(c);
  const verifiedUpTo = c.verifiedUpTo ?? (c.status==='open'||c.status==='awaiting_customer'||c.status==='parked' ? 5 : 6);
  const isPlaying = Boolean(AGENT_TIMER && !STATE.agentPaused);
  const st = STATE.agentStep ?? 5;
  const sel = STATE.agentSelected ?? 0;
  const crmTicket = 'CRM-' + c.id.replace('DSP-','');
  const confScore = c.ambiguity ? 0.715 : c.attachment ? 0.928 : 0.964;

  const nodes = [
    {
      title:'CRM Dispute Intake',
      checks:'3/3 passed',
      conclusion:`Accepted ${c.id} as an eligible transaction dispute from ${c.channel} (${c.lang}) with CRM priority "${c.crmCriticality}".`,
    },
    {
      title:'Document Extraction & ID',
      checks:`${c.crmVerified&&c.sysVerified?'2/2 ID':'1/2 ID'}`,
      conclusion:`Extracted "${c.reason}" for ${money(c.amount)} (${c.lang}) at ${(confScore*100).toFixed(1)}% confidence and ${c.crmVerified&&c.sysVerified?'verified dual-layer identity':'flagged an identity mismatch'}.`,
    },
    {
      title:'Risk & Policy Assessment',
      checks:'5/5 evaluated',
      conclusion:`Assessed Legal Risk as ${c.legalRisk}, Evidence as ${c.evidenceComplete?'Complete':'Incomplete'}, and CRM Discrepancy as ${c.recordConflict?'Detected':'None'}.`,
    },
    {
      title:'Policy Routing Engine',
      checks:'7 rules checked',
      conclusion:`External bank policy rules matched "${r.label}" and assigned queue ${qTarget}.`,
    },
    {
      title:'Response Preparation',
      checks:'4/4 passed',
      conclusion:`Drafted a ${c.lang} response using the ${c.legalRisk==='High'?'Neutral Legal Acknowledgment':c.cardAction?'Unauthorized Card Guidance':!c.evidenceComplete?'Missing Evidence Request':'Standard Resolution'} template and passed all safety checks.`,
    },
    {
      title:'Human Review & CRM Handback',
      checks:'Gate Ready',
      conclusion:`Held at human review gate for ${qTarget} action before syncing back to Northbridge CRM.`,
    }
  ];

  const cur = nodes[sel];
  const bucket = classifyBucket(c);
  const idOk = c.crmVerified && c.sysVerified;
  let msgHtml = esc(c.msg);
  if(c.legalTrigger){
    msgHtml = msgHtml.replace(esc(c.legalTrigger.quote), `<mark class="hl">${esc(c.legalTrigger.quote)}</mark>`);
  }
  msgHtml = msgHtml.replace(/\$[0-9,]+(?:\.[0-9]{1,2})?/g, m => `<mark class="hl-amt">${m}</mark>`);
  const qLabel = qTarget==='L1' ? 'Specialist (L1)' : qTarget==='L2' ? 'Manager (L2)' : qTarget;
  const confPct = Math.round(confScore * 100);
  const dash = 138.2; // 2 * PI * 22
  const dashOffset = (dash * (1 - confScore)).toFixed(1);
  const barPct = Math.min(100, Math.max(8, Math.round((c.amount / Math.max(STATE.l2Threshold * 2, c.amount)) * 100)));
  const overLimit = c.amount >= STATE.l2Threshold;

  const sent = getSentiment(c);
  const rep = getReputationalRisk(c);
  const legRev = getAiLegalReview(c);
  const stepPanels = [
    // Step 1: CRM Dispute Intake
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Intake Summary:</b> ${esc(cur.conclusion)}</div></div>
      <div class="ent-grid">
        <div class="ent-tile"><span>CRM Ticket</span><b class="mono">${crmTicket}</b></div>
        <div class="ent-tile"><span>Channel &amp; Locale</span><b>${esc(c.channel)} · ${c.lang}</b></div>
        <div class="ent-tile"><span>CRM Priority Tag</span><b>${esc(c.crmCriticality)} (Authoritative)</b></div>
        <div class="ent-tile"><span>Duplicate Check</span><b style="color:var(--ok)">0 Duplicates Merged</b></div>
      </div>
      <div style="margin-top:10px;padding:9px 11px;border-radius:8px;background:var(--bg);border:1px solid var(--border);font-size:12px;color:var(--ink-2)">
        <b>Filtered Upstream:</b> Non-disputes (password resets, compliments, inquiries) are excluded by CRM before reaching this console.
      </div>
    `,
    // Step 2: Document Extraction & ID
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Extraction Summary:</b> ${esc(cur.conclusion)}</div></div>
      <div class="ent-grid">
        <div class="ent-tile"><span>Dispute Type</span><b>${esc(c.reason)}</b></div>
        <div class="ent-tile"><span>Extracted Amount</span><b class="mono" style="color:var(--navy)">${money(c.amount)}</b></div>
        <div class="ent-tile"><span>Product Tier</span><b>${esc(c.cardType || 'Standard Checking')}</b></div>
        <div class="ent-tile"><span>Dispute Splits</span><b>${c.children.length?c.children.length+' Child Cases':'Single Dispute'}</b></div>
      </div>
      <div class="sig-matrix" style="grid-template-columns:1fr 1fr;margin-top:10px">
        <div class="sig-tile ${c.crmVerified?'ok':'bad'}"><div>${c.crmVerified?'✓':'✗'}</div><span>Layer 1 · CRM Contact</span><b>${c.crmVerified?'Verified':'Unverified'}</b></div>
        <div class="sig-tile ${c.sysVerified?'ok':'bad'}"><div>${c.sysVerified?'✓':'✗'}</div><span>Layer 2 · Account Holder</span><b>${c.sysVerified?'Matched':'Mismatch'}</b></div>
      </div>
    `,
    // Step 3: Risk & Policy Assessment
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Nora's Risk Summary:</b> ${esc(cur.conclusion)}</div></div>
      ${renderSentimentHeatmap(c)}
      <div class="sig-matrix sig-matrix-5" style="margin-top:8px">
        <div class="sig-tile ${c.legalRisk==='High'?'bad':'ok'}"><div>${c.legalRisk==='High'?'!':'OK'}</div><span>Legal Review</span><b>${esc(legRev)}</b></div>
        <div class="sig-tile ${rep.level==='High'?'bad':rep.level==='Medium'?'warn':'ok'}"><div>${rep.level==='High'?'HIGH':rep.level==='Medium'?'MED':'OK'}</div><span>Reputational Risk</span><b>${esc(rep.level)}</b></div>
        <div class="sig-tile ${c.evidenceComplete?'ok':'warn'}"><div>${c.evidenceComplete?'OK':'!'}</div><span>Proof</span><b>${c.evidenceComplete?'Complete':'Missing'}</b></div>
        <div class="sig-tile ${c.recordConflict?'bad':'ok'}"><div>${c.recordConflict?'!':'OK'}</div><span>Bank Record</span><b>${c.recordConflict?'Conflict':'Matches'}</b></div>
        <div class="sig-tile ok"><div>OK</div><span>Card Policy</span><b>${c.cardAction==='provide_block_links'?'Self-Block':'Standard'}</b></div>
      </div>
      ${rep.level!=='Low'?`<div class="alert ${rep.level==='High'?'bad':'warn'}" style="margin-top:10px"><div><b>Reputational Risk Flag:</b> ${esc(rep.note)}</div></div>`:''}
      <div style="margin-top:10px;padding:9px 11px;border-radius:8px;background:var(--bg);border:1px solid var(--border);font-size:12px;color:var(--ink-2)">
        <b>CRM Reconciliation Signal:</b> ${c.recordConflict ? 'CRM flagged a discrepancy requiring review.' : 'No discrepancy flagged by CRM.'}
      </div>
    `,
    // Step 4: Policy Routing Engine
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Routing Decision:</b> ${esc(r.label)} → <b>${qLabel}</b></div></div>
      <ul class="trace-list" style="margin-top:8px">
        ${buildRuleTrace(c, STATE.l2Threshold).map(tr=>`
          <li class="trace-row ${tr.st}">
            <span><b>${esc(tr.cond)}</b> <span style="color:var(--muted)">(${esc(tr.val)})</span></span>
            <span class="badge ${tr.st==='match'?'b-amber':tr.st==='pass'?'b-ok':'b-slate'}">${tr.st==='match'?'▶ Matched → '+tr.out:tr.st==='pass'?'✓ False':'Skipped'}</span>
          </li>`).join('')}
      </ul>
    `,
    // Step 5: Response Preparation
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Drafting Summary:</b> ${esc(cur.conclusion)}</div></div>
      <div class="sig-matrix" style="margin-top:8px">
        <div class="sig-tile ok"><div>✓</div><span>Amount</span><b>${money(c.amount)}</b></div>
        <div class="sig-tile ok"><div>✓</div><span>Language</span><b>${c.lang}</b></div>
        <div class="sig-tile ok"><div>✓</div><span>Safety</span><b>No Fault</b></div>
        <div class="sig-tile ok"><div>✓</div><span>Send Gate</span><b>Human Only</b></div>
      </div>
      <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--border);font-size:12px;color:var(--ink-2);white-space:pre-wrap;max-height:130px;overflow:auto">${esc(c.draft)}</div>
    `,
    // Step 6: Human Review & CRM Handback
    `
      <div class="alert blue" style="margin:8px 0 10px"><div><b>Human Gate:</b> ${esc(cur.conclusion)}</div></div>
      <div class="ent-grid">
        <div class="ent-tile"><span>Current Step</span><b style="color:var(--navy)">${qLabel}</b></div>
        <div class="ent-tile"><span>Claimed By</span><b>${c.claimedBy?esc(c.claimedBy):'Unclaimed'}</b></div>
        <div class="ent-tile"><span>Case Version</span><b class="mono">v${c.version}</b></div>
        <div class="ent-tile"><span>CRM Delivery</span><b>${c.status==='delivered'?'Delivered':c.status==='crm_handback'?'Queued':'Awaiting Approval'}</b></div>
      </div>
      <div style="margin-top:10px;padding:9px 11px;border-radius:8px;background:var(--bg);border:1px solid var(--border);font-size:12px;color:var(--ink-2)">
        <b>CRM Handback Rule:</b> Nothing is sent directly from this app — approved replies are queued for CRM after recipient verification.
      </div>
    `
  ];
  const activePanelHtml = stepPanels[sel] || stepPanels[0];

  return `
  <div class="card" style="margin-bottom:16px">
    <div class="card-h" style="flex-wrap:wrap;gap:10px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <button class="btn sm" onclick="go('workspace','${c.id}')">← Back to Case</button>
        <h3>Nora Visual Summary</h3>
        <span class="badge ${bucket==='red'?'b-bad':bucket==='amber'?'b-amber':'b-ok'}">${bucket.toUpperCase()} BUCKET</span>
        ${renderSentimentBadge(c)}
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <select class="btn sm" onchange="STATE.agentCaseId=this.value;STATE.agentSelected=0;render()">
          ${STATE.cases.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${x.id} · ${esc(x.rawId)} (${money(x.amount)})</option>`).join('')}
        </select>
        <button type="button" class="btn sm fb-flag" onclick="flagTechException('${c.id}')">Report AI Error</button>
      </div>
    </div>
    <div class="card-b">
      <nav class="wf-crumbs" aria-label="Nora Processing Steps">
        ${nodes.map((n,i)=>{
          const isDone = isPlaying ? i<st : i<verifiedUpTo;
          const isRun = isPlaying && i===st && st<5;
          const isWait = !isPlaying && !isDone && c.status==='open';
          const cls = (isRun ? 'running ' : isDone ? 'done ' : isWait ? 'awaiting ' : '') + (sel===i?'selected':'');
          const mark = isDone ? '✓' : isWait ? '●' : (i+1)+'.';
          return `${i>0?'<span class="wf-sep" aria-hidden="true">›</span>':''}<button type="button" class="wf-crumb ${cls}" onclick="STATE.agentSelected=${i};render()">
            <span class="wf-c-mark">${mark}</span>
            <span>${i+1}. ${esc(n.title)}</span>
          </button>`;
        }).join('')}
      </nav>

      <div class="infog-top">
        <div class="infog-card">
          <div class="donut-wrap">
            <svg width="54" height="54" viewBox="0 0 54 54">
              <circle cx="27" cy="27" r="22" fill="none" stroke="var(--surface-2)" stroke-width="5"/>
              <circle cx="27" cy="27" r="22" fill="none" stroke="${confPct>=85?'var(--ok)':'var(--warn)'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 27 27)"/>
              <text x="27" y="31" text-anchor="middle" font-size="11.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="var(--ink)">${confPct}%</text>
            </svg>
            <div>
              <div style="font-size:10.5px;text-transform:uppercase;color:var(--muted);font-weight:600">Nora Confidence</div>
              <b style="font-size:13.5px;color:var(--ink)">${confPct>=85?'High Certainty':'Needs Choice'}</b>
            </div>
          </div>
        </div>

        <div class="infog-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:10.5px;text-transform:uppercase;color:var(--muted);font-weight:600">Amount vs. Manager Limit (${money(STATE.l2Threshold)})</span>
            <b class="mono" style="font-size:14px;color:${overLimit?'var(--bad)':'var(--ok)'}">${money(c.amount)}</b>
          </div>
          <div class="thresh-bar"><i style="width:${barPct}%;background:${overLimit?'var(--bad)':'var(--ok)'}"></i></div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)">
            <span>$0</span>
            <span>${overLimit ? 'Above limit → Manager approval' : 'Within Specialist limit'}</span>
          </div>
        </div>

        <div class="infog-card" style="padding:10px">
          <div class="sig-matrix sig-matrix-5">
            <div class="sig-tile ${idOk?'ok':'bad'}"><div>${idOk?'OK':'ERR'}</div><span>Identity</span><b>${idOk?'2/2':'Mismatch'}</b></div>
            <div class="sig-tile ${c.recordConflict?'bad':'ok'}"><div>${c.recordConflict?'!':'OK'}</div><span>Bank</span><b>${c.recordConflict?'Conflict':'Match'}</b></div>
            <div class="sig-tile ${c.evidenceComplete?'ok':'warn'}"><div>${c.evidenceComplete?'OK':'!'}</div><span>Proof</span><b>${c.evidenceComplete?'Ready':'Missing'}</b></div>
            <div class="sig-tile ${c.legalRisk==='High'?'bad':'ok'}"><div>${c.legalRisk==='High'?'!':'OK'}</div><span>Legal</span><b>${c.legalRisk}</b></div>
            <div class="sig-tile ${sent.cls}"><div>${sent.heat}/3</div><span>Sentiment</span><b>${esc(sent.label)}</b></div>
          </div>
        </div>
      </div>

      <div class="wf-detail-grid">
        <div class="wf-panel">
          <div class="wf-panel-head"><b>Unstructured CRM Input</b><span class="badge b-slate">${c.channel} · ${c.lang}</span></div>
          <div class="msg-box" style="margin-top:8px">
            <div class="msg-h"><b>${esc(c.rawId)}</b><span>Priority: ${c.crmCriticality}</span></div>
            <div class="msg-b">${msgHtml}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <span class="badge b-slate mono">${crmTicket}</span>
            <span class="badge b-slate">${c.attachment?`📎 ${esc(c.attachment.name)}`:'Text-only'}</span>
            <span class="badge b-ok">✓ ${esc(cur.checks)}</span>
            <span class="badge b-blue">${c.children.length?c.children.length+' splits':'Single dispute'}</span>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head"><b>Step ${sel+1} of 6 · ${esc(cur.title)}</b><span class="badge b-ok">${esc(cur.checks)}</span></div>
          ${activePanelHtml}
        </div>
      </div>
    </div>
  </div>`;
}
