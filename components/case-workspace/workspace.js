function renderWorkspace(){
  const c = STATE.cases.find(x=>x.id===STATE.activeCaseId) || STATE.cases[0];
  if(!c){
    return `<div class="card"><div class="card-b" style="text-align:center;padding:40px 20px">
      <h3 style="margin:0 0 8px">No Disputes in Queue Yet</h3>
      <p style="margin:0 0 14px;color:var(--muted)">Import disputes from CRM Intake to start reviewing cases.</p>
      <button type="button" class="btn pri" onclick="go('simulator')">Go to CRM Intake →</button>
    </div></div>`;
  }
  const qTarget = effectiveQueue(c);
  const perm = roleCanAct(c);
  const bucket = classifyBucket(c);
  const isL1Red = STATE.role === 'L1' && bucket === 'red';
  const idOk = c.crmVerified && c.sysVerified;
  const rep = getReputationalRisk(c);
  const legRev = getAiLegalReview(c);
  const l1DraftChecks = c._l1Checks || (c.l1Review ? c.l1Review.checks : []) || [];
  const l1DraftAsk = c._l1Ask || (c.l1Review ? c.l1Review.ask : 'approve_draft');

  // Highlight amount and any legal phrase directly inside the original message
  let msgHtml = esc(c.msg);
  if(c.legalTrigger){
    msgHtml = msgHtml.replace(esc(c.legalTrigger.quote), `<mark class="hl">${esc(c.legalTrigger.quote)}</mark>`);
  }
  msgHtml = msgHtml.replace(/\$[0-9,]+(?:\.[0-9]{1,2})?/g, m => `<mark class="hl-amt">${m}</mark>`);

  const whyPlain = bucket==='red'
    ? (c.legalRisk==='High' ? 'Urgent: Customer mentioned legal/regulator action. Check the facts and send to your Manager.'
      : c.recordConflict ? 'Urgent: Customer claim disagrees with bank records. Check the facts and send to your Manager.'
      : `Urgent: High-priority dispute for ${money(c.amount)}. Check the facts, edit the reply if needed, and send to your Manager.`)
    : bucket==='amber'
      ? (!c.evidenceComplete ? `Needs Info: Missing ${c.missingEvidence.join(', ')}. Ask the customer for proof.`
        : 'Needs Review: Check the facts and confirm the reply.')
      : 'Easy Case: Everything matches. Confirm the reply and queue to send.';

  const bucketBadge = bucket==='red'
    ? '<span class="badge b-bad">URGENT · RED</span>'
    : bucket==='amber'
      ? '<span class="badge b-amber">REVIEW · AMBER</span>'
      : '<span class="badge b-ok">EASY · GREEN</span>';

  const ambigPending = !!(c.ambiguity && !c.ambiguity.chosenOption);
  const canApproveHandback = perm.ok && !ambigPending && !isL1Red;
  const dis = perm.ok ? '' : 'disabled';
  const disApprove = canApproveHandback ? '' : 'disabled';
  const approveLbl = idOk ? 'Approve &amp; Queue to Send →' : 'Send Identity Check Reply →';

  return `
  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <button type="button" class="btn sm" onclick="go('queue')">← Back to Queue</button>
      <h2 style="margin:0;font-size:18px">${esc(c.rawId)} · <span class="mono">${money(c.amount)}</span></h2>
      ${bucketBadge}
      <span class="badge b-slate mono">${c.id}</span>
      ${c.version>1?`<span class="badge b-warn">Reopened (v${c.version})</span>`:''}
    </div>
    <button type="button" class="btn sm" onclick="openAgentInspect('${c.id}',1)">How Nora read this</button>
  </div>

  <div class="alert ${bucket==='red'?'bad':bucket==='amber'?'warn':'blue'}" style="margin-bottom:14px">
    <div><b>What to do:</b> ${esc(whyPlain)}</div>
  </div>

  ${c.version>1?`<div class="alert warn"><div><b>Reopened Case:</b> ${esc(c.v2Summary)}</div></div>`:''}

  <div class="ws-simple">
    <div class="card">
      <div class="card-h">
        <h3>1. Check the Facts</h3>
        <span class="badge b-slate">${esc(c.reason)} · ${c.channel} (${c.lang})</span>
      </div>
      <div class="card-b">
        <div class="msg-box">
          <div class="msg-h"><b>Customer's Message</b><span>Priority: ${c.crmCriticality}</span></div>
          <div class="msg-b">${msgHtml}</div>
        </div>

        <div class="check-grid">
          <div class="chk-pill ${idOk?'ok':'bad'}">${idOk?'Identity Verified (2/2)':'Identity Mismatch'}</div>
          <div class="chk-pill ${c.recordConflict?'bad':'ok'}">${c.recordConflict?'CRM Discrepancy':'No CRM Discrepancy'}</div>
          <div class="chk-pill ${c.evidenceComplete?'ok':'warn'}">${c.evidenceComplete?'Proof Complete':'Missing: '+esc(c.missingEvidence[0]||'Proof')}</div>
          <div class="chk-pill ${c.legalRisk==='High'?'bad':'ok'}">${c.legalRisk==='High'?esc(legRev):'Legal: '+esc(legRev)}</div>
          <div class="chk-pill ${rep.level==='High'?'bad':rep.level==='Medium'?'warn':'ok'}">${'Reputational Risk: '+esc(rep.level)}</div>
          <div class="chk-pill"><span style="color:var(--muted);font-weight:500">Sentiment:</span> ${renderSentimentBadge(c)}</div>
        </div>
        ${rep.level!=='Low'?`<div class="alert ${rep.level==='High'?'bad':'warn'}" style="margin-bottom:10px"><div><b>Reputational Risk:</b> ${esc(rep.note)}</div></div>`:''}

        ${renderSentimentHeatmap(c)}

        <div style="padding:10px 12px;border-radius:8px;border:1px solid ${c.recordConflict?'var(--bad-bd)':'var(--border)'};background:${c.recordConflict?'var(--bad-bg)':'var(--bg)'};font-size:12.5px">
          <b style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);margin-bottom:3px">CRM Reconciliation Signal</b>
          ${c.recordConflict ? 'CRM flagged a discrepancy requiring review.' : 'No discrepancy flagged by CRM.'}
        </div>

        ${c.children.length?`<div style="margin-top:10px;font-size:12px"><b>Split Disputes:</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${c.children.map(ch=>`<span class="badge b-blue">${esc(ch)}</span>`).join('')}</div></div>`:''}

        ${c.attachment?`
          <div class="ocr-box" style="margin-top:12px">
            <div class="ocr-h"><span>📎 ${esc(c.attachment.name)}</span><span class="badge b-amber">Statement Photo</span></div>
            <div class="ocr-result"><strong>Disputed amount extracted</strong> <span class="mono">${money(c.amount)}</span></div>
          </div>`:''}
      </div>
    </div>

    <div class="card">
      <div class="card-h">
        <h3>2. Your Reply &amp; Next Step</h3>
        <span class="badge ${isL1Red?'b-bad':'b-blue'}">${qTarget==='L1'?'Specialist Step':qTarget==='L2'?'Manager Step':qTarget}</span>
      </div>
      <div class="card-b">
        ${!perm.ok?`<div class="alert warn"><div><b>Read-Only:</b> ${esc(perm.reason)}</div></div>`:''}
        ${!idOk?`<div class="alert warn"><div><b>Security Hold:</b> Sender identity did not match — reply only asks them to verify.</div></div>`:''}
        ${(c.status==='delivered'||c.status==='closed')?`<div class="alert blue"><div><b>Sent to Customer:</b> Delivered via CRM${c.rating?` · Rating: <b>${c.rating}★</b>`:''}.</div></div>`:''}
        ${c.status==='awaiting_customer'?`<button type="button" class="btn sm ok" style="width:100%;margin-bottom:10px" onclick="recordCustomerEvidence('${c.id}')">Mark Customer Proof Received</button>`:''}

        ${c.ambiguity?`
          <div class="ambig-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <b style="font-size:12.5px;color:#8a5100">Pick One Policy Option First</b>
              ${c.ambiguity.chosenOption?`<span class="badge b-ok">Selected: ${c.ambiguity.chosenOption}</span>`:`<span class="badge b-escalation">Required</span>`}
            </div>
            <p style="margin:0 0 8px;font-size:12px;color:var(--ink-2)">${esc(c.ambiguity.prompt)}</p>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${c.ambiguity.options.map(opt=>`
                <button type="button" class="ambig-opt ${c.ambiguity.chosenOption===opt.id?'on':''}" ${dis} onclick="chooseAmbiguity('${c.id}','${opt.id}')">
                  <b>Option ${opt.id}: ${esc(opt.label)}</b>
                  <span>${esc(opt.ruleHint)}</span>
                </button>`).join('')}
            </div>
          </div>`:''}

        ${(STATE.role==='L2' && c.l1Review) ? (() => {
          const rev = c.l1Review;
          const askObj = L2_ASK_OPTIONS.find(o=>o.id===rev.ask) || L2_ASK_OPTIONS[0];
          const draftChanged = rev.aiDraftBaseline ? (rev.aiDraftBaseline.trim() !== (c.draft||'').trim()) : false;
          const divStatus = rev.divergedFromAi || draftChanged;
          return `
          <div class="contrast-card ${divStatus?'diverged':'agreed'}">
            <div class="contrast-head">
              <b>Nora (AI) vs. L1 Analyst (${esc(rev.actor)})</b>
              <span class="badge ${divStatus?'b-amber':'b-ok'}">${divStatus?'Divergence / Needs L2 Direction':'✓ Agreed with Nora'}</span>
            </div>
            <div class="contrast-grid">
              <div class="contrast-col ai">
                <div class="contrast-lbl">Nora's Assessment</div>
                <ul>
                  <li><b>Bucket:</b> ${bucket.toUpperCase()} · <b>Legal:</b> ${esc(legRev)}</li>
                  <li><b>Sentiment:</b> ${renderSentimentBadge(c)}</li>
                  <li><b>Reputational Risk:</b> ${esc(rep.level)}</li>
                  <li><b>Suggested Action:</b> ${esc(evalRule(c, STATE.l2Threshold).label)}</li>
                </ul>
              </div>
              <div class="contrast-col l1 ${divStatus?'div':'agr'}">
                <div class="contrast-lbl">L1 Review &amp; Ask (${esc(rev.at)})</div>
                <ul>
                  <li><b>L1 Ask to L2:</b> <span class="badge ${rev.ask==='approve_draft'?'b-ok':'b-amber'}">${esc(askObj.label)}</span></li>
                  <li><b>Draft Status:</b> <span class="badge ${draftChanged?'b-amber':'b-ok'}">${draftChanged?'Modified by L1':'Kept Nora\'s Draft'}</span></li>
                  <li><b>Checks Verified:</b> ${(rev.checks||[]).length}/${L1_CHECKS.length} completed</li>
                  <li><b>L1 Analysis:</b> ${esc(rev.notes||'No additional notes.')}</li>
                </ul>
              </div>
            </div>
          </div>`;
        })() : ''}

        <label for="draftEditor" style="display:block;font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:5px">Reply to Customer (edit if needed)</label>
        <textarea class="draft-area" id="draftEditor" style="min-height:155px" ${perm.ok&&!ambigPending?'':'readonly'}>${esc(c.draft)}</textarea>

        ${isL1Red ? `
          <div class="l1-verify-box">
            <div class="l1-verify-title">L1 Human Verification (Beyond Nora)</div>
            <div class="l1-chk-list">
              ${L1_CHECKS.map(ch=>`
                <label class="l1-chk-item">
                  <input type="checkbox" class="l1-chk" value="${ch.id}" ${l1DraftChecks.includes(ch.id)?'checked':''} onchange="toggleL1Check('${c.id}','${ch.id}',this.checked)">
                  <span>${esc(ch.label)}</span>
                </label>`).join('')}
            </div>
            <label for="l1AskSelect" style="display:block;font-size:12px;font-weight:600;color:var(--ink-2);margin:10px 0 4px">What do you need from L2 Manager?</label>
            <select id="l1AskSelect" class="l1-ask-select" onchange="const x=STATE.cases.find(k=>k.id==='${c.id}');if(x)x._l1Ask=this.value;">
              ${L2_ASK_OPTIONS.map(o=>`<option value="${o.id}" ${l1DraftAsk===o.id?'selected':''}>${esc(o.label)}</option>`).join('')}
            </select>
            <label for="l1NotesEditor" style="display:block;font-size:12px;font-weight:600;color:var(--ink-2);margin:10px 0 4px">L1 Analysis &amp; Recommendation for L2</label>
            <textarea id="l1NotesEditor" class="draft-area" style="min-height:68px" ${perm.ok?'':'readonly'} placeholder="Summarize what you verified beyond Nora and your recommendation for L2...">${esc(c.l1Notes||'')}</textarea>
          </div>` : (c.l1Notes ? `
          <div style="margin-top:10px">
            <label for="l1NotesEditor" style="display:block;font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:4px">L1 Analyst Notes</label>
            <textarea id="l1NotesEditor" class="draft-area" style="min-height:60px" readonly>${esc(c.l1Notes)}</textarea>
          </div>` : '')}

        <div style="margin-top:14px">
          ${(STATE.role==='TECH' && c.status==='tech_exception')
            ? `<button type="button" class="btn pri" style="width:100%;padding:11px 14px" onclick="resolveTechException('${c.id}')">Resolve Nora Issue &amp; Re-Queue →</button>
               <div style="font-size:11.5px;color:var(--muted);text-align:center;margin-top:6px">Logs model calibration fix and returns case to operations queue.</div>`
            : isL1Red
            ? `<button type="button" class="btn pri" style="width:100%;padding:11px 14px" ${dis} onclick="escalateHuman('${c.id}','L2')">Send to Manager →</button>
               <div style="font-size:11.5px;color:var(--muted);text-align:center;margin-top:6px">Customer is NOT emailed yet — your Manager reviews this next.</div>`
            : `<button type="button" class="btn pri" style="width:100%;padding:11px 14px" ${disApprove} onclick="approveToHandback('${c.id}')">${approveLbl}</button>
               <div style="font-size:11.5px;color:var(--muted);text-align:center;margin-top:6px">Queues this reply for CRM delivery.</div>`}
        </div>

        <details class="more-acts">
          <summary>Other Options ▾</summary>
          <div class="more-acts-row">
            ${qTarget==='L1'
              ? `<button type="button" class="btn sm" ${dis} onclick="markAwaiting('${c.id}')">Ask Customer for Proof (${STATE.timeoutDays}d)</button>
                 <button type="button" class="btn sm" ${dis} onclick="parkCase('${c.id}')">Hold for Later</button>`
              : `<button type="button" class="btn sm" ${dis} onclick="returnToL1('${c.id}')">Send Back to Specialist</button>
                 <button type="button" class="btn sm bad" ${dis} onclick="escalateHuman('${c.id}','Senior')">Send to Senior Manager</button>`}
            <button type="button" class="btn sm fb-flag" onclick="flagTechException('${c.id}')">Report AI Error</button>
          </div>
        </details>
      </div>
    </div>
  </div>`;
}
