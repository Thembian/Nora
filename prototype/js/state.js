const STATE = {
  loggedIn:false,
  tourActive:false,
  tourStep:0,
  demoMenuOpen:false,
  view:'dashboard',
  role:'L1',
  granularity:'Day',
  dashMode:'command',
  dashRadarTab:'urgent',
  qFilter:'all',
  qBucket:'red',
  qConsoleTab:'todo',
  qChan:'all',
  qLang:'all',
  search:'',
  activeCaseId:'DSP-2026-8402',
  l2Threshold:200,
  platinumCap:300,
  timeoutDays:15,
  rulesets:JSON.parse(JSON.stringify(INITIAL_RULESETS)),
  selectedRulesetId:'RS-2026-001',
  ruleViewMode:'truth_table',
  clockOffsetMins:0,
  cases:JSON.parse(JSON.stringify(INITIAL_CASES)),
  handoffRating:0,
  simInput:{
    rawId:'CRM-9101',
    cardType:'Corporate',
    channel:'Email',
    lang:'EN',
    amount:38200,
    crmCriticality:'High',
    verified:true,
    isDispute:true,
    msg:'Our corporate operating account was debited twice for $38,200.00 for the same vendor settlement. Please reverse the duplicate entry.'
  }
};

const STORAGE_KEY = 'nora_prototype_crm_state_v1';
const DEFAULT_DASH_KEY = 'northbridge_default_dashboard';

function getDefaultDashboard(){
  try{
    const v = localStorage.getItem(DEFAULT_DASH_KEY);
    return ['command','triage_ops','ai_quality','financial_risk','customer_cx'].includes(v) ? v : 'command';
  } catch(e){ return 'command'; }
}

function setDefaultDashboard(mode){
  try{ localStorage.setItem(DEFAULT_DASH_KEY, mode); } catch(e){}
  const names = {
    command:'Executive Command Center',
    triage_ops:'Triage & SLA Operations Floor',
    ai_quality:'Nora AI & Quality Scorecard',
    financial_risk:'Financial Exposure & Legal Risk',
    customer_cx:'Customer Experience & Closure Pulse'
  };
  toast(`Default dashboard set to "${names[mode]||mode}".`);
  render();
}

function saveState(){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      role: STATE.role,
      view: STATE.view,
      granularity: STATE.granularity,
      dashMode: STATE.dashMode,
      activeCaseId: STATE.activeCaseId,
      l2Threshold: STATE.l2Threshold,
      platinumCap: STATE.platinumCap,
      timeoutDays: STATE.timeoutDays,
      rulesets: STATE.rulesets,
      selectedRulesetId: STATE.selectedRulesetId,
      ruleViewMode: STATE.ruleViewMode,
      clockOffsetMins: STATE.clockOffsetMins,
      cases: STATE.cases
    }));
  } catch(e){}
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return;
    const saved = JSON.parse(raw);
    if(saved && Array.isArray(saved.cases)){
      Object.assign(STATE, saved);
      if(!Array.isArray(STATE.rulesets) || !STATE.rulesets.length){
        STATE.rulesets = JSON.parse(JSON.stringify(INITIAL_RULESETS));
        STATE.selectedRulesetId = 'RS-2026-001';
      }
      // Always start on the Sign-In screen so user identity is explicit
      STATE.loggedIn = false;
    }
    STATE.dashMode = getDefaultDashboard();
  } catch(e){}
}
loadState();

function toast(msg){
  const el=document.createElement('div');el.className='toast';el.textContent=msg;
  document.getElementById('toasts').appendChild(el);
  setTimeout(()=>el.remove(),3800);
}

function money(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}

function go(view, caseId){
  STATE.view=view;
  if(caseId) STATE.activeCaseId=caseId;
  render();
}

function openAgentInspect(caseId, nodeIdx){
  if(typeof stopAgentTimer === 'function') stopAgentTimer();
  STATE.agentCaseId = caseId || STATE.activeCaseId;
  STATE.agentStep = 5;
  STATE.agentSelected = Number.isInteger(nodeIdx) ? nodeIdx : 0;
  STATE.agentPaused = true;
  STATE.view = 'agent';
  render();
}

function advanceClock(mins){
  STATE.clockOffsetMins+=mins;
  STATE.cases.forEach(c=>{
    if(c.status==='open' && c.slaMinsLeft>0) c.slaMinsLeft=Math.max(0,c.slaMinsLeft-mins);
  });
  toast(`Demo clock advanced +${mins} minutes.`);
  render();
}

function resetDemo(){
  try{ localStorage.removeItem(STORAGE_KEY); } catch(e){}
  STATE.cases=JSON.parse(JSON.stringify(INITIAL_CASES));
  STATE.activeCaseId='DSP-2026-8402';
  STATE.qBucket='red';
  STATE.qConsoleTab='todo';
  STATE.dashRadarTab='urgent';
  STATE.dashMode=getDefaultDashboard();
  STATE.tourActive=false;
  STATE.tourStep=0;
  STATE.demoMenuOpen=false;
  STATE.l2Threshold=200;STATE.platinumCap=300;STATE.timeoutDays=15;STATE.clockOffsetMins=0;
  STATE.rulesets=JSON.parse(JSON.stringify(INITIAL_RULESETS));
  STATE.selectedRulesetId='RS-2026-001';
  STATE.ruleViewMode='truth_table';
  toast('Demo data reset to initial state.');
  render();
}
