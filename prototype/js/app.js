function loginAs(role){
  STATE.role = role;
  STATE.loggedIn = true;
  STATE.demoMenuOpen = false;
  STATE.dashMode = getDefaultDashboard();
  STATE.view = 'dashboard';
  toast(`Signed in as ${ROLE_NAMES[role]}`);
  render();
  window.scrollTo(0, 0);
  document.getElementById('viewRoot').focus({ preventScroll: true });
}
function logout(){
  stopAgentTimer();
  document.getElementById('modalRoot').replaceChildren();
  STATE.loggedIn = false;
  STATE.tourActive = false;
  STATE.demoMenuOpen = false;
  toast('Signed out of Northbridge Console.');
  render();
}

function toggleDemoMenu(force){
  STATE.demoMenuOpen = typeof force === 'boolean' ? force : !STATE.demoMenuOpen;
  const pop = document.getElementById('demoMenuPopover');
  if(pop) pop.style.display = STATE.demoMenuOpen ? 'block' : 'none';
}

function startTour(){
  STATE.tourActive = true;
  STATE.tourStep = 0;
  STATE.view = GUIDED_TOUR_STEPS[0].view;
  render();
}
function nextTourStep(){
  if(STATE.tourStep < GUIDED_TOUR_STEPS.length - 1){
    STATE.tourStep += 1;
    const step = GUIDED_TOUR_STEPS[STATE.tourStep];
    if(step.view === 'workspace') STATE.activeCaseId = STATE.cases[0]?.id || STATE.activeCaseId;
    go(step.view);
  } else {
    closeTour();
  }
}
function prevTourStep(){
  if(STATE.tourStep > 0){
    STATE.tourStep -= 1;
    go(GUIDED_TOUR_STEPS[STATE.tourStep].view);
  }
}
function closeTour(){
  STATE.tourActive = false;
  render();
}

function renderTour(){
  const root = document.getElementById('tourRoot');
  if(!root) return;
  if(!STATE.tourActive){ root.innerHTML = ''; return; }
  const step = GUIDED_TOUR_STEPS[STATE.tourStep] || GUIDED_TOUR_STEPS[0];
  const isLast = STATE.tourStep >= GUIDED_TOUR_STEPS.length - 1;
  root.innerHTML = `
  <div class="tour-bar">
    <div class="tour-bar-left">
      <span class="tour-chip">Nora's Guided Tour · ${STATE.tourStep + 1}/${GUIDED_TOUR_STEPS.length}</span>
      <div><b>${esc(step.title)}</b> — <span>${esc(step.body)}</span></div>
    </div>
    <div class="tour-bar-actions">
      ${STATE.tourStep > 0 ? `<button type="button" class="btn sm" onclick="prevTourStep()">← Back</button>` : ''}
      <button type="button" class="btn sm pri" onclick="nextTourStep()">${isLast ? 'Finish Tour' : 'Next Step →'}</button>
      <button type="button" class="btn sm" onclick="closeTour()">Skip</button>
    </div>
  </div>`;
}

function render(){
  saveState();
  NORA.login.syncSession(STATE.loggedIn);
  if (!STATE.loggedIn) return;
  renderNav();
  renderTour();
  document.getElementById('roleSelect').value = STATE.role;
  document.getElementById('userBadge').textContent = ROLE_NAMES[STATE.role];
  const hp = document.getElementById('headerUserPill');
  if(hp) hp.textContent = `Signed in as: ${ROLE_NAMES[STATE.role]}`;
  const pop = document.getElementById('demoMenuPopover');
  if(pop) pop.style.display = STATE.demoMenuOpen ? 'block' : 'none';
  const [t,sub] = TITLES[STATE.view];
  document.getElementById('pageTitle').textContent = t;
  document.getElementById('pageSub').textContent = sub;
  const root = document.getElementById('viewRoot');
  if(STATE.view==='dashboard') root.innerHTML = renderDashboard();
  else if(STATE.view==='simulator') root.innerHTML = renderSimulator();
  else if(STATE.view==='agent') root.innerHTML = renderAgentMode();
  else if(STATE.view==='queue') root.innerHTML = renderQueue();
  else if(STATE.view==='workspace') root.innerHTML = renderWorkspace();
  else if(STATE.view==='handback') root.innerHTML = renderHandback();
  else if(STATE.view==='rules') root.innerHTML = renderRules();
}

document.getElementById('roleSelect').addEventListener('change', e=>{
  STATE.role = e.target.value;
  STATE.demoMenuOpen = false;
  toast(`Switched persona to ${ROLE_NAMES[STATE.role]}`);
  render();
});
document.getElementById('globalSearch').addEventListener('input', e=>{
  STATE.search = e.target.value;
  if(STATE.search.trim()) STATE.qBucket = 'all';
  if(STATE.view!=='queue') STATE.view='queue';
  render();
});

document.addEventListener('click', e=>{
  if(STATE.demoMenuOpen && !e.target.closest('.demo-menu-wrap')){
    toggleDemoMenu(false);
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const cancel = Array.from(document.querySelectorAll('#modalRoot .modal-box button'))
    .find(button => ['Cancel', 'Queue Only'].includes(button.textContent.trim()));
  if (cancel) {
    event.preventDefault();
    cancel.click();
  } else if (STATE.demoMenuOpen) {
    toggleDemoMenu(false);
    document.querySelector('.demo-menu-wrap > button').focus();
  }
});

window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  document.getElementById('scroll-bar').style.width = (max > 0 ? window.scrollY / max * 100 : 0) + '%';
}, { passive: true });

mountSidebar();
NORA.login.mount(loginAs);
