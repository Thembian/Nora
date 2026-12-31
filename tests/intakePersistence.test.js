import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_RULESETS } from '../src/data/seedData.js';
import { CATEGORY_RULESETS, buildTenSampleDisputes } from '../src/data/sampleDisputes.js';
import { evalRule } from '../src/engine/rulesEngine.js';
import { loadWorkspaceState, saveWorkspaceState } from '../src/services/disputeService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key)
  };
}

test('fresh workspace starts with zero cases and keeps rulesets loaded', () => {
  globalThis.localStorage = createMemoryStorage();
  const state = loadWorkspaceState();
  assert.equal(state.cases.length, 0);
  assert.equal(state.loggedIn, false);
  assert.equal(state.activeCaseId, null);
  assert.ok(state.rulesets.length > 0);
});

test('loggedIn and cases persist across reloads via localStorage', () => {
  globalThis.localStorage = createMemoryStorage();
  const initial = loadWorkspaceState();
  const sample = buildTenSampleDisputes(initial);
  saveWorkspaceState({ ...initial, loggedIn: true, role: 'RULES', view: 'intake', cases: sample });

  const reloaded = loadWorkspaceState();
  assert.equal(reloaded.loggedIn, true);
  assert.equal(reloaded.role, 'RULES');
  assert.equal(reloaded.view, 'intake');
  assert.equal(reloaded.cases.length, 10);
});

test('non-admin role restoring on intake is redirected to dashboard, while rules stays readable', () => {
  globalThis.localStorage = createMemoryStorage();
  const initial = loadWorkspaceState();
  saveWorkspaceState({ ...initial, loggedIn: true, role: 'L1', view: 'intake', cases: [] });

  const reloaded = loadWorkspaceState();
  assert.equal(reloaded.loggedIn, true);
  assert.equal(reloaded.view, 'dashboard');

  saveWorkspaceState({ ...initial, loggedIn: true, role: 'L1', view: 'rules', cases: [] });
  const rulesReloaded = loadWorkspaceState();
  assert.equal(rulesReloaded.view, 'rules');
});

test('buildTenSampleDisputes produces 10 fresh unworked zero-PII disputes with Step 09 queue and empty draft', () => {
  const batch = buildTenSampleDisputes({ cases: [], rulesets: INITIAL_RULESETS, selectedRulesetId: 'RS-2026-001', l2Threshold: 200, timeoutDays: 15 });
  assert.equal(batch.length, 10);
  assert.equal(new Set(batch.map(c => c.id)).size, 10);
  for (const c of batch) {
    assert.ok(c.queue === 'L1' || c.queue === 'L2');
    assert.equal(c.status, 'open');
    assert.equal(c.version, 1);
    assert.equal(c.claimedBy, null);
    assert.equal(c.l1Reviewed, false);
    assert.equal(c.noraAnalyzed, false);
    assert.equal(c.draft, '');
    assert.equal(c.customerName, undefined);
    assert.equal(c.email, undefined);
  }
  assert.ok(CATEGORY_RULESETS.length >= 5);
});

test('categoryRulesets persist in localStorage and drive per-card L2 threshold routing', () => {
  globalThis.localStorage = createMemoryStorage();
  const initial = loadWorkspaceState();
  const updatedCats = initial.categoryRulesets.map(cat =>
    cat.category === 'Corporate Checking' ? { ...cat, l2Threshold: 1000 } : cat
  );
  saveWorkspaceState({ ...initial, categoryRulesets: updatedCats, selectedCategoryId: 'CAT-CORP' });

  const reloaded = loadWorkspaceState();
  assert.equal(reloaded.selectedCategoryId, 'CAT-CORP');
  const corpCase = {
    id: 'DSP-TEST-1',
    cardType: 'Corporate Checking',
    segment: 'Corporate',
    amount: 700,
    crmVerified: true,
    sysVerified: true,
    legalRisk: 'Low',
    evidenceComplete: true,
    crmCriticality: 'Low'
  };
  assert.equal(evalRule(corpCase, undefined, null, reloaded).queue, 'L1');
  corpCase.amount = 1200;
  assert.equal(evalRule(corpCase, undefined, null, reloaded).queue, 'L2');
});

test('evalRule supports card_type rule matching', () => {
  const rs = {
    id: 'RS-TEST',
    l2Threshold: 200,
    platinumCap: 300,
    timeoutDays: 15,
    rules: [
      { id: 'R1', name: 'SME Direct', field: 'card_type', value: 'SME Business', out: 'L2', cond: 'SME Business', lock: '' },
      { id: 'R8', name: 'Default', field: 'default', value: 'default', out: 'L1', cond: 'Default', lock: '' }
    ]
  };
  const state = { rulesets: [rs], selectedRulesetId: 'RS-TEST', l2Threshold: 200, categoryRulesets: [] };
  assert.equal(evalRule({ cardType: 'SME Business', amount: 50, crmVerified: true, sysVerified: true }, undefined, rs, state).queue, 'L2');
  assert.equal(evalRule({ cardType: 'Standard Checking', amount: 50, crmVerified: true, sysVerified: true }, undefined, rs, state).queue, 'L1');
});
