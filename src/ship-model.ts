import { species } from './catalog.ts';
import type { Save } from './model.ts';

export interface TankFish {
  id: number;
  shiny: boolean;
}

export interface ShipSave {
  tanks: (TankFish | null)[];
  balance: number;
  settledAt: number;
}

export const FREE_TANKS = 3;
export const TANK_PRICES = [500, 1500, 5000, 12000];
export const GOLD_UNITS = 1_000_000;
// Early tanks complement a 20 G minimum catch. Taper the highest rates before
// the golden multiplier so the 1,700–3,400 G boat upgrades retain a cost.
const incomeTenths = [1, 2, 4, 6, 10, 16, 28, 48, 80, 140];

export function freshShip(): ShipSave {
  return { tanks: Array(FREE_TANKS).fill(null), balance: 0, settledAt: 0 };
}

export const tankCapacity = (state: Save) => FREE_TANKS + state.boat;
export const tankPrice = (index: number) => TANK_PRICES[index - FREE_TANKS];

export function availableFish(state: Save, fish: TankFish) {
  const caught = fish.shiny ? state.shiny[fish.id] : state.counts[fish.id] - state.shiny[fish.id];
  const placed = state.ship.tanks.filter(tank => tank?.id === fish.id && tank.shiny === fish.shiny).length;
  return caught - placed;
}

// Microgold per millisecond. Each card level adds 4%, matching its existing sale bonus.
export function fishIncome(state: Save, fish: TankFish) {
  return incomeTenths[species[fish.id].rank] * (fish.shiny ? 4 : 1) * (100 + 4 * state.fishLevel[fish.id]);
}

export function shipIncome(state: Save) {
  return state.ship.tanks.reduce((sum, fish) => sum + (fish ? fishIncome(state, fish) : 0), 0);
}

export function shipBalance(state: Save, now = Date.now()) {
  const elapsed = state.ship.settledAt ? Math.max(0, now - state.ship.settledAt) : 0;
  return Math.min(Number.MAX_SAFE_INTEGER, state.ship.balance + elapsed * shipIncome(state));
}

export function settleShip(state: Save, now = Date.now()) {
  if (!state.ship.tanks.some(Boolean)) return;
  state.ship.balance = shipBalance(state, now);
  state.ship.settledAt = Math.max(state.ship.settledAt, now);
}

export function placeFish(state: Save, index: number, fish: TankFish | null, now = Date.now()) {
  if (!Number.isInteger(index) || index < 0 || index >= state.ship.tanks.length) return false;
  if (fish && (!species[fish.id] || availableFish(state, fish) <= 0)) return false;
  settleShip(state, now);
  if (fish && !state.ship.tanks.some(Boolean)) state.ship.settledAt = Math.max(state.ship.settledAt, now);
  state.ship.tanks[index] = fish ? { ...fish } : null;
  return true;
}

export function unlockTank(state: Save, index: number) {
  const price = tankPrice(index);
  if (index !== state.ship.tanks.length || index >= tankCapacity(state) || price === undefined || state.gold < price)
    return false;
  state.gold -= price;
  state.ship.tanks.push(null);
  return true;
}

export function collectShipGold(state: Save, now = Date.now()) {
  settleShip(state, now);
  const amount = Math.min(Math.floor(state.ship.balance / GOLD_UNITS), Number.MAX_SAFE_INTEGER - state.gold);
  state.ship.balance -= amount * GOLD_UNITS;
  state.gold += amount;
  return amount;
}

export function parseShip(value: unknown, state: Save): ShipSave {
  if (!value || typeof value !== 'object') throw Error('선박 기록이 올바르지 않습니다.');
  const { tanks, balance, settledAt } = value as ShipSave;
  const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (!natural(balance) || !natural(settledAt) || !Array.isArray(tanks) ||
      tanks.length < FREE_TANKS || tanks.length > tankCapacity(state))
    throw Error('선박 기록이 올바르지 않습니다.');
  const ship: ShipSave = { tanks: [], balance, settledAt };
  for (const fish of tanks) {
    if (fish === null) {
      ship.tanks.push(null);
      continue;
    }
    if (!fish || !Number.isInteger(fish.id) || !species[fish.id] || typeof fish.shiny !== 'boolean' ||
        availableFish({ ...state, ship }, fish) <= 0)
      throw Error('수족관에 배치된 물고기 기록이 올바르지 않습니다.');
    ship.tanks.push({ id: fish.id, shiny: fish.shiny });
  }
  if (ship.tanks.some(Boolean) && !settledAt) throw Error('선박 정산 시간이 올바르지 않습니다.');
  return ship;
}
