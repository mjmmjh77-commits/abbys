import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buyFish, enhanceFish, fresh, parseSave, sellFish, settleCatch, upgrade } from '../src/model.ts';
import {
  availableFish, collectShipGold, fishIncome, placeFish, settleShip, shipBalance,
  shipIncome, tankCapacity, unlockTank,
} from '../src/ship-model.ts';

const clownfish = { id: 0, shiny: false };
const goldenClownfish = { id: 0, shiny: true };

test('기존 포획 기록 이관, 매입 제외, 소모한 미페와 수족관 수량 분리', () => {
  const previous = fresh();
  previous.gold = 10000;
  assert.ok(buyFish(previous, 1));
  const state = parseSave(JSON.stringify({ ...previous, ship: undefined }));
  assert.equal(state.ship.tanks.length, 3);
  assert.equal(availableFish(state, { id: 1, shiny: false }), 0);
  settleCatch(state, 0, false, 'manual');
  settleCatch(state, 0, true, 'manual');
  assert.ok(placeFish(state, 0, clownfish));
  assert.equal(placeFish(state, 1, clownfish), false);
  assert.ok(placeFish(state, 1, goldenClownfish));
  assert.ok(enhanceFish(state, 0, [0], () => 0)?.success);
  assert.equal(availableFish(state, goldenClownfish), 0);
  assert.ok(placeFish(state, 1, null));
  assert.equal(availableFish(state, goldenClownfish), 1);
  assert.equal(fishIncome(state, clownfish), 104);
  assert.equal(fishIncome(state, goldenClownfish), 416);
});

test('경과 시간으로 정산하고 연속 수령에는 정수 골드만 지급', () => {
  const state = fresh();
  settleCatch(state, 0, true, 'manual');
  assert.ok(placeFish(state, 0, goldenClownfish, 1000));
  assert.equal(shipIncome(state), 400);
  assert.equal(shipBalance(state, 3800), 1120000);
  assert.equal(collectShipGold(state, 3800), 1);
  assert.equal(collectShipGold(state, 3800), 0);
  assert.equal(collectShipGold(state, 3500), 0);
  assert.equal(state.ship.settledAt, 3800);
  assert.equal(state.ship.balance, 120000);
  const roundTripped = parseSave(JSON.stringify(state));
  assert.equal(shipBalance(roundTripped, 4300), 320000);
  assert.ok(placeFish(roundTripped, 0, null, 4300));
  settleShip(roundTripped, 15000);
  assert.equal(roundTripped.ship.balance, 320000);
});

test('어선 레벨을 지키며 순서대로 해금, 저장 검증 시 초과 배치 거절', () => {
  const state = fresh();
  state.gold = 3000;
  assert.equal(tankCapacity(state), 3);
  assert.equal(unlockTank(state, 3), false);
  assert.equal(upgrade(state, 'boat'), true);
  assert.equal(unlockTank(state, 4), false);
  assert.equal(unlockTank(state, 3), true);
  assert.equal(unlockTank(state, 3), false);
  assert.equal(state.gold, 2220);
  assert.equal(parseSave(JSON.stringify(state)).ship.tanks.length, 4);
  assert.equal(sellFish(state, 0), null);
  state.ship.tanks[3] = clownfish;
  assert.throws(() => parseSave(JSON.stringify(state)));
});
