import { fishArt } from './art';
import { cabinArt, chestArt, lockArt } from './ship-art';
import { colors, ranks, seas, species, type Save } from './model';
import {
  FREE_TANKS, GOLD_UNITS, TANK_PRICES, availableFish, collectShipGold, fishIncome,
  placeFish, shipBalance, shipIncome, tankCapacity, tankPrice, unlockTank, type TankFish,
} from './ship-model.ts';
import './ship.css';

type ShipAction = (draft: Save) => boolean;
interface ShipPort {
  state: () => Save;
  commit: (action: ShipAction) => Promise<boolean>;
  close: () => void;
  sound: (hz: number) => void;
  notice: (message: string) => void;
  wallet: HTMLElement;
}

const gold = (amount: number) => amount.toLocaleString('ko-KR');
const rate = (income: number) => (income / (GOLD_UNITS / 1000)).toLocaleString('ko-KR', {
  minimumFractionDigits: 1, maximumFractionDigits: 3,
});
function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, value = '') {
  const el = document.createElement(tag);
  el.className = className;
  if (value) el.textContent = value;
  return el;
}
function button(className: string, label: string, click: () => void) {
  const el = node('button', className, label);
  el.type = 'button';
  el.onclick = click;
  return el;
}

export class ShipCabin {
  readonly root = node('section', 'ship-cabin');
  private readonly tanks = node('div', 'ship-tanks');
  private readonly footer = node('div', 'ship-footer');
  private readonly picker = node('section', 'ship-picker');
  private readonly chestButton = button('ship-chest-pixel', '', () => void this.collect());
  private readonly chestValue = node('strong', 'ship-chest-value');
  private readonly chestRate = node('span', 'ship-chest-rate');
  private readonly claim = button('ship-claim', '골드 수령', () => void this.collect());
  private readonly exit: HTMLButtonElement;
  private activeTank: number | null = null;
  private lastCoins = -1;
  private lastFloat = 0;
  private working = false;

  constructor(private readonly port: ShipPort) {
    this.root.hidden = true;
    this.root.setAttribute('aria-labelledby', 'ship-heading');
    const room = cabinArt();
    room.className = 'ship-room-art';
    const header = node('header', 'ship-header');
    const heading = node('h2', '', '나의 선박');
    heading.id = 'ship-heading';
    this.exit = button('ship-exit', '나가기 [E]', port.close);
    header.append(heading, this.exit);
    const treasure = node('div', 'ship-treasure');
    this.chestButton.setAttribute('aria-label', '보물상자 골드 수령');
    treasure.append(this.chestButton, node('span', 'ship-chest-label', 'GOLD CHEST'), this.chestValue, this.chestRate, this.claim);
    this.picker.hidden = true;
    this.picker.setAttribute('aria-labelledby', 'ship-picker-heading');
    this.root.append(room, header, this.tanks, treasure, this.footer, this.picker);
  }

  get open() { return !this.root.hidden; }

  show() {
    this.root.hidden = false;
    this.lastFloat = Date.now();
    this.draw();
    this.exit.focus({ preventScroll: true });
  }

  hide() {
    this.dismissPicker(false);
    this.root.hidden = true;
  }

  back() {
    if (!this.picker.hidden) this.dismissPicker();
    else this.port.close();
  }

  tick(now = Date.now()) {
    if (!this.open) return;
    const state = this.port.state();
    const balance = shipBalance(state, now);
    const amount = Math.floor(balance / GOLD_UNITS);
    this.chestValue.textContent = `${gold(amount)} G`;
    this.chestRate.textContent = `총 생산량 +${rate(shipIncome(state))} G/s`;
    this.claim.disabled = this.chestButton.disabled = this.working || amount < 1;
    const coins = [1, 10, 50, 125, 250, 500, 1000, 2000].filter(threshold => amount >= threshold).length;
    if (coins !== this.lastCoins) {
      this.chestButton.replaceChildren(chestArt(coins));
      this.lastCoins = coins;
    }
    const elapsed = now - this.lastFloat;
    if (elapsed < 2400) return;
    this.lastFloat = now;
    state.ship.tanks.forEach((fish, index) => {
      if (!fish) return;
      const amount = rate(fishIncome(state, fish) * elapsed / 1000);
      const float = node('span', 'ship-gain', `+${amount} G`);
      float.setAttribute('aria-hidden', 'true');
      this.tanks.children[index]?.append(float);
      float.addEventListener('animationend', () => float.remove(), { once: true });
      setTimeout(() => float.remove(), 1600);
    });
  }

  private draw() {
    const state = this.port.state();
    this.tanks.replaceChildren();
    for (let index = 0; index < FREE_TANKS + TANK_PRICES.length; index++) {
      const fish = state.ship.tanks[index];
      const unlocked = index < state.ship.tanks.length;
      const price = tankPrice(index);
      const available = index === state.ship.tanks.length && index < tankCapacity(state);
      const tank = button('ship-tank', '', () => {
        if (unlocked) this.showPicker(index);
        else void this.buyTank(index);
      });
      tank.dataset.tank = String(index);
      if (!unlocked) {
        tank.classList.add('locked');
        tank.disabled = !available || state.gold < price;
        const requirement = index >= tankCapacity(state) ? `어선 Lv.${index - FREE_TANKS + 2}`
          : !available ? '앞 수족관 해금 필요' : '수족관 해금';
        tank.append(lockArt(), node('strong', '', `${gold(price)} G`), node('small', '', requirement));
      } else {
        const glass = node('span', 'ship-glass');
        glass.append(node('i', 'ship-grass'), node('i', 'ship-bubbles'), node('i', 'ship-bubbles second'));
        tank.append(glass);
        if (fish) {
          const f = species[fish.id];
          tank.style.setProperty('--fish-light', fish.shiny ? '#ffe39b' : colors[f.rank]);
          tank.dataset.tier = f.rank >= 7 ? 'high' : f.rank >= 3 ? 'mid' : 'low';
          const swimmer = node('span', 'ship-swimmer');
          swimmer.append(fishArt(f.shape, f.hue, fish.shiny));
          glass.append(swimmer, node('i', 'ship-tank-spark'));
          tank.append(node('strong', 'ship-fish-name', `${fish.shiny ? '황금 ' : ''}${f.name}`),
            node('small', '', `+${rate(fishIncome(state, fish))} G/s`));
        } else {
          glass.append(node('b', 'ship-plus', '+'));
          tank.append(node('strong', '', '물고기 배치'));
        }
      }
      this.tanks.append(tank);
    }
    const occupied = state.ship.tanks.filter(Boolean).length;
    this.footer.textContent = `배치 ${occupied}/${state.ship.tanks.length} · 어선 Lv.${state.boat + 1} 수족관 한도 ${tankCapacity(state)}개`;
    this.tick();
  }

  private showPicker(index: number) {
    this.activeTank = index;
    this.picker.hidden = false;
    this.tanks.inert = true;
    const state = this.port.state();
    const current = state.ship.tanks[index];
    const head = node('header', 'ship-picker-head');
    const title = node('h3', '', current ? '물고기 교체 또는 회수' : '물고기 배치');
    title.id = 'ship-picker-heading';
    const back = button('ship-picker-close', '닫기', () => this.dismissPicker());
    head.append(title, back);
    this.picker.replaceChildren(head);
    if (current) {
      const name = species[current.id].name;
      this.picker.append(button('ship-remove', `${current.shiny ? '황금 ' : ''}${name} 회수하기`,
        () => void this.changeFish(index, null)));
    }
    const list = node('div', 'ship-fish-list');
    for (const f of species) {
      for (const shiny of [false, true]) {
        const fish = { id: f.id, shiny };
        const available = availableFish(state, fish);
        if (available <= 0) continue;
        const row = node('div', 'ship-fish-option');
        const details = node('div', 'ship-fish-details');
        const rarity = node('span', '', `${ranks[f.rank]} · ${seas[f.sea].name}`);
        rarity.style.color = shiny ? '#ffe39b' : colors[f.rank];
        const name = `${shiny ? '황금 ' : ''}${f.name}`;
        const action = current ? '교체하기' : '배치하기';
        details.append(node('strong', '', name), rarity,
          node('span', '', `${available}마리 배치 가능 · +${rate(fishIncome(state, fish))} G/s`));
        const place = button('ship-place', action, () => void this.changeFish(index, fish));
        place.setAttribute('aria-label', `${name} ${action}`);
        row.append(fishArt(f.shape, f.hue, shiny), details, place);
        list.append(row);
      }
    }
    if (!list.childElementCount) list.append(node('p', '', '배치할 수 있는 물고기가 없습니다. 바다에서 포획한 물고기를 데려오세요.'));
    this.picker.append(list);
    back.focus({ preventScroll: true });
    if (head.getBoundingClientRect().top < 0) this.root.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  private dismissPicker(focus = true) {
    const index = this.activeTank;
    this.activeTank = null;
    this.picker.hidden = true;
    this.tanks.inert = false;
    this.picker.replaceChildren();
    if (focus && index !== null) this.tanks.querySelector<HTMLButtonElement>(`[data-tank="${index}"]`)?.focus({ preventScroll: true });
  }

  private async changeFish(index: number, fish: TankFish | null) {
    if (await this.mutate(state => placeFish(state, index, fish))) {
      this.lastFloat = Date.now();
      this.draw();
      this.dismissPicker();
      this.port.sound(fish ? 580 : 420);
    }
  }

  private async buyTank(index: number) {
    if (await this.mutate(state => unlockTank(state, index))) {
      this.draw();
      const tank = this.tanks.querySelector<HTMLButtonElement>(`[data-tank="${index}"]`);
      tank?.classList.add('just-unlocked');
      tank?.focus({ preventScroll: true });
      this.port.sound(740);
      this.port.notice('수족관이 열렸어요.');
    }
  }

  private async collect() {
    let amount = 0;
    if (await this.mutate(state => (amount = collectShipGold(state)) > 0)) {
      this.draw();
      this.flyCoins();
      this.port.sound(880);
      this.port.notice(`선박 보물상자 · +${gold(amount)} G`);
    }
  }

  private async mutate(action: ShipAction) {
    if (!this.open || this.working) return false;
    this.working = true;
    try {
      return await this.port.commit(action);
    } finally {
      this.working = false;
      this.tick();
    }
  }

  private flyCoins() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = this.chestButton.getBoundingClientRect(), end = this.port.wallet.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const coin = node('span', 'ship-flying-coin');
      const x = start.left + start.width / 2, y = start.top + start.height / 2;
      coin.style.left = `${x}px`;
      coin.style.top = `${y}px`;
      document.body.append(coin);
      const dx = end.left + end.width / 2 - x, dy = end.top + end.height / 2 - y;
      const animation = coin.animate([
        { transform: 'translate(0,0) scale(.7)' },
        { transform: `translate(${(i - 3.5) * 14}px,-46px) scale(1)`, offset: .34 },
        { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: 0 },
      ], { duration: 650 + i * 35, delay: i * 32, easing: 'ease-in-out' });
      animation.finished.then(() => coin.remove(), () => coin.remove());
    }
  }
}
