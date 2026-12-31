import React, { useEffect, useState } from 'react';
import brandTokensCss from './styles/brand-tokens.css?inline';
import loginCss from './styles/login/main.css?inline';
import workspaceCss from './styles/workspace/main.css?inline';
import { AppShell } from './components/layout/AppShell.jsx';
import { LoginView } from './components/login/LoginView.jsx';
import { NoraProvider, useNora } from './state/NoraContext.jsx';

function ScrollBar() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setPct(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return <div className="scroll-bar" id="scroll-bar" style={{ width: `${pct}%` }} />;
}

function NoraRoot() {
  const { state } = useNora();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.loggedIn, state.view]);

  return (
    <>
      <style>{`${brandTokensCss}\n${state.loggedIn ? workspaceCss : loginCss}`}</style>
      <ScrollBar />
      {state.loggedIn ? <AppShell /> : <LoginView />}
    </>
  );
}

export default function App() {
  return (
    <NoraProvider>
      <NoraRoot />
    </NoraProvider>
  );
}
