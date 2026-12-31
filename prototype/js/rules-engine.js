function classifyBucket(c){
  if(c.crmCriticality==='High' || c.legalRisk==='High' || c.recordConflict || (c.status==='open' && c.slaMinsLeft<=30)) return 'red';
  if(c.crmCriticality==='Medium' || !c.evidenceComplete || !!c.ambiguity || !c.crmVerified || !c.sysVerified || c.version>1) return 'amber';
  return 'green';
}

function getActiveRuleset(){
  const list = Array.isArray(STATE.rulesets) ? STATE.rulesets : [];
  return list.find(rs=>rs.status==='approved_active') || list[0] || null;
}

function getRulesetById(id){
  const list = Array.isArray(STATE.rulesets) ? STATE.rulesets : [];
  return list.find(rs=>rs.id===id) || getActiveRuleset();
}

function evalSingleRule(r, c, rs){
  const thr = rs ? rs.l2Threshold : STATE.l2Threshold;
  const pcap = rs ? rs.platinumCap : (STATE.platinumCap || 300);
  const f = r.field;
  if(f==='identity_verified') return { hit: (!c.crmVerified||!c.sysVerified) === (String(r.value)==='false'), val: (!c.crmVerified||!c.sysVerified)?'Failed':'Verified' };
  if(f==='legal_risk') return { hit: c.legalRisk===String(r.value), val: c.legalRisk };
  if(f==='amount'){
    const lim = Number(r.id==='R4' ? thr : r.value) || thr;
    return { hit: r.op==='lt' ? c.amount < lim : c.amount >= lim, val: money(c.amount) };
  }
  if(f==='platinum_cap'){
    const cap = Number(r.id==='R5' ? pcap : r.value) || pcap;
    return { hit: c.cardType==='Platinum Credit' && c.amount >= cap, val: c.cardType||'Standard' };
  }
  if(f==='evidence_complete') return { hit: (!c.evidenceComplete) === (String(r.value)==='false'), val: c.evidenceComplete?'Complete':'Missing' };
  if(f==='crm_criticality') return { hit: c.crmCriticality===String(r.value), val: c.crmCriticality };
  if(f==='reputational_risk'){
    const rep = getReputationalRisk(c).level;
    return { hit: rep===String(r.value), val: rep };
  }
  if(f==='sentiment'){
    const sn = getSentiment(c).key;
    return { hit: sn===String(r.value), val: sn };
  }
  if(f==='segment') return { hit: c.segment===String(r.value), val: c.segment };
  return { hit: true, val: 'Default' };
}

function evalRule(c, thresholdOverride, customRs){
  const active = customRs || getActiveRuleset();
  if(!active || !Array.isArray(active.rules)){
    return {id:'R8', queue:'L1', label:'Standard Maker-Checker Review'};
  }
  const rs = Object.assign({}, active, thresholdOverride !== undefined ? {l2Threshold: thresholdOverride} : {});
  for(const r of rs.rules){
    if(evalSingleRule(r, c, rs).hit){
      const lbl = r.id==='R4' ? `Amount >= $${rs.l2Threshold} Threshold`
        : r.id==='R5' ? `Platinum Credit Cap (>= $${rs.platinumCap})`
        : r.id==='R6' ? `Missing Evidence (${rs.timeoutDays}d Timeout)`
        : r.name;
      return {id:r.id, queue:r.out, label:lbl};
    }
  }
  return {id:'R8', queue:'L1', label:'Standard Maker-Checker Review'};
}

function effectiveQueue(c){
  if(c.status==='tech_exception') return 'Tech';
  if(c.manualQueue) return c.manualQueue;
  if(c.version > 1) return 'L2';
  if(classifyBucket(c)==='red' && !c.l1Reviewed) return 'L1';
  return evalRule(c, STATE.l2Threshold).queue;
}

function roleCanAct(c){
  const q = effectiveQueue(c);
  if(c.status !== 'open' && !(STATE.role==='TECH' && c.status==='tech_exception')) return {ok:false, reason:`Case status is "${c.status.replace('_',' ')}" — actions locked.`};
  if(STATE.role==='RULES' || STATE.role==='BUYER') return {ok:false, reason:`Read-only view for ${ROLE_SHORT[STATE.role]}. Switch to Operator (L1) or Manager (L2) to act.`};
  if(STATE.role==='TECH' && c.status!=='tech_exception') return {ok:false, reason:`Tech Ops only acts on cases flagged for AI mistake review.`};
  if(q==='Senior') return {ok:false, reason:'Escalated to Senior Manager — awaiting executive resolution.'};
  if(STATE.role==='L1' && q!=='L1') return {ok:false, reason:`Routed to ${q}. ${ROLE_SHORT.L1} (L1) cannot approve ${q} cases — switch persona to ${ROLE_SHORT.L2} (L2).`};
  if(c.claimedBy && c.claimedBy !== ROLE_SHORT[STATE.role]) return {ok:false, reason:`Currently claimed by ${c.claimedBy}.`};
  return {ok:true, reason:''};
}

function buildRuleTrace(c, thresholdOverride, customRs){
  const active = customRs || getActiveRuleset();
  const rs = Object.assign({}, active, thresholdOverride !== undefined ? {l2Threshold: thresholdOverride} : {});
  let matched = false;
  return (rs.rules || []).map(r=>{
    const res = evalSingleRule(r, c, rs);
    const cond = r.id==='R4' ? `Amount >= ${money(rs.l2Threshold)} Threshold`
      : r.id==='R5' ? `Platinum Credit Cap >= ${money(rs.platinumCap)}`
      : r.id==='R6' ? `Evidence Incomplete (${rs.timeoutDays}d Timeout)`
      : r.cond;
    const row = {id:r.id, cond, val:res.val, hit:res.hit, out:r.out};
    if(matched) return Object.assign({}, row, {st:'skip'});
    if(row.hit){ matched = true; return Object.assign({}, row, {st:'match'}); }
    return Object.assign({}, row, {st:'pass'});
  });
}

function getSentiment(c){
  if(c.sentiment){
    return SENTIMENT_SCALE.find(s=>s.key===c.sentiment) || SENTIMENT_SCALE[0];
  }
  const txt = (c.msg||'').toLowerCase();
  if(/ombudsman|attorney|close my account|social media|twitter|linkedin|\bx\b|publicly|legal action|angry|unacceptable|ridiculous|worst|urgent|critical|!!/.test(txt)) return SENTIMENT_SCALE[2];
  if(/twice|error|failed|still|missing|wrong|no reconozco|discrepancy/.test(txt)) return SENTIMENT_SCALE[1];
  return SENTIMENT_SCALE[0];
}

function getReputationalRisk(c){
  if(c.reputationalRisk) return { level: c.reputationalRisk, note: c.reputationalNote || (c.reputationalRisk==='High' ? 'Social media / public escalation threat detected.' : 'No public/social media threat detected.') };
  const txt = (c.msg||'').toLowerCase();
  if(/social media|twitter|linkedin|instagram|facebook|reddit|press|media|viral|\bx\b/.test(txt)){
    return { level: 'High', note: 'Customer threatens to take dispute to social media.' };
  }
  return { level: 'Low', note: 'No social media or publicity threat detected.' };
}

function getAiLegalReview(c){
  if(c.aiLegalReview) return c.aiLegalReview;
  if(c.legalRisk==='High') return 'High — Legal Threat';
  if(c.version > 1) return 'Watch — Repeat Dispute';
  return 'Clear';
}

function renderSentimentBadge(c){
  const s = getSentiment(c);
  const bars = [1,2,3].map(i=>`<i class="${i<=s.heat?'on':''}"></i>`).join('');
  return `<span class="heat-pill ${s.cls}" title="${esc(s.hint)}"><span class="heat-bars" aria-hidden="true">${bars}</span>${esc(s.label)}</span>`;
}

function renderSentimentHeatmap(c){
  const s = getSentiment(c);
  const bandKey = s.heat === 3 ? 'red' : s.heat === 2 ? 'amber' : 'green';
  const bandLbl = bandKey === 'red' ? 'Angry' : bandKey === 'amber' ? 'Frustrated' : 'Calm';
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const incoming = [
    {g:52,a:30,r:18},{g:50,a:31,r:19},{g:48,a:32,r:20},{g:46,a:33,r:21},
    {g:44,a:33,r:23},{g:36,a:36,r:28},{g:40,a:34,r:26},{g:43,a:33,r:24},
    {g:45,a:32,r:23},{g:42,a:34,r:24},{g:40,a:33,r:27},{g:38,a:34,r:28}
  ];
  const postRes = [
    {g:78,a:16,r:6},{g:79,a:15,r:6},{g:80,a:14,r:6},{g:79,a:15,r:6},
    {g:77,a:16,r:7},{g:74,a:18,r:8},{g:76,a:17,r:7},{g:79,a:15,r:6},
    {g:81,a:14,r:5},{g:80,a:15,r:5},{g:79,a:15,r:6},{g:82,a:13,r:5}
  ];

  const renderPanel = (title, statChip, series, markThis) => `
    <div class="hm-panel">
      <div class="hm-p-head">
        <b>${title}</b>
        <span class="hm-p-stat">${statChip}</span>
      </div>
      <div class="hm-bands">
        <div class="hm-y-labels">
          <span class="hm-yl r">Angry</span>
          <span class="hm-yl a">Frustrated</span>
          <span class="hm-yl g">Calm</span>
        </div>
        <div class="hm-months">
          ${months.map((m, mi)=>{
            const d = series[mi];
            const isDec = mi === 11;
            const dots = (n, cls, isHit) => {
              const cnt = Math.max(1, Math.round(n / 10));
              return `<div class="hm-band ${cls} ${isHit?'hit':''}" title="${m}: ${n}%">${Array.from({length:cnt}).map(()=>'<i></i>').join('')}${isHit?'<b class="hm-here">THIS</b>':''}</div>`;
            };
            return `<div class="hm-col">
              <div class="hm-stack">
                ${dots(d.r, 'r', markThis && isDec && bandKey==='red')}
                ${dots(d.a, 'a', markThis && isDec && bandKey==='amber')}
                ${dots(d.g, 'g', markThis && isDec && bandKey==='green')}
              </div>
              <div class="hm-m-lbl ${isDec&&markThis?'cur':''}">${m}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  return `
  <div class="hm-box">
    <div class="hm-head">
      <div>
        <b>Normalized Sentiment Heatmaps (% Share by Month · Jan–Dec)</b>
        <span>${esc(c.id)} lands in <b>Dec · ${bandLbl}</b> on Incoming, vs. Post-Resolution shift (82% Calm)</span>
      </div>
      ${renderSentimentBadge(c)}
    </div>
    <div class="hm-dual">
      ${renderPanel('1. Incoming Dispute Sentiment', 'Dec: 28% Angry · 34% Frustrated · 38% Calm', incoming, true)}
      ${renderPanel('2. Post-Resolution Sentiment', 'Dec: 5% Angry · 13% Frustrated · 82% Calm (+44% Calm)', postRes, false)}
    </div>
  </div>`;
}
