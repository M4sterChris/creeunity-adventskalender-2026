import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyAttemptWindow, MAX_ATTEMPTS } from '../server/policy.mjs';
import { attemptMessage, shareDailyAttemptStatus } from '../puzzle-client.js';

test('Daily budgets reset at Berlin midnight in winter, summer and at the year boundary', () => {
  assert.equal(MAX_ATTEMPTS, 5);
  const samples = [
    ['2026-12-02T22:59:59.999Z', '2026-12-02', '2026-12-02T23:00:00Z'],
    ['2026-12-02T23:00:00.000Z', '2026-12-03', '2026-12-03T23:00:00Z'],
    ['2026-07-06T21:59:59.999Z', '2026-07-06', '2026-07-06T22:00:00Z'],
    ['2026-07-06T22:00:00.000Z', '2026-07-07', '2026-07-07T22:00:00Z'],
    ['2026-12-31T23:00:00.000Z', '2027-01-01', '2027-01-01T23:00:00Z'],
  ];
  for (const [input, dateKey, reset] of samples) assert.deepEqual(dailyAttemptWindow(Date.parse(input)), { dateKey, resetAt: Date.parse(reset) });
});

test('A Berlin day spans 23 hours in spring and 25 hours in autumn', () => {
  const spring = Date.parse('2026-03-28T23:00:00Z');
  const autumn = Date.parse('2026-10-24T22:00:00Z');
  assert.deepEqual(dailyAttemptWindow(spring), { dateKey: '2026-03-29', resetAt: Date.parse('2026-03-29T22:00:00Z') });
  assert.equal(dailyAttemptWindow(spring).resetAt - spring, 23 * 3600000);
  assert.deepEqual(dailyAttemptWindow(autumn), { dateKey: '2026-10-25', resetAt: Date.parse('2026-10-25T23:00:00Z') });
  assert.equal(dailyAttemptWindow(autumn).resetAt - autumn, 25 * 3600000);
});

test('An answer immediately updates all door budgets while retaining solved rewards', () => {
  const previous = {
    1: { day: 1, solved: false, remainingAttempts: 1 },
    2: { day: 2, solved: false, remainingAttempts: 1 },
    3: { day: 3, solved: true, remainingAttempts: 1, fragment: 'SAVED-REWARD' },
  };
  const result = { day: 1, solved: false, correct: false, remainingAttempts: 0, maxAttempts: 5, attemptScope: 'account-day', resetAt: 10000, lockedUntil: 10000, serverNow: 1000 };
  const next = shareDailyAttemptStatus(previous, result);
  assert.equal(next[2].remainingAttempts, 0);
  assert.equal(next[2].lockedUntil, 10000);
  assert.equal(next[3].fragment, 'SAVED-REWARD');
  assert.equal(next[3].solved, true);
  assert.equal(next[3].lockedUntil, 0);
  assert.equal(previous[2].remainingAttempts, 1);
});

test('Budget messages name the shared limit and refresh after the daily boundary', () => {
  const status = { remainingAttempts: 0, maxAttempts: 5, resetAt: 3601000, lockedUntil: 3601000 };
  assert.match(attemptMessage(status, 1000), /00:00 Uhr Berliner Zeit.*1:00:00/);
  assert.match(attemptMessage(status, 3601000), /5 von 5.*alle Türchen/);
  assert.doesNotMatch(attemptMessage(status, 3601001), /-0:|15 Minuten|10 Versuche/);
});
