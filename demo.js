'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { assessPrivacy, planPayment, createReceipt, verifyReceipt } = require('./src/guide');

const plan = planPayment({ amount: 25, token: 'USDT', recipientLabel: 'Creator A (demo)' });
const risky = assessPrivacy({ publicWalletName: true, sameAmount: true, fastRoundTrip: true });
const careful = assessPrivacy({});
const receipt = createReceipt({ invoiceId: 'SD-2026-001', amount: 25, token: 'USDT', recipientLabel: 'Creator A (demo)', salt: 'local-demo-salt' });
const verified = verifyReceipt(receipt, receipt.disclosure);
const tampered = verifyReceipt(receipt, { ...receipt.disclosure, amount: 250 });

const proof = {
  generatedAt: new Date().toISOString(),
  simulated: true,
  realFundsMoved: false,
  walletConnected: false,
  plan: { token: plan.token, amount: plan.amount, steps: plan.steps.map((s) => s.id) },
  riskyScore: risky,
  carefulScore: { privacyScore: careful.privacyScore, grade: careful.grade },
  receiptPublicView: receipt.publicView,
  receiptVerifiesWithDisclosure: verified,
  receiptRejectsTamperedAmount: tampered === false,
};
fs.writeFileSync(path.join(__dirname, 'proof.json'), JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify(proof, null, 2));
