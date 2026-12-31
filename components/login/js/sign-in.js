(() => {
  'use strict';

  const { USERS } = NORA.config;
  function renderLogin(selected) {
    return `
      <main class="login-shell">
        <img class="login-bg-img" src="components/login/assets/sign-in-background.png" alt="" aria-hidden="true" />
        <div class="login-bg-overlay" aria-hidden="true"></div>
        <canvas id="nora-webgl-hero" class="login-webgl-canvas" aria-hidden="true"></canvas>
        <div class="login-frame">
          <section class="login-hero" aria-labelledby="login-heading">
            <div class="login-hero-inner">
              <div class="login-brand-row">
                <div class="login-logo-box"><img class="login-logo" src="assets/nora-mark.png" alt="NORA" /></div>
                <div>
                  <div class="login-brand-name">NORA</div>
                  <div class="login-brand-sub">Northbridge Bank · Dispute Operations</div>
                </div>
              </div>
              <h1 id="login-heading">Dispute governance,<br /><span>built for speed.</span></h1>
              <p class="login-hero-copy">Policy-driven dispute triage, AI-assisted drafting, and human-approved CRM delivery with zero customer PII exposure.</p>
            </div>
            <ul class="login-feature-strip" role="list">
              <li>Rules-based routing</li>
              <li>Zero-PII intake</li>
              <li>Human approval</li>
            </ul>
          </section>

          <section class="login-panel">
            <form class="login-card" onsubmit="event.preventDefault(); NORA.actions.signIn();">
              <h2>Welcome back</h2>
              <p class="login-intro">Sign in with your Northbridge Bank staff credentials.</p>
              <fieldset class="login-role-block" id="login-role-picker">
                <legend class="login-role-label">Choose a demo role</legend>
                <div class="role-pick-grid">
                  ${USERS.map(user => `
                    <label class="role-pick">
                      <input type="radio" name="login-role" value="${user.id}"
                        ${user.id === selected.id ? 'checked' : ''}
                        onchange="NORA.actions.selectLoginRole(this.value)" />
                      <span class="role-pick-option">
                        <strong>${user.shortRole}</strong>
                        <svg class="role-pick-check" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="m4.5 8 2.3 2.3 4.7-4.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                        <span class="role-pick-name">${user.name}</span>
                      </span>
                    </label>`).join('')}
                </div>
              </fieldset>
              <div class="field">
                <label for="login-email">Corporate email</label>
                <input id="login-email" type="email" value="${selected.email}" required autocomplete="username" />
              </div>
              <div class="field">
                <label for="login-pass">Password</label>
                <input id="login-pass" type="password" value="••••••••••••" required autocomplete="current-password" />
              </div>
              <button type="submit" id="login-submit-btn" class="btn btn-primary login-submit">
                <span class="btn-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                <svg class="btn-svg-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span class="btn-label">Sign in to Workspace →</span>
              </button>
            </form>
          </section>
        </div>
      </main>`;
  }

  NORA.pages.renderLogin = renderLogin;
})();
