function approveToHandback(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!roleCanAct(c).ok) return;
  if(STATE.role==='L1' && classifyBucket(c)==='red'){
    toast('L1 cannot approve Red-bucket cases — draft your response and escalate to L2.');
    return;
  }
  if(c.ambiguity && !c.ambiguity.chosenOption){ toast('Select Option A or Option B before approving.'); return; }
  const ed = document.getElementById('draftEditor');
  if(ed) c.draft = ed.value;
  const notes = document.getElementById('l1NotesEditor');
  if(notes && notes.value.trim()) c.l1Notes = notes.value.trim();
  c.verifiedUpTo = 6;
  c.status = 'crm_handback';
  c.claimedBy = null;
  STATE.handoffRating = 5;
  openHandoffModal(c.id);
}

function openHandoffModal(id){
  const c = STATE.cases.find(x=>x.id===id);
  const root = document.getElementById('modalRoot');
  const draw = () => {
    root.innerHTML = `
    <div class="modal-bg" onclick="if(event.target===this)finishHandoff('${c.id}','queue_only')">
      <div class="modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0;font-size:17px">CRM Handback &amp; Customer Rating</h3>
          <span class="badge b-ok">✓ CRM Recipient Verified</span>
        </div>
        <p style="margin:0 0 12px;font-size:12.5px;color:var(--muted)"><b>${c.id}</b> (${esc(c.rawId)}) is approved for CRM delivery. Optionally record customer closure rating or rejection before moving to the CRM Handback Queue.</p>
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px 12px;font-size:12px;max-height:110px;overflow:auto;white-space:pre-wrap;margin-bottom:14px">${esc(c.draft)}</div>
        <div style="font-size:12px;font-weight:600;margin-bottom:6px">Customer Closure Rating (CSAT)</div>
        <div class="stars" style="margin-bottom:16px">
          ${[1,2,3,4,5].map(n=>`<button type="button" class="star-btn ${STATE.handoffRating>=n?'on':''}" onclick="STATE.handoffRating=${n};openHandoffModal('${c.id}')">★</button>`).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
          <button class="btn" onclick="finishHandoff('${c.id}','queue_only')">Queue Only</button>
          <button class="btn bad" onclick="finishHandoff('${c.id}','reject')">Customer Rejects (v2)</button>
          <button class="btn ok" onclick="finishHandoff('${c.id}','accept')">Accept &amp; Deliver (${STATE.handoffRating||5}★)</button>
        </div>
      </div>
    </div>`;
  };
  draw();
}

function finishHandoff(id, mode){
  const c = STATE.cases.find(x=>x.id===id);
  document.getElementById('modalRoot').innerHTML = '';
  if(mode==='accept'){
    c.status = 'delivered';
    c.rating = STATE.handoffRating || 5;
    toast(`${id} delivered via CRM with ${c.rating}★ customer rating.`);
  } else if(mode==='reject'){
    c.version += 1;
    c.status = 'open';
    c.manualQueue = 'L2';
    c.claimedBy = null;
    c.rating = STATE.handoffRating || 1;
    c.v2Summary = `Account rejected v${c.version-1} resolution. Re-run through 4-stage workflow and escalated to human L2 operator.`;
    c.draft = c.lang==='ES'
      ? `Estimado/a titular,\n\nGracias por su respuesta sobre la disputa ${c.id} (Versión ${c.version}). Hemos reabierto su caso con sus comentarios y un especialista senior está revisando los detalles.\n\nLe enviaremos una actualización pronto.\n\nAtentamente,\nEquipo de Disputas Northbridge`
      : `Dear Cardholder,\n\nThank you for your follow-up regarding dispute ${c.id} (Version ${c.version}). We have reopened your case with your latest feedback and assigned a senior disputes specialist to review the details.\n\nWe will follow up with an updated resolution shortly.\n\nRegards,\nNorthbridge Disputes Team`;
    toast(`${id} rejected → Reopened as v${c.version} (L2).`);
  } else {
    c.status = 'crm_handback';
    toast(`${id} queued in CRM Handback.`);
  }
  go('handback');
}

function markAwaiting(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!roleCanAct(c).ok) return;
  c.status = 'awaiting_customer';
  c.claimedBy = null;
  toast(`${id} set to Awaiting Customer (${STATE.timeoutDays}-day timeout active).`);
  go('queue');
}

function recordCustomerEvidence(id){
  const c = STATE.cases.find(x=>x.id===id);
  c.evidenceComplete = true;
  c.missingEvidence = [];
  c.status = 'open';
  toast(`Evidence recorded for ${id}; case returned to active queue.`);
  render();
}

function toggleL1Check(id, chkId, checked){
  const c = STATE.cases.find(x=>x.id===id);
  if(!c) return;
  if(!Array.isArray(c._l1Checks)) c._l1Checks = [];
  if(checked && !c._l1Checks.includes(chkId)) c._l1Checks.push(chkId);
  if(!checked) c._l1Checks = c._l1Checks.filter(x=>x!==chkId);
}

function escalateHuman(id, target){
  const c = STATE.cases.find(x=>x.id===id);
  if(!roleCanAct(c).ok) return;
  const aiBaseline = c.draft || '';
  const ed = document.getElementById('draftEditor');
  if(ed) c.draft = ed.value;
  const notes = document.getElementById('l1NotesEditor');
  if(notes && notes.value.trim()) c.l1Notes = notes.value.trim();
  const checkedBoxes = Array.from(document.querySelectorAll('.l1-chk:checked')).map(el=>el.value);
  const askSel = document.getElementById('l1AskSelect');
  const askVal = askSel ? askSel.value : (c._l1Ask || 'approve_draft');
  if(STATE.role==='L1'){
    c.l1Reviewed = true;
    c.l1Review = {
      actor: ROLE_SHORT[STATE.role],
      at: 'Just now',
      checks: checkedBoxes.length ? checkedBoxes : (c._l1Checks || []),
      ask: askVal,
      notes: c.l1Notes || 'Verified facts and escalated to Manager.',
      divergedFromAi: askVal !== 'approve_draft' || (aiBaseline.trim() !== (c.draft||'').trim()),
      aiDraftBaseline: aiBaseline
    };
  }
  c.manualQueue = target || 'L2';
  c.claimedBy = null;
  toast(`${id} drafted & escalated to ${c.manualQueue} with L1 verification.`);
  go('queue');
}

function parkCase(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!roleCanAct(c).ok) return;
  const notes = document.getElementById('l1NotesEditor');
  if(notes && notes.value.trim()) c.l1Notes = notes.value.trim();
  c.status = 'parked';
  c.claimedBy = null;
  toast(`${id} parked for follow-up.`);
  go('queue');
}

function flagTechException(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!c) return;
  const root = document.getElementById('modalRoot');
  root.innerHTML = `
  <div class="modal-bg" onclick="if(event.target===this)document.getElementById('modalRoot').innerHTML=''">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0;font-size:16px">Flag AI Mistake → Tech Team</h3>
        <span class="badge b-bad">Exception Route</span>
      </div>
      <p style="margin:0 0 10px;font-size:12.5px;color:var(--muted)">You do not need to diagnose or re-run the AI. Flag what looks wrong on <b>${c.id}</b> and the rules engine will route it to the backend tech team.</p>
      <textarea id="techFlagReason" class="draft-area" style="min-height:90px" placeholder="Briefly note why this AI output is unacceptable..."></textarea>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button class="btn" onclick="document.getElementById('modalRoot').innerHTML=''">Cancel</button>
        <button class="btn bad" onclick="submitTechException('${c.id}')">Route Exception to Tech Team</button>
      </div>
    </div>
  </div>`;
}

function submitTechException(id){
  const c = STATE.cases.find(x=>x.id===id);
  const txt = (document.getElementById('techFlagReason')?.value || '').trim();
  if(!txt){ toast('Please enter a brief note before routing to Tech.'); return; }
  if(!c.feedback) c.feedback = [];
  c.feedback.push({verdict:'down', step:'Human Review', reason:txt, actor:ROLE_SHORT[STATE.role], at:'Just now'});
  c.status = 'tech_exception';
  c.manualQueue = 'Tech';
  c.claimedBy = null;
  document.getElementById('modalRoot').innerHTML = '';
  toast(`${id} flagged & routed to Backend Tech Team.`);
  go('queue');
}

function resolveTechException(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!c) return;
  if(!c.feedback) c.feedback = [];
  c.feedback.push({verdict:'up', step:'Tech Calibration', reason:'Nora extraction/routing tuned & verified by Tech Ops', actor:ROLE_SHORT[STATE.role], at:'Just now'});
  c.status = 'open';
  c.manualQueue = null;
  c.claimedBy = null;
  toast(`${id} calibrated by Tech Ops and returned to active queue.`);
  go('queue');
}

function returnToL1(id){
  const c = STATE.cases.find(x=>x.id===id);
  if(!roleCanAct(c).ok) return;
  c.manualQueue = 'L1';
  c.claimedBy = null;
  toast(`${id} returned to L1 Operator queue.`);
  render();
}

function chooseAmbiguity(id, optId){
  const c = STATE.cases.find(x=>x.id===id);
  if(!c || !c.ambiguity) return;
  const opt = c.ambiguity.options.find(o=>o.id===optId);
  if(!opt) return;
  c.ambiguity.chosenOption = optId;
  c.draft = opt.draftPatch;
  if(optId === 'B') c.manualQueue = 'L2';
  else delete c.manualQueue;
  toast(`Selected Option ${optId} (${opt.label}) for ${id}.`);
  render();
}

let INGEST_RAF = null;
function runIngestSequence(){
  if(INGEST_RAF){ cancelAnimationFrame(INGEST_RAF); INGEST_RAF = null; }
  const thoughts = [
    ['Nora is reading incoming dispute context…', 'Normalizing channels & language signals'],
    ['Extracting intent & key entities…', 'Mapping unstructured text into structured fields'],
    ['Scoring sentiment, legal & reputational risk…', 'Detecting thermal tone, social & legal triggers'],
    ['Evaluating evidence & identity signals…', 'Verifying dual-layer trust & completeness'],
    ['Sorting into priority buckets…', 'Organizing Red, Amber & Green workloads']
  ];
  const totalMs = 20000;
  let start = null;
  let done = false;
  const root = document.getElementById('modalRoot');

  root.innerHTML = `
  <div class="ai-overlay" role="dialog" aria-modal="true" aria-label="Nora Live Triage">
    <div class="ai-sheet">
      <div class="ai-sheet-top">
        <span>Nora · Live Triage Engine</span>
        <span id="aiTimerTxt">00:20 · Active</span>
      </div>
      <div class="ai-sheet-body">
        <div class="ai-canvas-wrap"><canvas id="aiSphereCanvas"></canvas></div>
        <div id="aiPills" class="ai-pills">
          <span class="act">01 Context</span>
          <span>02 Entities</span>
          <span>03 Risk &amp; Heat</span>
          <span>04 Trust</span>
          <span>05 Buckets</span>
        </div>
        <div class="ai-prog-track"><div id="aiProgFill" class="ai-prog-fill"></div></div>
        <h3 id="aiThoughtTxt" class="ai-shimmer">${thoughts[0][0]}</h3>
        <p id="aiSubTxt" class="ai-sub">${thoughts[0][1]}</p>
        <div id="aiDoneArea"></div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('aiSphereCanvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 532, H = 250;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  // 200-particle 3D Fibonacci sphere + dual comet orbital rings + magnetic thought-wave ripples
  const palette = [[4,22,61],[7,36,98],[51,65,85],[246,166,76]];
  const N = 200;
  const phi = Math.PI * (3 - Math.sqrt(5));
  const pts = Array.from({length:N}, (_, i)=>{
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = phi * i;
    const rgb = i % 14 === 0 ? palette[3] : i % 4 === 0 ? palette[2] : i % 2 === 0 ? palette[1] : palette[0];
    return { x: Math.cos(th) * r, y, z: Math.sin(th) * r, rgb, phase: i * 0.41 };
  });

  const motes = Array.from({length:24}, (_, i)=>({
    ang: (i / 24) * Math.PI * 2,
    dist: 102 + (i % 5) * 13,
    speed: (i % 2 === 0 ? 1 : -1) * (0.16 + (i % 4) * 0.05),
    r: 1 + (i % 3) * 0.45
  }));

  let lastStep = 0;
  const drawFrame = (now) => {
    if(!document.getElementById('aiSphereCanvas')) return;
    if(start === null) start = now;
    const elapsed = Math.max(0, now - start);
    const prog = Math.min(1, elapsed / totalMs);
    const stepIdx = Math.min(thoughts.length - 1, Math.max(0, Math.floor(prog * thoughts.length)));
    const pFill = document.getElementById('aiProgFill');
    if(pFill) pFill.style.width = Math.round(prog * 100) + '%';
    const remSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
    const tTxt = document.getElementById('aiTimerTxt');
    if(tTxt && !done) tTxt.textContent = `00:${String(remSec).padStart(2,'0')} · Active`;

    if(!done && stepIdx !== lastStep){
      lastStep = stepIdx;
      const th = document.getElementById('aiThoughtTxt');
      const sb = document.getElementById('aiSubTxt');
      const pills = document.getElementById('aiPills');
      if(th){ th.textContent = thoughts[stepIdx][0]; sb.textContent = thoughts[stepIdx][1]; }
      if(pills){
        Array.from(pills.children).forEach((el, idx)=>{
          el.className = idx < stepIdx ? 'ok' : idx === stepIdx ? 'act' : '';
        });
      }
    }

    ctx.clearRect(0, 0, W, H);
    const t = elapsed * 0.001;
    const cx = W / 2, cy = H / 2;
    const baseR = done ? 86 : 80 + Math.sin(t * 1.9) * 5;
    const rotY = t * (done ? 0.28 : 0.65);
    const rotX = Math.sin(t * 0.42) * 0.36;
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    // Multi-stop luminous aura
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 134);
    glow.addColorStop(0, done ? 'rgba(5,150,105,0.20)' : 'rgba(29,78,216,0.18)');
    glow.addColorStop(0.45, done ? 'rgba(16,185,129,0.07)' : 'rgba(99,102,241,0.08)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 134, 0, Math.PI * 2);
    ctx.fill();

    // Expanding magnetic thought-wave ripple every 2.2s
    if(!done){
      const rProg = (t % 2.2) / 2.2;
      const ripR = baseR * (0.45 + rProg * 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, ripR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(37,99,235,${(1 - rProg) * 0.22})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Dual 3D gyroscope rings with orbiting luminous comets
    [0, 1].forEach(ringIdx => {
      const rRad = baseR + 22 + ringIdx * 10;
      const tilt = ringIdx === 0 ? t * 0.32 : -t * 0.26 + 1.05;
      const scY = ringIdx === 0 ? 0.33 : 0.42;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.scale(1, scY);
      ctx.beginPath();
      ctx.arc(0, 0, rRad, 0, Math.PI * 2);
      ctx.strokeStyle = done ? `rgba(5,150,105,${0.22 - ringIdx * 0.06})` : `rgba(29,78,216,${0.20 - ringIdx * 0.06})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      // Orbiting comet spark on the ring
      const cAng = t * (ringIdx === 0 ? 1.8 : -1.5) + ringIdx * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(cAng) * rRad, Math.sin(cAng) * rRad, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#059669' : (ringIdx === 0 ? '#2563EB' : '#F59E0B');
      ctx.fill();
      ctx.restore();
    });

    // Ambient floating motes
    for(const m of motes){
      const a = m.ang + t * m.speed;
      const mx = cx + Math.cos(a) * m.dist;
      const my = cy + Math.sin(a) * m.dist * 0.72;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fillStyle = done ? 'rgba(5,150,105,0.28)' : 'rgba(99,102,241,0.25)';
      ctx.fill();
    }

    // Project 3D sphere points with organic harmonic wave
    const proj = pts.map(p => {
      const wave = done ? 1 : 1 + Math.sin(t * 2.5 + p.phase) * 0.085 + Math.cos(t * 1.8 + p.y * 4) * 0.04;
      const px = p.x * wave, py = p.y * wave, pz = p.z * wave;
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;
      const y2 = py * cosX - z1 * sinX;
      const z2 = py * sinX + z1 * cosX;
      const depth = (z2 + 1.5) / 2.5;
      return { sx: cx + x1 * baseR, sy: cy + y2 * baseR, z: z2, depth, rgb: p.rgb };
    }).sort((a, b) => a.z - b.z);

    // Synaptic connections on front hemisphere
    ctx.lineWidth = 0.85;
    for(let i = 0; i < proj.length; i++){
      const a = proj[i];
      if(a.z < -0.1) continue;
      for(let j = i + 1; j < proj.length; j++){
        const b = proj[j];
        const dx = a.sx - b.sx, dy = a.sy - b.sy;
        const d2 = dx * dx + dy * dy;
        if(d2 < 520){
          const alpha = (1 - d2 / 520) * 0.22 * a.depth;
          ctx.strokeStyle = done ? `rgba(5,150,105,${alpha})` : `rgba(29,78,216,${alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }

    // Draw particles back-to-front
    for(const p of proj){
      const r = 1.15 + p.depth * 2.25;
      const alpha = 0.2 + p.depth * 0.8;
      const [cr, cg, cb] = done ? [5, 150, 105] : p.rgb;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
      ctx.fill();
    }

    // Soft glowing inner core nucleus
    const coreR = done ? 12 : 9 + Math.sin(t * 2.8) * 2;
    const coreGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR * 2.4);
    coreGrad.addColorStop(0, done ? 'rgba(5,150,105,0.95)' : 'rgba(29,78,216,0.92)');
    coreGrad.addColorStop(0.5, done ? 'rgba(16,185,129,0.35)' : 'rgba(99,102,241,0.3)');
    coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2.4, 0, Math.PI * 2);
    ctx.fill();

    if(elapsed >= totalMs && !done){
      done = true;
      const pills = document.getElementById('aiPills');
      if(pills) Array.from(pills.children).forEach(el=>{ el.className = 'ok'; });
      const th = document.getElementById('aiThoughtTxt');
      th.className = 'ai-shimmer done';
      th.textContent = "All sorted — Nora is ready for you.";
      document.getElementById('aiSubTxt').textContent = 'Classification complete — priority buckets and sentiment heatmap are live.';
      const pFill = document.getElementById('aiProgFill');
      if(pFill){ pFill.style.width = '100%'; pFill.classList.add('done'); }
      const tTxt = document.getElementById('aiTimerTxt');
      if(tTxt) tTxt.textContent = 'Complete · Ready';
      document.getElementById('aiDoneArea').innerHTML = `
        <div class="ai-chirp">Nora organized your queue cleanly — <b>Red</b> needs your attention first.</div>
        <button type="button" class="btn pri" style="width:100%;margin-top:14px;padding:11px 16px" onclick="finishIngestOverlay()">Open Disputes Queue →</button>`;
    }

    INGEST_RAF = requestAnimationFrame(drawFrame);
  };

  INGEST_RAF = requestAnimationFrame(drawFrame);
}

function finishIngestOverlay(){
  if(INGEST_RAF){ cancelAnimationFrame(INGEST_RAF); INGEST_RAF = null; }
  document.getElementById('modalRoot').innerHTML = '';
  STATE.qBucket = 'red';
  STATE.qConsoleTab = 'todo';
  go('queue');
}

/* Immutable Versioned Rulesets & Maker-Checker Governance */
function selectRuleset(id){
  STATE.selectedRulesetId = id;
  render();
}

function nextRulesetId(){
  const nums = (STATE.rulesets||[]).map(r=>parseInt((r.id.match(/\d+$/)||['0'])[0],10)).filter(n=>!isNaN(n));
  const maxN = nums.length ? Math.max(...nums) : 0;
  return 'RS-2026-' + String(maxN + 1).padStart(3,'0');
}

function forkRulesetDraft(sourceId, reason){
  const src = getRulesetById(sourceId);
  if(!src) return null;
  if(src.status === 'draft') return src;
  const existingDraft = STATE.rulesets.find(r=>r.status==='draft' && r.parentId===src.id);
  if(existingDraft){
    STATE.selectedRulesetId = existingDraft.id;
    return existingDraft;
  }
  const newId = nextRulesetId();
  const verNum = (STATE.rulesets.length + 1);
  const draft = JSON.parse(JSON.stringify(src));
  draft.id = newId;
  draft.parentId = src.id;
  draft.version = `v1.${verNum}`;
  draft.status = 'draft';
  draft.maker = ROLE_SHORT[STATE.role] || 'David Chen';
  draft.checker = 'Priya Nair';
  draft.approver = 'Chief Risk Officer';
  draft.goLiveAt = 'Pending Approval';
  draft.changeSummary = reason || `Modified from ${src.id} by ${draft.maker}`;
  STATE.rulesets.unshift(draft);
  STATE.selectedRulesetId = newId;
  toast(`Approved rulesets are immutable — created Draft ${newId} (Parent: ${src.id}).`);
  return draft;
}

function updateDraftParam(rulesetId, paramKey, val){
  if(STATE.role !== 'RULES'){ toast('Switch to David Chen (Rules Admin) to modify rulesets.'); return; }
  let rs = getRulesetById(rulesetId);
  if(!rs) return;
  if(rs.status !== 'draft'){
    rs = forkRulesetDraft(rs.id, `Adjusted ${paramKey} to ${val}`);
  }
  rs[paramKey] = val;
  if(paramKey==='l2Threshold'){
    const r4 = rs.rules.find(r=>r.id==='R4');
    if(r4) r4.value = val;
  }
  if(paramKey==='platinumCap'){
    const r5 = rs.rules.find(r=>r.id==='R5');
    if(r5) r5.value = val;
  }
  render();
}

function openRuleEditorModal(rulesetId, ruleId){
  if(STATE.role !== 'RULES'){ toast('Switch to David Chen (Rules Admin) to edit or add rules.'); return; }
  const rs = getRulesetById(rulesetId);
  if(!rs) return;
  const isNew = !ruleId;
  const existing = isNew ? null : rs.rules.find(r=>r.id===ruleId);
  const nextRuleNum = 'R' + (Math.max(8, ...rs.rules.map(r=>parseInt(r.id.replace(/\D/g,''),10)||0)) + 1);
  const root = document.getElementById('modalRoot');
  root.innerHTML = `
  <div class="modal-bg" onclick="if(event.target===this)document.getElementById('modalRoot').innerHTML=''">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0;font-size:16px">${isNew?`Add New Rule (${nextRuleNum})`:`Edit Rule ${existing.id}`}</h3>
        <span class="badge ${rs.status==='draft'?'b-amber':'b-blue'}">${rs.status==='draft'?`Draft ${rs.id}`:`Will Fork New Ruleset from ${rs.id}`}</span>
      </div>
      ${rs.status!=='draft'?`<div class="alert warn" style="margin-bottom:10px"><div><b>Immutable Policy Rule:</b> Saving changes to an approved ruleset creates a <b>new Draft Ruleset ID</b>; ${rs.id} remains untouched.</div></div>`:''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="fld"><label>Rule Name</label><input id="reName" value="${esc(existing?existing.name:'Reputational Risk High')}"></div>
        <div class="fld"><label>Condition Field</label><select id="reField" style="width:100%;padding:8px;border:1px solid var(--border-strong);border-radius:4px">
          ${[
            ['reputational_risk','Reputational Risk (Social Media)'],
            ['sentiment','Customer Sentiment'],
            ['legal_risk','Legal Liability'],
            ['amount','Disputed Amount ($)'],
            ['crm_criticality','CRM Priority Tag'],
            ['segment','Customer Segment'],
            ['evidence_complete','Evidence Complete'],
            ['identity_verified','Identity Verified'],
            ['default','Default Fallback']
          ].map(([k,lbl])=>`<option value="${k}" ${(existing&&existing.field===k)?'selected':''}>${lbl}</option>`).join('')}
        </select></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="fld"><label>Match Value</label><input id="reVal" value="${esc(existing?String(existing.value):'High')}"></div>
        <div class="fld"><label>Route Outcome</label><select id="reOut" style="width:100%;padding:8px;border:1px solid var(--border-strong);border-radius:4px">
          <option value="L2" ${(!existing||existing.out==='L2')?'selected':''}>L2 Manager</option>
          <option value="L1" ${(existing&&existing.out==='L1')?'selected':''}>L1 Analyst</option>
        </select></div>
      </div>
      <div class="fld"><label>Rule Condition Description</label><input id="reCond" value="${esc(existing?existing.cond:'Reputational Risk = High (Social Media Threat)')}"></div>
      <div class="fld"><label>Guardrail / Lock Note</label><input id="reLock" value="${esc(existing?existing.lock:'Escalates social media threats to L2')}"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button type="button" class="btn" onclick="document.getElementById('modalRoot').innerHTML=''">Cancel</button>
        <button type="button" class="btn pri" onclick="saveRuleInDraft('${rs.id}','${ruleId||''}','${nextRuleNum}')">${rs.status==='draft'?'Save to Draft':'Create New Ruleset & Save →'}</button>
      </div>
    </div>
  </div>`;
}

function saveRuleInDraft(rulesetId, ruleId, nextRuleNum){
  const name = (document.getElementById('reName')?.value||'').trim() || 'Custom Rule';
  const field = document.getElementById('reField')?.value || 'reputational_risk';
  const rawVal = (document.getElementById('reVal')?.value||'').trim();
  const out = document.getElementById('reOut')?.value || 'L2';
  const cond = (document.getElementById('reCond')?.value||'').trim() || `${field} = ${rawVal}`;
  const lock = (document.getElementById('reLock')?.value||'').trim() || 'Human-governed rule';
  const op = field==='amount' ? 'gte' : field==='default' ? 'always' : 'eq';
  const val = field==='amount' ? (Number(rawVal)||200) : rawVal;

  let rs = getRulesetById(rulesetId);
  if(!rs) return;
  if(rs.status !== 'draft'){
    rs = forkRulesetDraft(rs.id, ruleId ? `Modified rule ${ruleId}` : `Added rule ${nextRuleNum} (${name})`);
  }
  if(ruleId){
    const idx = rs.rules.findIndex(r=>r.id===ruleId);
    if(idx>=0){
      rs.rules[idx] = Object.assign({}, rs.rules[idx], {name, field, op, value:val, out, cond, lock});
      if(ruleId==='R4' && field==='amount') rs.l2Threshold = Number(val)||rs.l2Threshold;
    }
  } else {
    const defIdx = rs.rules.findIndex(r=>r.field==='default');
    const newRule = {id:nextRuleNum, name, field, op, value:val, out, cond, lock};
    if(defIdx>=0) rs.rules.splice(defIdx, 0, newRule);
    else rs.rules.push(newRule);
  }
  document.getElementById('modalRoot').innerHTML = '';
  toast(`Saved ${ruleId||nextRuleNum} into Draft ${rs.id}.`);
  render();
}

function submitRulesetForApproval(id){
  if(STATE.role !== 'RULES'){ toast('Only David Chen (Rules Admin) can submit a Draft Ruleset.'); return; }
  const rs = getRulesetById(id);
  if(!rs || rs.status!=='draft') return;
  rs.status = 'pending_approval';
  toast(`${rs.id} submitted for Checker/Approver sign-off (Priya Nair · L2).`);
  render();
}

function approveRuleset(id){
  if(STATE.role !== 'L2'){ toast('Maker-Checker: Switch to Priya Nair (L2 Manager) to approve & activate.'); return; }
  const rs = getRulesetById(id);
  if(!rs || rs.status!=='pending_approval') return;
  STATE.rulesets.forEach(x=>{
    if(x.status==='approved_active') x.status = 'superseded';
  });
  rs.status = 'approved_active';
  rs.checker = ROLE_SHORT[STATE.role];
  rs.goLiveAt = '2026-12-18 15:10 UTC';
  STATE.l2Threshold = rs.l2Threshold;
  STATE.platinumCap = rs.platinumCap;
  STATE.timeoutDays = rs.timeoutDays;
  toast(`${rs.id} Approved & Activated! Previous ruleset marked Superseded (never deleted).`);
  render();
}
