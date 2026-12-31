function mountSidebar(){
  document.getElementById('sidebar').innerHTML = `
    <div class="brand">
      <img src="assets/nora-mark.png" alt="NORA">
      <div class="brand-txt">
        <b>Northbridge Bank</b>
        <span>Disputes AI Console</span>
      </div>
    </div>
    <div class="nav-sec">Operations</div>
    <nav class="nav" id="navMenu" aria-label="Operations"></nav>
    <div class="side-foot">
      <div style="background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:9px 11px">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#CBD5E1">Active Session</div>
        <div id="userBadge" style="font-size:12.5px;font-weight:600;color:#fff;margin-top:2px">Sam Rivera (L1 Analyst)</div>
      </div>
      <button type="button" class="btn sm signout-btn" onclick="logout()">Switch User / Sign Out</button>
    </div>
  `;
}

function renderNav(){
  const openCnt = STATE.cases.filter(c=>c.status==='open'||c.status==='awaiting_customer'||c.status==='tech_exception').length;
  const handbackCnt = STATE.cases.filter(c=>c.status==='crm_handback').length;
  const items = [
    {id:'dashboard',label:'Live Dashboard',icon:ICONS.dash},
    {id:'simulator',label:'CRM Intake',icon:ICONS.sim},
    {id:'queue',label:'Disputes Queue',icon:ICONS.queue,cnt:openCnt},
    {id:'handback',label:'CRM Handback',icon:ICONS.crm,cnt:handbackCnt},
    {id:'rules',label:'Rules & Policy',icon:ICONS.rules}
  ];
  document.getElementById('navMenu').innerHTML = items.map(it=>{
    const isAct = STATE.view===it.id || (it.id==='queue' && (STATE.view==='workspace'||STATE.view==='agent'));
    return `
    <button type="button" class="${isAct?'active':''}" onclick="go('${it.id}')">
      ${it.icon}<span>${it.label}</span>${it.cnt!==undefined?`<span class="cnt">${it.cnt}</span>`:''}
    </button>
  `;}).join('');
}
