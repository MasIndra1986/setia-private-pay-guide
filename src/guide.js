'use strict';
const crypto = require('node:crypto');

/**
 * Setia Private Pay Guide — core logic.
 * Local educational simulator only. No wallet, no chain transaction,
 * no real funds. It explains AnomaPay shielded payments in plain language
 * and scores common privacy leaks before a user ever touches mainnet.
 */

const STEPS = [
  {
    id: 'mint',
    title: 'Shield (Mint)',
    plain: 'Move tokens from your public wallet into the shielded pool.',
    publicSees: ['The deposit address that funded the pool', 'That a deposit happened'],
    staysPrivate: ['Which shielded balance inside the pool is yours'],
    warning: 'The deposit edge is visible on-chain. Shielding from a wallet that is publicly linked to your name still links the deposit to you.',
  },
  {
    id: 'transfer',
    title: 'Private Transfer',
    plain: 'Send inside the shielded pool to another AnomaPay user.',
    publicSees: ['The protocol adapter interacting with the transaction service'],
    staysPrivate: ['Sender identity', 'Receiver identity', 'Amount', 'Token'],
    warning: 'The proving service temporarily sees witness metadata to generate the proof, but it cannot spend your funds.',
  },
  {
    id: 'burn',
    title: 'Unshield (Burn)',
    plain: 'Withdraw from the shielded pool back to a public wallet.',
    publicSees: ['The withdrawal address receiving funds', 'That a withdrawal happened'],
    staysPrivate: ['Where the funds came from inside the pool'],
    warning: 'Withdrawing the exact same amount soon after depositing can let observers guess the link. Amount and timing are leaks too.',
  },
];

const LEAK_CHECKS = [
  { id: 'publicWalletName', label: 'Deposit wallet is publicly linked to your real name', weight: 25, fix: 'Use a fresh wallet for shielding that is not published under your name.' },
  { id: 'sameAmount', label: 'Withdraw amount exactly matches deposit amount', weight: 20, fix: 'Vary amounts; exact matches are easy to correlate.' },
  { id: 'fastRoundTrip', label: 'Withdraw minutes after depositing', weight: 15, fix: 'Let time pass between shielding and unshielding.' },
  { id: 'addressReuse', label: 'Same public address reused for deposit and withdrawal', weight: 20, fix: 'Use different addresses for the two edges.' },
  { id: 'publicPost', label: 'You posted the payment publicly (social media, invoice link)', weight: 10, fix: 'Share payment details only with the counterparty.' },
  { id: 'sharedDevice', label: 'Shared device or shared network with the counterparty', weight: 10, fix: 'Network metadata can link both sides; use your own connection.' },
];

function assessPrivacy(answers) {
  if (!answers || typeof answers !== 'object') throw new TypeError('answers object required');
  let leakScore = 0;
  const findings = [];
  for (const check of LEAK_CHECKS) {
    if (answers[check.id] === true) {
      leakScore += check.weight;
      findings.push({ id: check.id, label: check.label, weight: check.weight, fix: check.fix });
    }
  }
  const privacyScore = Math.max(0, 100 - leakScore);
  const grade = privacyScore >= 85 ? 'Strong' : privacyScore >= 60 ? 'Caution' : 'Weak';
  return { privacyScore, leakScore, grade, findings };
}

function planPayment({ amount, token, recipientLabel }) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('amount must be a positive number');
  if (!token || typeof token !== 'string') throw new TypeError('token required');
  if (!recipientLabel || typeof recipientLabel !== 'string') throw new TypeError('recipientLabel required');
  return {
    simulated: true,
    realFundsMoved: false,
    token: token.toUpperCase(),
    amount: value,
    recipientLabel,
    steps: STEPS.map((s) => ({ id: s.id, title: s.title, plain: s.plain, publicSees: s.publicSees, staysPrivate: s.staysPrivate, warning: s.warning })),
    note: 'Simulation only. A real AnomaPay transfer settles through the Anoma Protocol Adapter on BNB Smart Chain; this guide never connects a wallet.',
  };
}

function createReceipt({ invoiceId, amount, token, recipientLabel, salt }) {
  if (!invoiceId || !salt) throw new TypeError('invoiceId and salt required');
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('amount must be a positive number');
  const commitment = crypto.createHash('sha256')
    .update([invoiceId, value, String(token).toUpperCase(), recipientLabel, salt].join('|'))
    .digest('hex');
  return {
    invoiceId,
    commitment,
    publicView: { invoiceId, commitment, note: 'Amount, token and recipient stay private until selectively disclosed.' },
    disclosure: { invoiceId, amount: value, token: String(token).toUpperCase(), recipientLabel, salt },
  };
}

function verifyReceipt(receipt, disclosure) {
  if (!receipt || !disclosure) return false;
  const recomputed = crypto.createHash('sha256')
    .update([disclosure.invoiceId, Number(disclosure.amount), String(disclosure.token).toUpperCase(), disclosure.recipientLabel, disclosure.salt].join('|'))
    .digest('hex');
  return recomputed === receipt.commitment && disclosure.invoiceId === receipt.invoiceId;
}

module.exports = { STEPS, LEAK_CHECKS, assessPrivacy, planPayment, createReceipt, verifyReceipt };
