import React from 'react';
import { LayoutDashboard, List, Play, Send, Shield } from 'lucide-react';
import { ROLE_NAMES } from '../../data/config.js';
import { useNora } from '../../state/NoraContext.jsx';
import noraSymbolDark from '../../assets/brand/symbol-dark.svg';

export function Sidebar() {
  const { state, go, logout } = useNora();
  const openCnt = state.cases.filter(c => c.status === 'open' || c.status === 'awaiting_customer' || c.status === 'tech_exception').length;
  const handbackCnt = state.cases.filter(c => c.status === 'crm_handback').length;

  const items = [
    { id: 'dashboard', label: 'Live Dashboard', Icon: LayoutDashboard },
    { id: 'simulator', label: 'CRM Intake', Icon: Play },
    { id: 'queue', label: 'Disputes Queue', Icon: List, cnt: openCnt },
    { id: 'handback', label: 'CRM Handback', Icon: Send, cnt: handbackCnt },
    { id: 'rules', label: 'Rules & Policy', Icon: Shield }
  ];

  return (
    <aside className="sidebar" id="sidebar">
      <div className="brand">
        <img src={noraSymbolDark} alt="NORA" />
        <div className="brand-txt">
          <b>Northbridge Bank</b>
          <span>Disputes AI Console</span>
        </div>
      </div>
      <div className="nav-sec">Operations</div>
      <nav className="nav" id="navMenu" aria-label="Operations">
        {items.map(it => {
          const isAct = state.view === it.id || (it.id === 'queue' && (state.view === 'workspace' || state.view === 'agent'));
          return (
            <button key={it.id} type="button" className={isAct ? 'active' : ''} onClick={() => go(it.id)}>
              <it.Icon size={16} strokeWidth={2} aria-hidden="true" />
              <span>{it.label}</span>
              {it.cnt !== undefined && <span className="cnt">{it.cnt}</span>}
            </button>
          );
        })}
      </nav>
      <div className="side-foot">
        <div style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 8, padding: '9px 11px' }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.05em', color: '#CBD5E1' }}>Active Session</div>
          <div id="userBadge" style={{ fontSize: 12.5, fontWeight: 600, color: '#fff', marginTop: 2 }}>
            {ROLE_NAMES[state.role] || state.role}
          </div>
        </div>
        <button type="button" className="btn sm signout-btn" onClick={logout}>Switch User / Sign Out</button>
      </div>
    </aside>
  );
}
