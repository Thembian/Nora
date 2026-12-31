import React from 'react';
import { SIM_PRESETS } from '../../data/seedData.js';
import { evalRule } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import { money } from '../../utils/format.js';

function nextIntakeCaseId(cases) {
  let number = 8500;
  while (cases.some(dispute => dispute.id === 'DSP-2026-' + number)) number++;
  return 'DSP-2026-' + number;
}

function analyzeSimInput(state, previewId, overrideInp) {
  const inp = overrideInp || state.simInput;
  const low = (inp.msg || '').toLowerCase();
  const isDispute = inp.isDispute && !/\b(password reset|reset my password|great service|compliment)\b/i.test(low);
  const legalQuote = ((inp.msg || '').match(/(banking ombudsman[^.!]*|attorney[^.!]*|lawsuit[^.!]*|regulator[^.!]*)/i) || [])[0] || null;
  const legalRisk = legalQuote ? 'High' : 'Low';
  const isCard = /card|tarjeta|electroshop|unauthori|nordic rail/i.test(low);
  const isSplit = /\band\b.*\$\d+/i.test(low) || /split|two|also charged/i.test(low);
  const missingEv = /missing receipt|no receipt|threw away|sin recibo/i.test(low);
  const conflict = /conflic|atm|no cash/i.test(low);
  const reason = isCard ? 'Unauthorized Card Transaction'
    : /overdraft|fee/i.test(low) ? 'Overdraft / Fee Dispute'
      : /atm/i.test(low) ? 'ATM Cash Not Dispensed'
        : /refund/i.test(low) ? 'Merchant Refund Not Credited'
          : 'Duplicate Debit';
  const newId = previewId || nextIntakeCaseId(state.cases);
  const detectedLang = /\b(el|la|tarjeta|cargo|reembolso|orden|cuenta)\b/i.test(low) ? 'ES' : (inp.lang || 'EN');
  const cardType = inp.cardType || 'Standard Checking';
  const tempCase = {
    id: newId,
    uc: null,
    title: reason,
    rawId: inp.rawId || 'CRM-' + newId.replace('DSP-', ''),
    segment: inp.accountCategory || 'Personal',
    cardType,
    channel: inp.channel,
    lang: detectedLang,
    reason,
    amount: Number(inp.amount) || 0,
    crmCriticality: inp.crmCriticality,
    customerWordingUrgency: /urgent|critical/i.test(low) ? 'Customer wrote "URGENT"' : 'Standard',
    legalRisk,
    legalTrigger: legalQuote ? { code: 'LEGAL_TRIGGER', quote: legalQuote } : null,
    evidenceComplete: !missingEv,
    missingEvidence: missingEv ? ['Supporting Receipt'] : [],
    recordConflict: conflict,
    cardAction: isCard ? 'provide_block_links' : null,
    attachment: inp.attachment || null,
    ambiguity: inp.ambiguity || null,
    version: 1,
    parentId: null,
    children: isSplit ? [`${newId}-A`, `${newId}-B`] : [],
    crmVerified: inp.verified,
    sysVerified: inp.verified,
    status: 'open',
    queue: 'L1',
    slaMinsLeft: legalRisk === 'High' ? 15 : 120,
    slaTotalMins: 180,
    claimedBy: null,
    msg: inp.msg,
    draft: inp.ambiguity
      ? '[Awaiting operator selection between Option A and Option B]'
      : !inp.verified
        ? `Dear ${inp.rawId},\n\nThank you for contacting Northbridge Bank (Ref: ${newId}). For your security, we could not verify your sender details on file. Please reply from your registered email or call us so we can assist you.\n\nRegards,\nNorthbridge Disputes Team`
        : legalRisk === 'High'
          ? `Dear ${inp.rawId},\n\nThank you for contacting Northbridge Bank regarding your ${reason} inquiry (Ref: ${newId}) for ${money(inp.amount)}. A senior disputes specialist is reviewing your case and will respond via your registered channel shortly.\n\nSincerely,\nNorthbridge Disputes Team`
          : isCard
            ? (detectedLang === 'ES'
              ? `Estimado/a ${inp.rawId},\n\nHemos recibido su disputa (Ref: ${newId}) por ${money(inp.amount)}. Para proteger su cuenta de inmediato, bloquee su tarjeta en Banca en Línea (https://netbank.northbridge.example/cards/block) o llame al +1-800-555-0199.\n\nAtentamente,\nEquipo de Disputas Northbridge`
              : `Dear ${inp.rawId},\n\nWe have received your unauthorized card dispute (Ref: ${newId}) for ${money(inp.amount)}. To protect your account immediately, please lock your card via Net Banking (https://netbank.northbridge.example/cards/block) or 24/7 Phone Banking (+1-800-555-0199).\n\nRegards,\nNorthbridge Disputes Team`)
            : missingEv
              ? `Dear ${inp.rawId},\n\nThank you for reporting your ${reason} dispute (Ref: ${newId}) for ${money(inp.amount)}. To complete our review, please reply with your supporting receipt within ${state.timeoutDays} days.\n\nRegards,\nNorthbridge Disputes Team`
              : `Dear ${inp.rawId},\n\nWe have reviewed your ${reason} dispute (Ref: ${newId}) for ${money(inp.amount)}. Our disputes team is finalizing the resolution and will send you a confirmation shortly.\n\nRegards,\nNorthbridge Disputes Team`,
    rating: null
  };
  const rule = evalRule(tempCase, state.l2Threshold, null, state);
  tempCase.queue = rule.queue;
  return { isDispute, tempCase };
}

export function CrmIntake() {
  const { state, patchState, go, toast, runIngestSequence } = useNora();
  const inp = state.simInput;
  const preview = analyzeSimInput(state, 'DSP-2026-PREVIEW');
  const tc = preview.tempCase;
  const fmtTab = state.simFormatTab || 'visual';
  const fileType = state.simFileType || (tc.attachment ? 'CRM + Photo Attachment' : 'Northbridge CRM Ticket');

  const presetBtns = [
    ['dup', '$38.2k Duplicate'], ['social', 'Social Media Threat'], ['card', 'ES Card Fraud'], ['legal', 'Legal Threat'],
    ['atm', 'ATM Conflict'], ['split', 'Multi-Split'], ['ocr', 'Statement Photo OCR'],
    ['ambig', 'Ambiguous Policy'], ['badid', 'Bad Sender'], ['refund', '$1,850 Regulator'],
    ['chargeback', '$640 Chargeback'], ['standing', 'ES Standing Order'], ['wirefee', '$310 Wire Fee'],
    ['loan', '$52k Counsel'], ['nondisp', 'Non-Dispute']
  ];

  const loadSimPreset = k => {
    patchState({
      simPreset: k,
      simBatch: null,
      simFileType: 'CRM Preset',
      simInput: JSON.parse(JSON.stringify(SIM_PRESETS[k]))
    });
  };

  const loadSampleBatch = () => {
    const sampleKeys = ['dup', 'card', 'legal', 'ocr', 'nondisp'];
    const batch = sampleKeys.map(key => ({
      ...JSON.parse(JSON.stringify(SIM_PRESETS[key])),
      fileType: key === 'ocr' ? 'CSV + Photo' : 'CSV Row'
    }));
    patchState({
      simPreset: null,
      simBatch: batch,
      simInput: JSON.parse(JSON.stringify(batch[0])),
      simFileType: 'CSV Batch (5 cases)',
      simFormatTab: 'visual'
    });
    toast('Loaded sample .CSV batch (5 CRM cases).');
  };

  const submitIntakeToQueue = () => {
    if (Array.isArray(state.simBatch) && state.simBatch.length > 1) {
      let nextCases = [...state.cases];
      let lastId = state.activeCaseId;
      state.simBatch.forEach((row, idx) => {
        const res = analyzeSimInput({ ...state, cases: nextCases }, null, row);
        if (!res.isDispute) return;
        const c = { ...res.tempCase, verifiedUpTo: 5, justIngested: Date.now() + idx };
        nextCases = [c, ...nextCases];
        lastId = c.id;
      });
      patchState({ cases: nextCases, activeCaseId: lastId, simBatch: null });
      runIngestSequence();
      return;
    }

    if (!preview.isDispute) {
      toast('Filtered by Upstream CRM: Not a transaction dispute — did not enter queue.');
      return;
    }
    const res = analyzeSimInput(state);
    const c = { ...res.tempCase, verifiedUpTo: 5, justIngested: Date.now() };
    patchState(prev => ({
      ...prev,
      cases: [c, ...prev.cases],
      activeCaseId: c.id
    }));
    runIngestSequence();
  };

  const crmEnvelope = {
    source: 'Northbridge CRM',
    caseId: tc.id,
    accountCategory: tc.segment,
    rawId: tc.rawId,
    amount: tc.amount,
    eligible_dispute: preview.isDispute,
    crm_criticality: tc.crmCriticality,
    cardType: tc.cardType,
    channel: tc.channel,
    language: tc.lang,
    crmVerified: tc.crmVerified,
    attachment: tc.attachment ? tc.attachment.name : null,
    scenario_summary: tc.msg
  };
  const csvSample = `rawId,channel,lang,amount,crmCriticality,cardType,crmVerified,msg\n"${tc.rawId}","${tc.channel}","${tc.lang}",${tc.amount},"${tc.crmCriticality}","${tc.cardType}",${tc.crmVerified},"${(tc.msg || '').replace(/"/g, '""')}"`;
  const txtSample = `CRM reference: ${tc.rawId} (${tc.channel} · ${tc.lang})\nCRM Priority Tag: ${tc.crmCriticality}\nAmount: ${money(tc.amount)}\n\n${tc.msg}`;

  const updateSimInput = patch => {
    patchState(prev => ({
      ...prev,
      simPreset: null,
      simInput: { ...prev.simInput, ...patch }
    }));
  };

  const isBatch = Array.isArray(state.simBatch) && state.simBatch.length > 1;

  return (
    <>
      <div className="alert blue" style={{ marginBottom: 14 }}>
        <div>
          <b>What is being imported &amp; Why:</b> Upstream Northbridge CRM filters out non-disputes and sends eligible customer dispute tickets here. Submitting hands them to <b>Nora</b> to extract facts, score customer sentiment &amp; risk, and sort them into <b>Red / Amber / Green</b> priority buckets before human review.
        </div>
      </div>

      <div className="sim-layout">
        <div className="card">
          <div className="card-h"><h3>Import Disputes from Northbridge CRM</h3><span className="badge b-navy">CRM Feed</span></div>
          <div className="card-b">
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>
              Quick Demo Imports
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              <button type="button" className="btn sm" onClick={loadSampleBatch}>Load Sample CRM Batch (5)</button>
              <button type="button" className="btn sm" onClick={() => loadSimPreset('dup')}>Single: $38.2k Duplicate</button>
              <button type="button" className="btn sm" onClick={() => loadSimPreset('social')}>Single: Social Media Threat</button>
            </div>

            <details className="more-acts" style={{ marginTop: 4, marginBottom: 14 }}>
              <summary>Custom / Sample Test Ticket ▾</summary>
              <div style={{ paddingTop: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  All Sample Scenarios ({presetBtns.length})
                </div>
                <div className="preset-chips">
                  {presetBtns.map(([k, lbl]) => (
                    <button key={k} type="button" className={state.simPreset === k ? 'on' : ''} onClick={() => loadSimPreset(k)}>{lbl}</button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="fld">
                    <label htmlFor="crm-account-category">Account Category</label>
                    <select id="crm-account-category" value={inp.accountCategory || 'Personal'} onChange={e => updateSimInput({ accountCategory: e.target.value })}>
                      {['Personal', 'Business'].map(cat => <option key={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Account / Card Tier</label>
                    <select style={{ width: '100%', padding: 9, border: '1px solid var(--border-strong)', borderRadius: 9 }} value={inp.cardType || 'Corporate'} onChange={e => updateSimInput({ cardType: e.target.value })}>
                      {['Corporate', 'Platinum Credit', 'Standard Checking', 'Standard Debit'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="fld">
                    <label>Amount (USD)</label>
                    <input type="number" value={inp.amount} onChange={e => updateSimInput({ amount: Number(e.target.value) })} />
                  </div>
                  <div className="fld">
                    <label>CRM Priority Tag</label>
                    <select style={{ width: '100%', padding: 9, border: '1px solid var(--border-strong)', borderRadius: 9 }} value={inp.crmCriticality} onChange={e => updateSimInput({ crmCriticality: e.target.value })}>
                      {['High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div className="fld">
                    <label>Channel</label>
                    <select style={{ width: '100%', padding: 9, border: '1px solid var(--border-strong)', borderRadius: 9 }} value={inp.channel} onChange={e => updateSimInput({ channel: e.target.value })}>
                      {['Email', 'Web Form', 'Chat'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Language</label>
                    <select style={{ width: '100%', padding: 9, border: '1px solid var(--border-strong)', borderRadius: 9 }} value={inp.lang} onChange={e => updateSimInput({ lang: e.target.value })}>
                      {['EN', 'ES'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                  <div className="fld">
                    <label>CRM Sender Check</label>
                    <select style={{ width: '100%', padding: 9, border: '1px solid var(--border-strong)', borderRadius: 9 }} value={String(inp.verified)} onChange={e => updateSimInput({ verified: e.target.value === 'true' })}>
                      <option value="true">Verified</option>
                      <option value="false">Mismatch</option>
                    </select>
                  </div>
                </div>
              </div>
            </details>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => go('queue')}>Cancel</button>
              <button type="button" className="btn pri" onClick={submitIntakeToQueue}>
                {isBatch ? `Import ${state.simBatch.length} CRM Cases →` : preview.isDispute ? 'Import & Run Nora →' : 'Test CRM Filter'}
              </button>
            </div>
          </div>
        </div>

        <div id="simPreviewCard">
          <div className="card">
            <div className="card-h">
              <h3>{isBatch ? `Incoming CRM Batch (${state.simBatch.length} Tickets)` : 'Incoming CRM Ticket Preview'}</h3>
              <span className={`badge ${preview.isDispute ? 'b-blue' : 'b-bad'}`}>
                {isBatch ? 'Multi-Ticket Batch' : preview.isDispute ? 'Ready for Nora' : 'Filtered by CRM'}
              </span>
            </div>
            <div className="card-b">
              {isBatch ? (
                <>
                  <div className="alert blue"><div><b>Batch Ready:</b> {state.simBatch.length} CRM records loaded. Click Import to let <b>Nora</b> classify buckets, sentiment, and risk.</div></div>
                  <div className="tbl-wrap" style={{ marginBottom: 14 }}>
                    <table className="tbl" style={{ fontSize: 12 }}>
                      <thead><tr><th>CRM reference</th><th>Source</th><th className="r">Amount</th><th>CRM Filter</th></tr></thead>
                      <tbody>
                        {state.simBatch.map((row, i) => {
                          const r = analyzeSimInput(state, `BATCH-${i + 1}`, row);
                          return (
                            <tr key={`${row.rawId}-${i}`}>
                              <td><b>{row.rawId}</b><div style={{ fontSize: 11, color: 'var(--muted)' }}>{row.channel} · {row.lang}</div></td>
                              <td><span className="badge b-slate">{row.fileType || 'CSV Row'}</span></td>
                              <td className="r mono">{money(row.amount)}</td>
                              <td>{r.isDispute ? <span className="badge b-blue">Eligible ({row.crmCriticality})</span> : <span className="badge b-bad">Filtered Out</span>}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : preview.isDispute ? (
                <div className="alert blue"><div><b>Ready for Intake:</b> Upstream CRM confirmed this is an eligible dispute. Click Import to let <b>Nora</b> assign priority bucket, sentiment heatmap, and policy route.</div></div>
              ) : (
                <div className="alert bad"><div><b>Filtered Out by CRM:</b> Non-dispute detected (password reset / compliment). Excluded before entering the Disputes Queue.</div></div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--muted)' }}>CRM Payload View</span>
                <div className="fmt-tabs">
                  {['visual', 'json', 'csv', 'txt'].map(tab => (
                    <button key={tab} type="button" className={fmtTab === tab ? 'on' : ''} onClick={() => patchState({ simFormatTab: tab })}>
                      {tab === 'visual' ? 'Visual' : `.${tab.toUpperCase()}`}
                    </button>
                  ))}
                </div>
              </div>

              {fmtTab === 'visual' && (
                <>
                  <div className="info-grid" style={{ marginTop: 8 }}>
                    <div className="info-tile"><span>Source</span><b>{fileType}</b></div>
                    <div className="info-tile"><span>CRM Priority Tag</span><b>{tc.crmCriticality}</b></div>
                    <div className="info-tile"><span>CRM Sender Check</span><b style={{ color: tc.crmVerified ? 'var(--ok)' : 'var(--bad)' }}>{tc.crmVerified ? '✓ Verified' : '✗ Mismatch'}</b></div>
                  </div>
                  <ul className="kv">
                    <li><span>CRM reference</span><b className="mono">{tc.rawId} · Northbridge CRM</b></li>
                    <li><span>Channel</span><b>{tc.channel} · {tc.lang}</b></li>
                    <li><span>Account / Card Tier</span><b>{tc.cardType}</b></li>
                    <li><span>Disputed Amount</span><b className="mono">{money(tc.amount)}</b></li>
                    <li><span>Attachment</span><b>{tc.attachment ? `📎 ${tc.attachment.name} (${tc.attachment.type})` : 'None (Text-only)'}</b></li>
                  </ul>
                  <div className="msg-box" style={{ marginTop: 10, marginBottom: 0 }}>
                    <div className="msg-h"><b>Sample Dispute Summary</b><span>Awaiting Nora Triage</span></div>
                    <div className="msg-b">{tc.msg}</div>
                  </div>
                </>
              )}
              {fmtTab === 'json' && <pre className="crm-code">{JSON.stringify(crmEnvelope, null, 2)}</pre>}
              {fmtTab === 'csv' && <pre className="crm-code">{csvSample}</pre>}
              {fmtTab === 'txt' && <pre className="crm-code">{txtSample}</pre>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
