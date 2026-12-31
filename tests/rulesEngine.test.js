import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CASES, INITIAL_RULESETS } from '../src/data/seedData.js';
import { buildRuleTrace, classifyBucket, effectiveQueue, evalRule, roleCanAct } from '../src/engine/rulesEngine.js';

const baseState = {
  role: 'L1',
  l2Threshold: 200,
  platinumCap: 300,
  rulesets: INITIAL_RULESETS
};

test('classifyBucket sorts high-risk/urgent cases into red and missing-evidence into amber', () => {
  const uc2 = INITIAL_CASES.find(c => c.id === 'DSP-2026-8402');
  const uc4 = INITIAL_CASES.find(c => c.id === 'DSP-2026-8404');
  assert.equal(classifyBucket(uc2), 'amber');
  assert.equal(classifyBucket(uc4), 'red');
});

test('evalRule respects first-match order for legal threat over small amount', () => {
  const uc4 = INITIAL_CASES.find(c => c.id === 'DSP-2026-8404');
  const res = evalRule(uc4, 200, null, baseState);
  assert.equal(res.id, 'R3');
  assert.equal(res.queue, 'L2');
});

test('buildRuleTrace marks exactly one match and skips subsequent rules', () => {
  const uc4 = INITIAL_CASES.find(c => c.id === 'DSP-2026-8404');
  const trace = buildRuleTrace(uc4, 200, null, baseState);
  const matches = trace.filter(r => r.st === 'match');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].id, 'R3');
  assert.ok(trace.slice(trace.indexOf(matches[0]) + 1).every(r => r.st === 'skip'));
});

test('roleCanAct blocks L1 on L2-routed cases and allows L2', () => {
  const uc4 = INITIAL_CASES.find(c => c.id === 'DSP-2026-8404');
  assert.equal(effectiveQueue(uc4, baseState), 'L2');
  assert.equal(roleCanAct(uc4, baseState).ok, false);
  assert.equal(roleCanAct(uc4, { ...baseState, role: 'L2' }).ok, true);
});
