function loadSimPreset(k){
  STATE.simPreset = k;
  STATE.simBatch = null;
  STATE.simFileType = 'CRM Preset';
  STATE.simInput = JSON.parse(JSON.stringify(SIM_PRESETS[k]));
  render();
}

function loadSampleBatch(){
  STATE.simPreset = null;
  const sampleKeys = ['dup','card','legal','ocr','nondisp'];
  STATE.simBatch = sampleKeys.map(key => ({
    ...structuredClone(SIM_PRESETS[key]),
    fileType: key === 'ocr' ? 'CSV + Photo' : 'CSV Row'
  }));
  STATE.simInput = structuredClone(STATE.simBatch[0]);
  STATE.simFileType = 'CSV Batch (5 cases)';
  STATE.simFormatTab = 'visual';
  toast('Loaded sample .CSV batch (5 CRM cases).');
  render();
}

function nextIntakeCaseId() {
  let number = 8500;
  while (STATE.cases.some(dispute => dispute.id === 'DSP-2026-' + number)) number++;
  return 'DSP-2026-' + number;
}

function analyzeSimInput(previewId, overrideInp){
  const inp = overrideInp || STATE.simInput;
  const low = inp.msg.toLowerCase();
  const isDispute = inp.isDispute && !/\b(password reset|reset my password|great service|compliment)\b/i.test(low);
  const legalQuote = (inp.msg.match(/(banking ombudsman[^.!]*|attorney[^.!]*|lawsuit[^.!]*|regulator[^.!]*)/i)||[])[0] || null;
  const legalRisk = legalQuote ? 'High' : 'Low';
  const isCard = /card|tarjeta|electroshop|unauthori|nordic rail/i.test(low);
  const isSplit = /\band\b.*\$\d+/i.test(low) || /split|two|also charged/i.test(low);
  const missingEv = /missing receipt|no receipt|threw away|sin recibo/i.test(low);
  const conflict = /conflic|atm|no cash/i.test(low);
  const reason = isCard ? 'Unauthorized Card Transaction' : /overdraft|fee/i.test(low) ? 'Overdraft / Fee Dispute' : /atm/i.test(low) ? 'ATM Cash Not Dispensed' : /refund/i.test(low) ? 'Merchant Refund Not Credited' : 'Duplicate Debit';
  const newId = previewId || nextIntakeCaseId();
  const detectedLang = /\b(el|la|tarjeta|cargo|reembolso|orden|cuenta)\b/i.test(low) ? 'ES' : (inp.lang || 'EN');
  const cardType = inp.cardType || 'Standard Checking';
  const tempCase = {
    id:newId, uc:null, title:reason, rawId:inp.rawId || 'CRM-' + newId.replace('DSP-', ''),
    segment:inp.accountCategory || 'Personal', cardType, channel:inp.channel, lang:detectedLang,
    reason, amount:Number(inp.amount)||0, crmCriticality:inp.crmCriticality,
    customerWordingUrgency:/urgent|critical/i.test(low)?'Customer wrote "URGENT"':'Standard',
    legalRisk, legalTrigger:legalQuote?{code:'LEGAL_TRIGGER',quote:legalQuote}:null,
    evidenceComplete:!missingEv, missingEvidence:missingEv?['Supporting Receipt']:[],
    recordConflict:conflict, cardAction:isCard?'provide_block_links':null,
    attachment:inp.attachment || null,
    ambiguity:inp.ambiguity || null,
    version:1, parentId:null, children:isSplit?[`${newId}-A`,`${newId}-B`]:[],
    crmVerified:inp.verified, sysVerified:inp.verified, status:'open', queue:'L1',
    slaMinsLeft:legalRisk==='High'?15:120, slaTotalMins:180, claimedBy:null,
    msg:inp.msg,
    draft: inp.ambiguity
      ? '[Awaiting operator selection between Option A and Option B]'
      : !inp.verified
      ? `Dear ${inp.rawId},\n\nThank you for contacting Northbridge Bank (Ref: ${newId}). For your security, we could not verify your sender details on file. Please reply from your registered email or call us so we can assist you.\n\nRegards,\nNorthbridge Disputes Team`
      : legalRisk==='High'
      ? `Dear ${inp.rawId},\n\nThank you for contacting Northbridge Bank regarding your ${reason} inquiry (Ref: ${newId}) for ${money(inp.amount)}. A senior disputes specialist is reviewing your case and will respond via your registered channel shortly.\n\nSincerely,\nNorthbridge Disputes Team`
      : isCard
      ? (detectedLang==='ES'
        ? `Estimado/a ${inp.rawId},\n\nHemos recibido su disputa (Ref: ${newId}) por ${money(inp.amount)}. Para proteger su cuenta de inmediato, bloquee su tarjeta en Banca en Línea (https://netbank.northbridge.example/cards/block) o llame al +1-800-555-0199.\n\nAtentamente,\nEquipo de Disputas Northbridge`
        : `Dear ${inp.rawId},\n\nWe have received your unauthorized card dispute (Ref: ${newId}) for ${money(inp.amount)}. To protect your account immediately, please lock your card via Net Banking (https://netbank.northbridge.example/cards/block) or 24/7 Phone Banking (+1-800-555-0199).\n\nRegards,\nNorthbridge Disputes Team`)
      : missingEv
      ? `Dear ${inp.rawId},\n\nThank you for reporting your ${reason} dispute (Ref: ${newId}) for ${money(inp.amount)}. To complete our review, please reply with your supporting receipt within ${STATE.timeoutDays} days.\n\nRegards,\nNorthbridge Disputes Team`
      : `Dear ${inp.rawId},\n\nWe have reviewed your ${reason} dispute (Ref: ${newId}) for ${money(inp.amount)}. Our disputes team is finalizing the resolution and will send you a confirmation shortly.\n\nRegards,\nNorthbridge Disputes Team`,
    rating:null
  };
  const rule = evalRule(tempCase, STATE.l2Threshold);
  tempCase.queue = rule.queue;
  return {isDispute, tempCase};
}

function submitIntakeToQueue(){
  if(Array.isArray(STATE.simBatch) && STATE.simBatch.length > 1){
    STATE.simBatch.forEach((row, idx)=>{
      const res = analyzeSimInput(null, row);
      if(!res.isDispute) return;
      const c = res.tempCase;
      c.verifiedUpTo = 5;
      c.justIngested = Date.now() + idx;
      STATE.cases.unshift(c);
      STATE.activeCaseId = c.id;
    });
    STATE.simBatch = null;
    runIngestSequence();
    return;
  }
  const res = analyzeSimInput();
  if(!res.isDispute){
    toast('Filtered by Upstream CRM: Not a transaction dispute — did not enter queue.');
    render();
    return;
  }
  const c = res.tempCase;
  c.verifiedUpTo = 5;
  c.justIngested = Date.now();
  STATE.cases.unshift(c);
  STATE.activeCaseId = c.id;
  runIngestSequence();
}

function renderSimPreview(){
  const preview = analyzeSimInput('DSP-2026-PREVIEW');
  const tc = preview.tempCase;
  const fmtTab = STATE.simFormatTab || 'visual';
  const fileType = STATE.simFileType || (tc.attachment ? 'CRM + Photo Attachment' : 'Northbridge CRM Ticket');
  const crmEnvelope = {
    source:'Northbridge CRM',
    caseId:tc.id,
    accountCategory:tc.segment,
    rawId:tc.rawId,
    amount:tc.amount,
    eligible_dispute:preview.isDispute,
    crm_criticality:tc.crmCriticality,
    cardType:tc.cardType,
    channel:tc.channel,
    language:tc.lang,
    crmVerified:tc.crmVerified,
    attachment:tc.attachment?tc.attachment.name:null,
    scenario_summary:tc.msg
  };
  const csvSample = `rawId,channel,lang,amount,crmCriticality,cardType,crmVerified,msg\n"${tc.rawId}","${tc.channel}","${tc.lang}",${tc.amount},"${tc.crmCriticality}","${tc.cardType}",${tc.crmVerified},"${tc.msg.replace(/"/g,'""')}"`;
  const txtSample = `CRM reference: ${tc.rawId} (${tc.channel} · ${tc.lang})\nCRM Priority Tag: ${tc.crmCriticality}\nAmount: ${money(tc.amount)}\n\n${tc.msg}`;

  const batchRows = Array.isArray(STATE.simBatch) && STATE.simBatch.length > 1 ? STATE.simBatch.map((row, i)=>{
    const r = analyzeSimInput(`BATCH-${i+1}`, row);
    return `<tr>
      <td><b>${esc(row.rawId)}</b><div style="font-size:11px;color:var(--muted)">${esc(row.channel)} · ${esc(row.lang)}</div></td>
      <td><span class="badge b-slate">${esc(row.fileType||'CSV Row')}</span></td>
      <td class="r mono">${money(row.amount)}</td>
      <td>${r.isDispute?`<span class="badge b-blue">Eligible (${esc(row.crmCriticality)})</span>`:'<span class="badge b-bad">Filtered Out</span>'}</td>
    </tr>`;
  }).join('') : '';

  let formatBody = '';
  if(fmtTab === 'visual'){
    formatBody = `
      <div class="info-grid" style="margin-top:8px">
        <div class="info-tile"><span>Source</span><b>${esc(fileType)}</b></div>
        <div class="info-tile"><span>CRM Priority Tag</span><b>${esc(tc.crmCriticality)}</b></div>
        <div class="info-tile"><span>CRM Sender Check</span><b style="color:${tc.crmVerified?'var(--ok)':'var(--bad)'}">${tc.crmVerified?'✓ Verified':'✗ Mismatch'}</b></div>
      </div>
      <ul class="kv">
        <li><span>CRM reference</span><b class="mono">${esc(tc.rawId)} · Northbridge CRM</b></li>
        <li><span>Channel</span><b>${tc.channel} · ${tc.lang}</b></li>
        <li><span>Account / Card Tier</span><b>${esc(tc.cardType)}</b></li>
        <li><span>Disputed Amount</span><b class="mono">${money(tc.amount)}</b></li>
        <li><span>Attachment</span><b>${tc.attachment?`📎 ${esc(tc.attachment.name)} (${esc(tc.attachment.type)})`:'None (Text-only)'}</b></li>
      </ul>
      <div class="msg-box" style="margin-top:10px;margin-bottom:0">
        <div class="msg-h"><b>Sample Dispute Summary</b><span>Awaiting Nora Triage</span></div>
        <div class="msg-b">${esc(tc.msg)}</div>
      </div>`;
  } else if(fmtTab === 'json'){
    formatBody = `<pre class="crm-code">${esc(JSON.stringify(crmEnvelope, null, 2))}</pre>`;
  } else if(fmtTab === 'csv'){
    formatBody = `<pre class="crm-code">${esc(csvSample)}</pre>`;
  } else {
    formatBody = `<pre class="crm-code">${esc(txtSample)}</pre>`;
  }

  return `
    <div class="card">
      <div class="card-h">
        <h3>${batchRows ? `Incoming CRM Batch (${STATE.simBatch.length} Tickets)` : 'Incoming CRM Ticket Preview'}</h3>
        <span class="badge ${preview.isDispute?'b-blue':'b-bad'}">${batchRows ? 'Multi-Ticket Batch' : preview.isDispute ? 'Ready for Nora' : 'Filtered by CRM'}</span>
      </div>
      <div class="card-b">
        ${batchRows ? `
          <div class="alert blue"><div><b>Batch Ready:</b> ${STATE.simBatch.length} CRM records loaded. Click Import to let <b>Nora</b> classify buckets, sentiment, and risk.</div></div>
          <div class="tbl-wrap" style="margin-bottom:14px">
            <table class="tbl" style="font-size:12px">
              <thead><tr><th>CRM reference</th><th>Source</th><th class="r">Amount</th><th>CRM Filter</th></tr></thead>
              <tbody>${batchRows}</tbody>
            </table>
          </div>` : `
          ${preview.isDispute
            ? `<div class="alert blue"><div><b>Ready for Intake:</b> Upstream CRM confirmed this is an eligible dispute. Click Import to let <b>Nora</b> assign priority bucket, sentiment heatmap, and policy route.</div></div>`
            : `<div class="alert bad"><div><b>Filtered Out by CRM:</b> Non-dispute detected (password reset / compliment). Excluded before entering the Disputes Queue.</div></div>`}`}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px">
          <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">CRM Payload View</span>
          <div class="fmt-tabs">
            <button type="button" class="${fmtTab==='visual'?'on':''}" onclick="STATE.simFormatTab='visual';refreshSimPreview()">Visual</button>
            <button type="button" class="${fmtTab==='json'?'on':''}" onclick="STATE.simFormatTab='json';refreshSimPreview()">.JSON</button>
            <button type="button" class="${fmtTab==='csv'?'on':''}" onclick="STATE.simFormatTab='csv';refreshSimPreview()">.CSV</button>
            <button type="button" class="${fmtTab==='txt'?'on':''}" onclick="STATE.simFormatTab='txt';refreshSimPreview()">.TXT</button>
          </div>
        </div>
        ${formatBody}
      </div>
    </div>`;
}

function refreshSimPreview(){
  const el = document.getElementById('simPreviewCard');
  if(el) el.innerHTML = renderSimPreview();
}

function renderSimulator(){
  const inp = STATE.simInput;
  const preview = analyzeSimInput('DSP-2026-PREVIEW');
  const presetBtns = [
    ['dup','$38.2k Duplicate'],['social','Social Media Threat'],['card','ES Card Fraud'],['legal','Legal Threat'],
    ['atm','ATM Conflict'],['split','Multi-Split'],['ocr','Statement Photo OCR'],
    ['ambig','Ambiguous Policy'],['badid','Bad Sender'],['refund','$1,850 Regulator'],
    ['chargeback','$640 Chargeback'],['standing','ES Standing Order'],['wirefee','$310 Wire Fee'],
    ['loan','$52k Counsel'],['nondisp','Non-Dispute']
  ];

  return `
  <div class="alert blue" style="margin-bottom:14px">
    <div>
      <b>What is being imported &amp; Why:</b> Upstream Northbridge CRM filters out non-disputes and sends eligible customer dispute tickets here. Submitting hands them to <b>Nora</b> to extract facts, score customer sentiment &amp; risk, and sort them into <b>Red / Amber / Green</b> priority buckets before human review.
    </div>
  </div>
  <div class="sim-layout">
    <div class="card">
      <div class="card-h"><h3>Import Disputes from Northbridge CRM</h3><span class="badge b-navy">CRM Feed</span></div>
      <div class="card-b">
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Quick Demo Imports</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
          <button type="button" class="btn sm" onclick="loadSampleBatch()">Load Sample CRM Batch (5)</button>
          <button type="button" class="btn sm" onclick="loadSimPreset('dup')">Single: $38.2k Duplicate</button>
          <button type="button" class="btn sm" onclick="loadSimPreset('social')">Single: Social Media Threat</button>
        </div>

        <details class="more-acts" style="margin-top:4px;margin-bottom:14px">
          <summary>Custom / Sample Test Ticket ▾</summary>
          <div style="padding-top:10px">
            <div style="font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;margin-bottom:6px">All Sample Scenarios (${presetBtns.length})</div>
            <div class="preset-chips">
              ${presetBtns.map(([k,lbl])=>`<button type="button" class="${STATE.simPreset===k?'on':''}" onclick="loadSimPreset('${k}')">${lbl}</button>`).join('')}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="fld"><label for="crm-account-category">Account Category</label>
                <select id="crm-account-category" onchange="STATE.simInput.accountCategory=this.value;refreshSimPreview()">
                  ${['Personal','Business'].map(category => `<option ${(inp.accountCategory || 'Personal') === category ? 'selected' : ''}>${category}</option>`).join('')}
                </select>
              </div>
              <div class="fld"><label>Account / Card Tier</label><select style="width:100%;padding:9px;border:1px solid var(--border-strong);border-radius:9px" onchange="STATE.simPreset=null;STATE.simInput.cardType=this.value;render()">
                ${['Corporate','Platinum Credit','Standard Checking','Standard Debit'].map(x=>`<option ${(inp.cardType||'Corporate')===x?'selected':''}>${x}</option>`).join('')}
              </select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="fld"><label>Amount (USD)</label><input type="number" value="${inp.amount}" oninput="STATE.simPreset=null;STATE.simInput.amount=Number(this.value);refreshSimPreview()"></div>
              <div class="fld"><label>CRM Priority Tag</label><select style="width:100%;padding:9px;border:1px solid var(--border-strong);border-radius:9px" onchange="STATE.simPreset=null;STATE.simInput.crmCriticality=this.value;render()">
                ${['High','Medium','Low'].map(x=>`<option ${inp.crmCriticality===x?'selected':''}>${x}</option>`).join('')}
              </select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
              <div class="fld"><label>Channel</label><select style="width:100%;padding:9px;border:1px solid var(--border-strong);border-radius:9px" onchange="STATE.simPreset=null;STATE.simInput.channel=this.value;render()">
                ${['Email','Web Form','Chat'].map(x=>`<option ${inp.channel===x?'selected':''}>${x}</option>`).join('')}
              </select></div>
              <div class="fld"><label>Language</label><select style="width:100%;padding:9px;border:1px solid var(--border-strong);border-radius:9px" onchange="STATE.simPreset=null;STATE.simInput.lang=this.value;render()">
                ${['EN','ES'].map(x=>`<option ${inp.lang===x?'selected':''}>${x}</option>`).join('')}
              </select></div>
              <div class="fld"><label>CRM Sender Check</label><select style="width:100%;padding:9px;border:1px solid var(--border-strong);border-radius:9px" onchange="STATE.simPreset=null;STATE.simInput.verified=this.value==='true';render()">
                <option value="true" ${inp.verified?'selected':''}>Verified</option>
                <option value="false" ${!inp.verified?'selected':''}>Mismatch</option>
              </select></div>
            </div>
            
          </div>
        </details>

        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn" onclick="go('queue')">Cancel</button>
          <button type="button" class="btn pri" onclick="submitIntakeToQueue()">${Array.isArray(STATE.simBatch)&&STATE.simBatch.length>1?`Import ${STATE.simBatch.length} CRM Cases →`:preview.isDispute?'Import &amp; Run Nora →':'Test CRM Filter'}</button>
        </div>
      </div>
    </div>

    <div id="simPreviewCard">${renderSimPreview()}</div>
  </div>`;
}
