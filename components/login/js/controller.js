(() => {
  'use strict';

  const { USERS } = NORA.config;
  const loginView = document.getElementById('loginView');
  const workspaceShell = document.getElementById('appShell');
  const loginStyles = document.getElementById('login-styles');
  const workspaceStyles = document.getElementById('workspace-styles');
  let selectedUser = USERS[0];

  function renderCurrentLogin() {
    loginView.innerHTML = NORA.pages.renderLogin(selectedUser);
    NORA.components.initWebGLHero('nora-webgl-hero');
  }

  function selectLoginRole(id) {
    if (document.getElementById('login-submit-btn').disabled) return;
    const user = USERS.find(candidate => candidate.id === id);
    if (!user) return;
    selectedUser = user;
    document.getElementById('login-email').value = user.email;
  }

  function mount(onSignIn) {
    NORA.actions = {
      selectLoginRole,
      async signIn() {
        const button = document.getElementById('login-submit-btn');
        if (button.disabled) return;
        const { role } = selectedUser;
        const label = button.querySelector('.btn-label');
        const shell = loginView.querySelector('.login-shell');
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          button.disabled = true;
          document.getElementById('login-role-picker').disabled = true;
          button.classList.add('is-loading');
          label.textContent = 'Verifying access';
          await pause(900);
          button.classList.replace('is-loading', 'is-success');
          label.textContent = 'Access granted';
          await pause(420);
          shell.classList.add('is-leaving');
          await pause(260);
        }

        onSignIn(role);
      }
    };
    renderCurrentLogin();
  }

  function syncSession(loggedIn) {
    if (loginView.hidden === loggedIn) return;
    loginView.hidden = loggedIn;
    workspaceShell.hidden = !loggedIn;
    loginStyles.media = loggedIn ? 'not all' : 'all';
    workspaceStyles.media = loggedIn ? 'all' : 'not all';
    if (loggedIn) {
      loginView.replaceChildren();
    } else {
      renderCurrentLogin();
      window.scrollTo(0, 0);
      document.getElementById('login-email').focus({ preventScroll: true });
    }
  }

  NORA.login = { mount, syncSession };
})();
