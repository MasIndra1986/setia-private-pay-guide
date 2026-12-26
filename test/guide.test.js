'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { STEPS, assessPrivacy, planPayment, createReceipt, verifyReceipt } = require('../src/guide');

test('three shielded steps exist in order', () => {
  assert.deepEqual(STEPS.map((s) => s.id), ['mint', 'transfer', 'burn']);
});

test('clean answers score 100 Strong', () => {
  const r = assessPrivacy({});
  assert.equal(r.privacyScore, 100);
  assert.equal(r.grade, 'Strong');
  assert.equal(r.findings.length, 0);
});

test('all leaks score 0 Weak with fixes', () => {
  const r = assessPrivacy({ publicWalletName: true, sameAmount: true, fastRoundTrip: true, addressReuse: true, publicPost: true, sharedDevice: true });
  assert.equal(r.privacyScore, 0);
  assert.equal(r.grade, 'Weak');
  assert.equal(r.findings.length, 6);
  assert.ok(r.findings.every((f) => f.fix.length > 10));
});

test('partial leaks grade Caution', () => {
  const r = assessPrivacy({ sameAmount: true, fastRoundTrip: true });
  assert.equal(r.privacyScore, 65);
  assert.equal(r.grade, 'Caution');
});

test('planPayment is simulated and moves no real funds', () => {
  const p = planPayment({ amount: 25, token: 'usdt', recipientLabel: 'Creator A' });
  assert.equal(p.simulated, true);
  assert.equal(p.realFundsMoved, false);
  assert.equal(p.token, 'USDT');
  assert.equal(p.steps.length, 3);
});

test('planPayment rejects bad amount', () => {
  assert.throws(() => planPayment({ amount: 0, token: 'USDT', recipientLabel: 'X' }), RangeError);
  assert.throws(() => planPayment({ amount: -5, token: 'USDT', recipientLabel: 'X' }), RangeError);
});

test('receipt commitment verifies only with correct disclosure', () => {
  const receipt = createReceipt({ invoiceId: 'SD-2026-001', amount: 25, token: 'USDT', recipientLabel: 'Creator A', salt: 'local-demo-salt' });
  assert.equal(receipt.publicView.amount, undefined);
  assert.equal(verifyReceipt(receipt, receipt.disclosure), true);
  assert.equal(verifyReceipt(receipt, { ...receipt.disclosure, amount: 26 }), false);
  assert.equal(verifyReceipt(receipt, { ...receipt.disclosure, recipientLabel: 'Creator B' }), false);
});

test('transfer step keeps sender receiver amount private', () => {
  const transfer = STEPS.find((s) => s.id === 'transfer');
  assert.ok(transfer.staysPrivate.includes('Amount'));
  assert.ok(transfer.staysPrivate.includes('Sender identity'));
  assert.ok(transfer.staysPrivate.includes('Receiver identity'));
});
