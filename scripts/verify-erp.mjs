import test from "node:test";
import assert from "node:assert/strict";

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundKg(value) {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function computePaymentStatus(total, paid) {
  const t = roundMoney(total);
  const p = roundMoney(paid);
  if (p <= 0) return "unpaid";
  if (p >= t) return "paid";
  return "partial";
}

test("Purchase amount, additional charges, landed cost & supplier payable", () => {
  const qty = roundKg(500);
  const rate = roundMoney(140);
  const purchaseAmount = roundMoney(qty * rate);
  const grandTotal = roundMoney(purchaseAmount + 1200 + 300 + 0);
  const landedCost = Number((grandTotal / qty).toFixed(4));
  const paid = roundMoney(30000);
  const payable = roundMoney(grandTotal - paid);

  assert.equal(purchaseAmount, 70000);
  assert.equal(grandTotal, 71500);
  assert.equal(landedCost, 143);
  assert.equal(payable, 41500);
  assert.equal(computePaymentStatus(grandTotal, paid), "partial");
  assert.equal(computePaymentStatus(grandTotal, 0), "unpaid");
  assert.equal(computePaymentStatus(grandTotal, grandTotal), "paid");
});

test("Sale markup, FIFO COGS, customer due & Profit & Loss", () => {
  const qty = roundKg(100);
  const purchaseCost = roundMoney(140);
  const sellingPct = 12.5;
  const sellingRate = roundMoney(purchaseCost * (1 + sellingPct / 100));
  const totalSale = roundMoney(qty * sellingRate);
  const fifoCogs = roundMoney(qty * 143);
  const paid = roundMoney(10000);
  const customerDue = roundMoney(totalSale - paid);

  const expenses = roundMoney(800);
  const wastageLoss = roundMoney(286);
  const grossProfit = roundMoney(totalSale - fifoCogs);
  const netProfit = roundMoney(grossProfit - expenses - wastageLoss);

  assert.equal(sellingRate, 157.5);
  assert.equal(totalSale, 15750);
  assert.equal(customerDue, 5750);
  assert.equal(grossProfit, 1450);
  assert.equal(netProfit, 364);
});
