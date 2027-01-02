import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Inbox,
  Layers,
  LayoutDashboard,
  List,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Send,
  Settings,
  Shield,
  Sparkles,
  Star,
  Table,
  Users
} from 'lucide-react';
import { ROLE_NAMES, ROLE_SHORT } from '../../data/config.js';
import { SIM_PRESETS } from '../../data/seedData.js';
import { classifyBucket, effectiveQueue, getActiveRuleset } from '../../engine/rulesEngine.js';
import { useNora } from '../../state/NoraContext.jsx';
import noraSymbolDark from '../../assets/brand/symbol-dark.svg';
import samAvatar from '../../assets/avatars/sam.jpg';
import priyaAvatar from '../../assets/avatars/priya.jpg';
import davidAvatar from '../../assets/avatars/david.jpg';
import claireAvatar from '../../assets/avatars/claire.jpg';

const ROLE_AVATARS = {
  L1: samAvatar,
  L2: priyaAvatar,
  RULES: davidAvatar,
  BUYER: claireAvatar
};

const INTAKE_GROUPS = [
  {
    label: 'High risk',
    items: [
      ['dup', '$38.2k Duplicate'],
      ['legal', 'Legal Threat'],
      ['social', 'Social Media Threat'],
      ['refund', '$1,850 Regulator']
    ]
  },
  {
    label: 'Card & ES',
    items: [
      ['card', 'ES Card Fraud'],
      ['standing', 'ES Standing Order'],
      ['chargeback', '$640 Chargeback'],
      ['wirefee', '$310 Wire Fee']
    ]
  },
  {
    label: 'Exceptions',
    items: [
      ['atm', 'ATM Conflict'],
      ['split', 'Multi-Split'],
      ['ocr', 'Statement Photo OCR'],
      ['ambig', 'Ambiguous Policy'],
      ['badid', 'Bad Sender'],
      ['nondisp', 'Non-Dispute']
    ]
  }
];

let pipelineScrollTimer = null;
let pipelineScrollRaf = null;

export function Sidebar() {
  const { state, patchState, go, logout, selectRuleset } = useNora();
  const [collapsed, setCollapsed] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const visibleCases = state.role === 'L2'
    ? state.cases.filter(c => effectiveQueue(c, state) === 'L2')
    : state.role === 'L1'
      ? state.cases.filter(c => !(c.directL2 || (c.manualQueue === 'L2' && !c.l1Reviewed)))
      : state.cases;
  const openCases = visibleCases.filter(c => c.status === 'open' || c.status === 'awaiting_customer' || c.status === 'tech_exception');
  const openCnt = openCases.length;
  const urgentCases = openCases.filter(c => classifyBucket(c) === 'red');
  const hasUrgent = urgentCases.length > 0;
  const handbackQueuedCnt = state.cases.filter(c => c.status === 'crm_handback').length;
  const deliveredCnt = state.cases.filter(c => c.status === 'delivered').length;
  const v2Cnt = state.cases.filter(c => c.version > 1).length;
  const awaitingCnt = openCases.filter(c => c.status === 'awaiting_customer').length;
  const activeRs = getActiveRuleset(state);

  const fullName = ROLE_SHORT[state.role] || state.role;
  const initials = fullName
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const roleLabel = (ROLE_NAMES[state.role] || '').match(/\(([^)]+)\)/)?.[1] || state.role;
  const avatarSrc = ROLE_AVATARS[state.role];

  const isAdmin = state.role === 'RULES';
  const isExec = state.role === 'BUYER';
  const isQueueSection = state.view === 'queue' || state.view === 'workspace' || state.view === 'agent';
  const railItems = isExec
    ? [{ id: 'executive', label: 'Executive overview', Icon: LayoutDashboard }]
    : isAdmin
      ? [
          { id: 'rules', label: 'Rules & policies', Icon: Shield },
          { id: 'intake', label: 'Intake & data', Icon: Inbox }
        ]
      : [
          { id: 'dashboard', label: 'Overview', Icon: LayoutDashboard },
          { id: 'queue', label: 'Disputes', Icon: List, urgent: hasUrgent },
          { id: 'handback', label: 'Handback', Icon: Send },
          { id: 'rules', label: 'Policy rules', Icon: Shield }
        ];

  const activeSection = isExec
    ? 'executive'
    : isAdmin
      ? (state.view === 'intake' ? 'intake' : 'rules')
      : (isQueueSection ? 'queue' : (state.view || 'dashboard'));
  const sectionMeta = {
    executive: { title: 'Executive', sub: 'Read-only live KPIs' },
    dashboard: { title: 'Overview', sub: 'Live pipeline & shortcuts' },
    queue: { title: 'Disputes', sub: 'Queue views & active case' },
    intake: { title: 'Intake & data', sub: 'Sample loader & reset' },
    handback: { title: 'Handback', sub: 'CRM sync & effectiveness' },
    rules: { title: 'Rules & policies', sub: isAdmin ? 'Governance summary' : 'Active ruleset' }
  };
  const curMeta = sectionMeta[activeSection] || sectionMeta.dashboard;

  const loadPreset = key => {
    if (!SIM_PRESETS[key]) return;
    patchState({
      simPreset: key,
      simBatch: null,
      simFileType: 'CRM Preset',
      simInput: JSON.parse(JSON.stringify(SIM_PRESETS[key]))
    });
  };

  const loadBatch = () => {
    const keys = ['dup', 'card', 'legal', 'ocr', 'nondisp'];
    const batch = keys
      .filter(k => SIM_PRESETS[k])
      .map(k => ({ ...JSON.parse(JSON.stringify(SIM_PRESETS[k])), fileType: k === 'ocr' ? 'CSV + Photo' : 'CSV Row' }));
    if (!batch.length) return;
    patchState({
      simPreset: null,
      simBatch: batch,
      simInput: JSON.parse(JSON.stringify(batch[0])),
      simFileType: `CSV Batch (${batch.length} cases)`,
      simFormatTab: 'visual'
    });
  };

  const renderSubBtn = (label, active, onClick, opts = {}) => {
    const Icon = opts.Icon;
    return (
      <button
        key={label}
        type="button"
        className={`rail-sub-btn${active ? ' active' : ''}`}
        onClick={onClick}
      >
        <span className="rail-sub-lbl">
          {opts.dot && <i className={`rail-sub-dot ${opts.dot}`} aria-hidden="true" />}
          {!opts.dot && Icon && <Icon size={14} strokeWidth={1.9} className="rail-sub-ico" aria-hidden="true" />}
          <span>{label}</span>
        </span>
        {opts.cnt !== undefined && <b className="rail-sub-cnt mono">{opts.cnt}</b>}
      </button>
    );
  };

  const selectPipelineTab = tab => {
    patchState({ dashRadarTab: tab, sidebarPipelineTab: tab });
    if (pipelineScrollTimer) clearTimeout(pipelineScrollTimer);
    if (pipelineScrollRaf) cancelAnimationFrame(pipelineScrollRaf);

    pipelineScrollTimer = setTimeout(() => {
      const el = document.getElementById('queue');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const visible = rect.top >= 64 && rect.top <= window.innerHeight - 260;

      const flashSection = () => {
        el.classList.remove('is-scroll-target');
        void el.offsetWidth;
        el.classList.add('is-scroll-target');
        setTimeout(() => el.classList.remove('is-scroll-target'), 1000);
      };

      if (visible) {
        flashSection();
        return;
      }

      const startY = window.scrollY;
      const targetY = Math.max(0, startY + rect.top - 76);
      const distance = targetY - startY;
      if (Math.abs(distance) < 4) {
        flashSection();
        return;
      }

      const duration = 720;
      let startTime = null;
      const step = now => {
        if (startTime === null) startTime = now;
        const t = Math.min(1, (now - startTime) / duration);
        // Smooth easeInOutCubic for gentle start and soft landing
        const eased = t < 0.5
          ? 4 * t * t * t
          : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, startY + distance * eased);
        if (t < 1) {
          pipelineScrollRaf = requestAnimationFrame(step);
        } else {
          pipelineScrollRaf = null;
          flashSection();
        }
      };
      pipelineScrollRaf = requestAnimationFrame(step);
    }, 110);
  };

  const renderPanelContent = () => {
    if (activeSection === 'executive') {
      return (
        <div className="rail-sec">
          <div className="rail-sec-label">Live snapshot</div>
          <div className="rail-stat-row">
            <span>Total cases</span>
            <b className="mono">{state.cases.length}</b>
          </div>
          <div className="rail-stat-row">
            <span>Open</span>
            <b className="mono">{openCnt}</b>
          </div>
          <div className="rail-stat-row">
            <span>Urgent</span>
            <b className="mono">{urgentCases.length}</b>
          </div>
          <div className="rail-stat-row">
            <span>Delivered</span>
            <b className="mono">{deliveredCnt}</b>
          </div>
        </div>
      );
    }

    if (activeSection === 'dashboard') {
      const radarTab = state.sidebarPipelineTab || null;
      return (
        <div className="rail-sec">
          <div className="rail-sec-label">Pipeline</div>
          {renderSubBtn('Urgent cases', radarTab === 'urgent', () => selectPipelineTab('urgent'), { dot: 'bad', cnt: urgentCases.length })}
          {renderSubBtn('Awaiting evidence', radarTab === 'awaiting', () => selectPipelineTab('awaiting'), { Icon: Clock, cnt: awaitingCnt })}
          {renderSubBtn('Reopened (v2)', radarTab === 'v2', () => selectPipelineTab('v2'), { Icon: RotateCcw, cnt: v2Cnt })}
          {renderSubBtn('CRM outbox', false, () => go('handback'), {
            Icon: Send,
            cnt: handbackQueuedCnt
          })}
        </div>
      );
    }

    if (activeSection === 'queue') {
      const isCaseView = state.view === 'workspace' || state.view === 'agent';
      const isQueueView = state.view === 'queue';
      const isDoneTab = state.qConsoleTab === 'done';
      const activeId = state.view === 'agent' ? (state.agentCaseId || state.activeCaseId) : state.activeCaseId;
      const bucketCnt = b => openCases.filter(c => classifyBucket(c) === b).length;

      return (
        <>
          {isCaseView && activeId && (
            <div className="rail-sec">
              <div className="rail-sec-label">Active case</div>
              <div className="rail-active-case mono">{activeId}</div>
              {renderSubBtn('Case review', state.view === 'workspace', () => go('workspace', activeId), { Icon: FileText })}
              {renderSubBtn('AI trace', state.view === 'agent', () => go('agent', activeId), { Icon: Sparkles })}
            </div>
          )}

          <div className="rail-sec">
            <div className="rail-sec-label">Queue</div>
            {renderSubBtn('Open cases', isQueueView && !isDoneTab && state.qBucket === 'all', () => {
              patchState({ qConsoleTab: 'todo', qBucket: 'all' });
              go('queue');
            }, { Icon: Layers, cnt: openCnt })}
            {renderSubBtn('Completed', isQueueView && isDoneTab, () => {
              patchState({ qConsoleTab: 'done' });
              go('queue');
            }, { Icon: CheckCircle2, cnt: visibleCases.length - openCnt })}
          </div>

          <div className="rail-sec">
            <div className="rail-sec-label">Priority</div>
            {renderSubBtn('Urgent · Red', isQueueView && !isDoneTab && state.qBucket === 'red', () => {
              patchState({ qConsoleTab: 'todo', qBucket: 'red' });
              go('queue');
            }, { dot: 'bad', cnt: bucketCnt('red') })}
            {renderSubBtn('Review · Amber', isQueueView && !isDoneTab && state.qBucket === 'amber', () => {
              patchState({ qConsoleTab: 'todo', qBucket: 'amber' });
              go('queue');
            }, { dot: 'warn', cnt: bucketCnt('amber') })}
            {renderSubBtn('Easy · Green', isQueueView && !isDoneTab && state.qBucket === 'green', () => {
              patchState({ qConsoleTab: 'todo', qBucket: 'green' });
              go('queue');
            }, { dot: 'ok', cnt: bucketCnt('green') })}
          </div>
        </>
      );
    }

    if (activeSection === 'intake') {
      const intakeTab = state.intakeTab || 'data';
      return (
        <>
          <div className="rail-sec">
            <div className="rail-sec-label">Menu</div>
            {renderSubBtn('Data intake', intakeTab === 'data', () => patchState({ intakeTab: 'data' }), { Icon: Inbox })}
            {renderSubBtn('Configuration', intakeTab === 'config', () => patchState({ intakeTab: 'config' }), { Icon: Settings })}
          </div>
          <div className="rail-sec">
            <div className="rail-sec-label">Admin storage</div>
            <div className="rail-stat-row">
              <span>Cases in browser</span>
              <b className="mono">{state.cases.length}</b>
            </div>
            <div className="rail-stat-row">
              <span>Active ruleset</span>
              <b className="mono">{activeRs ? activeRs.id : '—'}</b>
            </div>
          </div>
        </>
      );
    }

    if (activeSection === 'handback') {
      const rated = state.cases.filter(c => c.rating !== null);
      const avgCsat = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : '4.6';
      const flaggedCnt = state.cases.filter(c => (c.feedback || []).some(f => f.verdict === 'down')).length;
      const noraAcc = (((state.cases.length - flaggedCnt) / Math.max(1, state.cases.length)) * 100).toFixed(1) + '%';

      return (
        <>
          <div className="rail-sec">
            <div className="rail-sec-label">CRM sync</div>
            {renderSubBtn('Outbox queued', true, () => go('handback'), { Icon: Send, cnt: handbackQueuedCnt })}
            {renderSubBtn('Delivered', false, () => go('handback'), { Icon: CheckCircle2, cnt: deliveredCnt })}
          </div>

          <div className="rail-sec">
            <div className="rail-sec-label">Effectiveness</div>
            <div className="rail-stat-row">
              <span>First-pass accuracy</span>
              <b className="mono ok">{noraAcc}</b>
            </div>
            <div className="rail-stat-row">
              <span>Avg CSAT</span>
              <b className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {avgCsat}
                <Star size={12} fill="#FFAB4C" color="#FFAB4C" strokeWidth={1.8} aria-hidden="true" />
              </b>
            </div>
            <div className="rail-stat-row">
              <span>Reopened (v2)</span>
              <b className="mono">{v2Cnt}</b>
            </div>
          </div>
        </>
      );
    }

    // Policy rules — single source of truth lives on the Rules & policies page
    const rulesets = Array.isArray(state.rulesets) ? state.rulesets : [];
    const categoryCount = Array.isArray(state.categoryRulesets) ? state.categoryRulesets.length : 0;
    const draftCount = rulesets.filter(r => r.status === 'draft').length;
    const pendingCount = rulesets.filter(r => r.status === 'pending_approval').length;
    const rated = state.cases.filter(c => c.rating);
    const avgCsat = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : '—';

    return (
      <>
        <div className="rail-sec">
          <div className="rail-sec-label">Policy health</div>
          <div className="rail-stat-row">
            <span>Active version</span>
            <b className="mono">{activeRs?.id || '—'}</b>
          </div>
          <div className="rail-stat-row">
            <span>Routing rules</span>
            <b className="mono">{activeRs?.rules?.length || 0}</b>
          </div>
          <div className="rail-stat-row">
            <span>Category profiles</span>
            <b className="mono">{categoryCount}</b>
          </div>
          <div className="rail-stat-row">
            <span>Drafts / Pending</span>
            <b className="mono">{draftCount + pendingCount}</b>
          </div>
        </div>

        <div className="rail-sec">
          <div className="rail-sec-label">CRM effectiveness</div>
          <div className="rail-stat-row">
            <span>Avg CSAT</span>
            <b className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {avgCsat === '—' ? (
                '—'
              ) : (
                <>
                  {avgCsat}
                  <Star size={12} fill="#FFAB4C" color="#FFAB4C" strokeWidth={1.8} aria-hidden="true" />
                </>
              )}
            </b>
          </div>
          <div className="rail-stat-row">
            <span>Rated cases</span>
            <b className="mono">{rated.length}</b>
          </div>
        </div>

        {isAdmin && (
          <div className="rail-sec">
            <div className="rail-sec-label">Admin tools</div>
            {renderSubBtn('Intake & test data', false, () => go('intake'), { Icon: Inbox })}
          </div>
        )}
      </>
    );
  };

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`} id="sidebar">
      {/* Primary Mini Icon Rail */}
      <div className="rail-strip">
        <button
          type="button"
          className="rail-logo-btn"
          title={isExec ? 'nora. — Executive overview' : isAdmin ? 'nora. — Rules & policies' : 'nora. — Overview'}
          aria-label={isExec ? 'Go to Executive overview' : isAdmin ? 'Go to Rules & policies' : 'Go to Overview'}
          onClick={() => go(isExec ? 'executive' : isAdmin ? 'rules' : 'dashboard')}
        >
          <img src={noraSymbolDark} alt="nora." />
        </button>

        <nav className="rail-icons" id="navMenu" aria-label="Primary sections">
          {railItems.map(it => {
            const isAct = activeSection === it.id;
            return (
              <button
                key={it.id}
                type="button"
                className={`rail-icon-btn${isAct ? ' active' : ''}`}
                aria-current={isAct ? 'page' : undefined}
                aria-label={it.label}
                title={it.label}
                onClick={() => {
                  go(it.id);
                  if (collapsed) setCollapsed(false);
                }}
              >
                <it.Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                {it.urgent && !isAct && <span className="rail-icon-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <div className="rail-divider" aria-hidden="true" />

        <div className="rail-utils">
          <button
            type="button"
            className="rail-icon-btn"
            aria-label={collapsed ? 'Expand sidebar panel' : 'Collapse sidebar panel'}
            title={collapsed ? 'Expand panel' : 'Collapse panel'}
            onClick={() => setCollapsed(c => !c)}
          >
            {collapsed
              ? <PanelLeftOpen size={17} strokeWidth={1.85} aria-hidden="true" />
              : <PanelLeftClose size={17} strokeWidth={1.85} aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="rail-avatar-btn"
            aria-label={`${fullName} (${roleLabel}) — Sign out`}
            title={`${fullName} · ${roleLabel}`}
            onClick={logout}
          >
            {avatarSrc && !avatarBroken ? (
              <img src={avatarSrc} alt={fullName} onError={() => setAvatarBroken(true)} />
            ) : (
              initials
            )}
          </button>
        </div>
      </div>

      {/* Contextual Secondary Panel */}
      {!collapsed && (
        <div className="rail-panel">
          <div className="rail-panel-head">
            <span className="rail-panel-title">{curMeta.title}</span>
            <span className="rail-panel-sub">{curMeta.sub}</span>
          </div>

          <div className="rail-panel-body">
            {renderPanelContent()}
          </div>

          <div className="rail-panel-foot">
            <div className="side-profile-row">
              <div className="side-user-meta" id="userBadge">
                <div className="side-user-name">{fullName}</div>
                <small className="side-user-role">{roleLabel}</small>
              </div>
              <button
                type="button"
                className="signout-icon-btn"
                aria-label="Sign out"
                title="Sign out"
                onClick={logout}
              >
                <LogOut size={15} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
