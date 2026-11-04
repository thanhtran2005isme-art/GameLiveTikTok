import Phaser from 'phaser';
import type { ArenaPlayer, GameAction, GameSnapshot, PlayerRole } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';

const EMPTY: GameSnapshot = {
  status: 'LOBBY', round: 1, bossName: 'AZRAEL', bossSubtitle: 'RỒNG HẮC ÁM',
  bossHp: 25000, bossMaxHp: 25000, teamHp: 72, teamShield: 0, teamEnergy: 18,
  remainingSeconds: 180, players: [], feed: [], actionSequence: 0, latestAction: null, totalDamage: 0,
  latestActorId: null, combatEvents: [],
  lastTickAt: 0, nextBossAttackAt: 0, bossAttackCount: 0, bossTargetCursor: 0,
};

type CombatAction = Extract<GameAction, 'ATTACK' | 'SKILL'>;
interface PlayerMotion { startedAt: number; action: CombatAction }
interface DamagePopup {
  object: Phaser.GameObjects.Text;
  startedAt: number;
  x: number;
  y: number;
}
const SKILL_COLORS: Record<PlayerRole, number> = {
  WARRIOR: 0xffbd68, HEALER: 0x65f0c0, GUARDIAN: 0x78aaff,
};
function easeOut(value: number): number {
  const clamped = Phaser.Math.Clamp(value, 0, 1);
  return 1 - Math.pow(1 - clamped, 3);
}

export class BossArenaScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private snapshot: GameSnapshot = EMPTY;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private lastCombatEventSequence = 0;
  private motions = new Map<string, PlayerMotion>();
  private damagePopups: DamagePopup[] = [];
  private hasSnapshot = false;
  private effectUntil = 0;
  private effectType: GameSnapshot['latestAction'] = null;
  private lastSequence = 0;
  private bossHitAt = 0;

  constructor() { super('BossArena'); }

  create(): void {
    this.graphics = this.add.graphics();
    this.cameras.main.setBackgroundColor('#090f1c');
    this.syncLabels();
  }

  setSnapshot(snapshot: GameSnapshot): void {
    const now = Date.now();
    if (!this.hasSnapshot) {
      this.lastCombatEventSequence = snapshot.combatEvents.at(-1)?.sequence ?? 0;
    } else {
      for (const event of snapshot.combatEvents) {
        if (event.sequence <= this.lastCombatEventSequence) continue;
        const playerIndex = snapshot.players.findIndex((player) => player.id === event.playerId);
        const player = snapshot.players[playerIndex];
        if (!player) continue;
        if (playerIndex < MAX_VISIBLE_PLAYERS) {
          this.motions.set(player.id, { startedAt: now, action: event.action });
        }
        this.bossHitAt = now;
        const skill = event.action === 'SKILL';
        const color = skill ? SKILL_COLORS[player.role] : 0x9cecff;
        const lane = Math.max(0, playerIndex);
        const popupX = 800 + ((lane % 6) - 2.5) * 42;
        const popupY = 488 - Math.floor(lane / 6) * 24;
        const popup = this.add.text(popupX, popupY, '-' + event.damage.toLocaleString('vi-VN'), {
          fontFamily: 'Arial, sans-serif', fontSize: skill ? '29px' : '24px',
          fontStyle: 'bold', color: '#' + color.toString(16).padStart(6, '0'),
          stroke: '#09111f', strokeThickness: 6,
          shadow: { color: '#000000', blur: 8, fill: true },
        }).setOrigin(0.5);
        this.damagePopups.push({ object: popup, startedAt: now, x: popup.x, y: popup.y });
      }
    }
    const latestEvent = snapshot.combatEvents.at(-1);
    if (latestEvent) this.lastCombatEventSequence = Math.max(this.lastCombatEventSequence, latestEvent.sequence);
    this.hasSnapshot = true;
    this.snapshot = snapshot;
    if (snapshot.actionSequence !== this.lastSequence) {
      this.lastSequence = snapshot.actionSequence;
      this.effectType = snapshot.latestAction;
      this.effectUntil = now + 620;
    }
    if (snapshot.status === 'LOBBY') this.motions.clear();
    this.syncLabels();
  }

  update(time: number): void {
    const now = Date.now();
    if (this.graphics) this.drawArena(time, now);
    this.updateDamagePopups(now);
  }

  private syncLabels(): void {
    const visible = this.snapshot.players.slice(0, MAX_VISIBLE_PLAYERS);
    const active = new Set(visible.map((player) => player.id));
    for (const [id, label] of this.labels) {
      if (!active.has(id)) { label.destroy(); this.labels.delete(id); }
    }
    visible.forEach((player) => {
      let label = this.labels.get(player.id);
      if (!label) {
        label = this.add.text(0, 0, player.displayName.slice(0, 13), {
          fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#e8efff',
          stroke: '#07101d', strokeThickness: 4, align: 'center',
        }).setOrigin(0.5, 0);
        this.labels.set(player.id, label);
      }
    });
  }

  private drawArena(time: number, now: number): void {
    const g = this.graphics;
    const pulse = Math.sin(time / 420) * 0.5 + 0.5;
    g.clear();
    g.fillStyle(0x09111f, 1).fillRect(0, 0, 1600, 900);
    g.fillStyle(0x111d34, 0.78).fillEllipse(805, 390, 1300, 660);
    g.fillStyle(0x241735, 0.4).fillEllipse(810, 480, 980, 500);
    for (let i = 0; i < 72; i += 1) {
      const x = (i * 197 + 43) % 1600;
      const y = (i * 83 + 29) % 470;
      g.fillStyle(0xb8c8ef, 0.25 + (i % 5) / 10 + pulse * 0.1).fillCircle(x, y, i % 7 === 0 ? 2.2 : 1.2);
    }
    g.fillStyle(0x111c31, 0.95);
    g.fillTriangle(0, 520, 250, 220, 520, 520);
    g.fillTriangle(270, 520, 600, 270, 910, 520);
    g.fillTriangle(850, 520, 1190, 205, 1510, 520);
    g.fillTriangle(1260, 520, 1460, 320, 1600, 520);
    g.fillStyle(0x111d2b, 1).fillEllipse(800, 675, 1420, 480);
    g.lineStyle(2, 0x33435a, 0.62);
    for (let i = -5; i <= 5; i += 1) {
      g.beginPath().moveTo(800 + i * 145, 455).lineTo(800 + i * 250, 850).strokePath();
      g.beginPath().moveTo(145, 620 + i * 35).lineTo(1455, 620 + i * 35).strokePath();
    }
    g.lineStyle(5, 0x37566b, 0.75).strokeEllipse(800, 675, 1120, 310);
    g.lineStyle(2, 0x63d5c4, 0.27 + pulse * 0.12).strokeEllipse(800, 675, 860, 235);
    g.lineStyle(2, 0x9c71d7, 0.3).strokeEllipse(800, 675, 570, 155);
    g.lineStyle(3, 0x8e5bd5, 0.35 + pulse * 0.16).strokeCircle(800, 465, 205 + pulse * 8);
    g.lineStyle(1, 0xd58af4, 0.26).strokeCircle(800, 465, 245 + pulse * 12);
    for (let i = 0; i < 8; i += 1) {
      const angle = Math.PI * 2 * i / 8 + time / 7000;
      g.fillStyle(0xb68cff, 0.55 + pulse * 0.2).fillCircle(800 + Math.cos(angle) * 225, 465 + Math.sin(angle) * 105, 4);
    }
    this.drawBoss(g, time, pulse, now);
    this.drawBossImpact(g, now);
    this.drawPlayers(g, time, now);
    this.drawEffect(g, now);
  }

  private drawBoss(g: Phaser.GameObjects.Graphics, time: number, pulse: number, now: number): void {
    const hit = Phaser.Math.Clamp(1 - (now - this.bossHitAt) / 430, 0, 1);
    const x = 800 + Math.sin(time / 15) * hit * 10;
    const y = 430 + Math.sin(time / 500) * 7;
    const bodyColor = hit > 0.08 ? 0x542a46 : 0x251d36;
    g.fillStyle(0x291b39, 1);
    g.fillTriangle(x - 75, y - 30, x - 330, y - 170, x - 270, y + 105);
    g.fillTriangle(x + 75, y - 30, x + 330, y - 170, x + 270, y + 105);
    g.lineStyle(7, hit > 0.08 ? 0xff8b9e : 0x75456f, 0.85);
    g.beginPath().moveTo(x - 75, y - 30).lineTo(x - 285, y - 115).lineTo(x - 270, y + 105);
    g.moveTo(x + 75, y - 30).lineTo(x + 285, y - 115).lineTo(x + 270, y + 105).strokePath();
    g.fillStyle(0x060b14, 0.48).fillEllipse(x, y + 180, 310, 72);
    g.fillStyle(bodyColor, 1).fillEllipse(x, y + 68, 218, 245);
    g.lineStyle(9, hit > 0.08 ? 0xff8b9e : 0x64436f, 1).strokeEllipse(x, y + 68, 218, 245);
    g.fillStyle(hit > 0.08 ? 0x78405b : 0x3f2a50, 1).fillEllipse(x, y - 32, 176, 150);
    g.lineStyle(5, 0x9362a6, 0.9).strokeEllipse(x, y - 32, 176, 150);
    g.fillStyle(0x9f7b9c, 1);
    g.fillTriangle(x - 60, y - 76, x - 122, y - 190, x - 25, y - 113);
    g.fillTriangle(x + 60, y - 76, x + 122, y - 190, x + 25, y - 113);
    g.fillStyle(0x211a2e, 1);
    g.fillTriangle(x - 52, y - 84, x - 100, y - 165, x - 34, y - 111);
    g.fillTriangle(x + 52, y - 84, x + 100, y - 165, x + 34, y - 111);
    g.fillStyle(0xff5f71, 0.3 + pulse * 0.24 + hit * 0.35).fillCircle(x - 42, y - 37, 22).fillCircle(x + 42, y - 37, 22);
    g.fillStyle(0xffc1a3, 1).fillEllipse(x - 42, y - 37, 8, 18).fillEllipse(x + 42, y - 37, 8, 18);
    g.fillStyle(0xffb16a, 0.32 + pulse * 0.2).fillCircle(x, y + 73, 39);
    g.fillStyle(0xffb36b, 1);
    g.fillTriangle(x, y + 43, x - 20, y + 77, x + 20, y + 77);
    g.fillTriangle(x, y + 102, x - 17, y + 76, x + 17, y + 76);
    g.fillStyle(0x8a5b8b, 1);
    g.fillTriangle(x - 72, y + 18, x - 145, y + 70, x - 77, y + 105);
    g.fillTriangle(x + 72, y + 18, x + 145, y + 70, x + 77, y + 105);
    g.lineStyle(3, 0xf2b2a0, 0.55).strokeCircle(x, y + 73, 43);
  }

  private drawBossImpact(g: Phaser.GameObjects.Graphics, now: number): void {
    const elapsed = now - this.bossHitAt;
    if (elapsed < 0 || elapsed > 460) return;
    const progress = elapsed / 460;
    const alpha = 1 - progress;
    g.lineStyle(7 - progress * 4, 0xff8196, alpha).strokeCircle(800, 520, 42 + progress * 92);
    g.fillStyle(0xffd18c, alpha * 0.9).fillCircle(800, 518, 9 + (1 - alpha) * 10);
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4 + progress * 0.4;
      const inner = 58 + progress * 14;
      const outer = 94 + progress * 34;
      g.lineStyle(4, 0xffc4a0, alpha * 0.8);
      g.beginPath().moveTo(800 + Math.cos(angle) * inner, 520 + Math.sin(angle) * inner * 0.65)
        .lineTo(800 + Math.cos(angle) * outer, 520 + Math.sin(angle) * outer * 0.65).strokePath();
    }
  }

  private drawPlayers(g: Phaser.GameObjects.Graphics, time: number, now: number): void {
    const visible = this.snapshot.players.slice(0, MAX_VISIBLE_PLAYERS);
    visible.forEach((player, index) => {
      const row = Math.floor(index / 6);
      const baseX = 455 + (index % 6) * 138;
      const baseY = 690 + row * 56;
      const motion = this.motions.get(player.id);
      const elapsed = motion ? now - motion.startedAt : Number.POSITIVE_INFINITY;
      const duration = motion?.action === 'SKILL' ? 1_400 : 1_020;
      const strikeStart = motion?.action === 'SKILL' ? 430 : 325;
      const strikeEnd = motion?.action === 'SKILL' ? 830 : 545;
      let travel = 0;
      let striking = false;
      if (motion && elapsed >= 0 && elapsed < duration) {
        if (elapsed < strikeStart) travel = easeOut(elapsed / strikeStart);
        else if (elapsed <= strikeEnd) { travel = 1; striking = true; }
        else travel = 1 - easeOut((elapsed - strikeEnd) / (duration - strikeEnd));
      } else if (motion && elapsed >= duration) this.motions.delete(player.id);

      const targetX = 800 + ((index % 6) - 2.5) * 34;
      const targetY = 606 + row * 24;
      const x = Phaser.Math.Linear(baseX, targetX, travel);
      const y = Phaser.Math.Linear(baseY, targetY, travel) - Math.sin(travel * Math.PI) * 25;
      const bob = motion && elapsed < duration ? Math.sin(time / 70 + index) * 2 : Math.sin(time / 210 + index) * 3;
      const alpha = player.hp > 0 ? 1 : 0.35;
      g.fillStyle(0x050a12, 0.5).fillEllipse(x, y + 24, 62, 18);
      g.fillStyle(player.color, alpha).fillRoundedRect(x - 17, y - 2 + bob, 34, 42, 11);
      g.fillStyle(0xffd4b7, alpha).fillCircle(x, y - 18 + bob, 15);
      g.fillStyle(0x253047, alpha).fillRoundedRect(x - 17, y - 30 + bob, 34, 11, 5);
      g.lineStyle(3, 0xeaf3ff, 0.68 * alpha).strokeCircle(x, y - 18 + bob, 17);

      if (player.role === 'WARRIOR') {
        const tipX = x + (striking ? 43 : 27);
        const tipY = y + (striking ? -32 : -19) + bob;
        g.lineStyle(5, 0xe8edf8, alpha).beginPath().moveTo(x + 11, y + 5 + bob).lineTo(tipX, tipY).strokePath();
        g.fillStyle(0xffd68a, alpha).fillTriangle(tipX, tipY, tipX - 7, tipY + 8, tipX + 6, tipY + 11);
      } else if (player.role === 'HEALER') {
        g.lineStyle(4, 0x65e7c5, alpha).beginPath().moveTo(x - 13, y + 7 + bob).lineTo(x - 25, y - 28 + bob).strokePath();
        g.fillStyle(0x9bffe4, alpha).fillCircle(x - 26, y - 31 + bob, striking ? 8 : 5);
        g.lineStyle(2, 0xc0ffef, alpha).strokeCircle(x - 26, y - 31 + bob, striking ? 13 : 8);
      } else {
        g.fillStyle(0x6d9ee8, alpha).fillTriangle(x - 26, y - 9 + bob, x - 42, y + 8 + bob, x - 23, y + 22 + bob);
        g.lineStyle(3, 0xc5dcff, alpha).beginPath().moveTo(x - 26, y - 9 + bob).lineTo(x - 42, y + 8 + bob).lineTo(x - 23, y + 22 + bob).closePath().strokePath();
      }
      this.labels.get(player.id)?.setPosition(x, y + 35);
      if (motion && elapsed >= 0 && elapsed < duration) {
        this.drawPlayerAttack(g, player, x, y, motion, elapsed, strikeStart, strikeEnd, index);
      }
    });
    if (visible.length === 0) {
      g.lineStyle(2, 0x6d829c, 0.55).strokeCircle(800, 745, 42 + Math.sin(time / 360) * 5);
      g.fillStyle(0x8ba0bb, 0.75).fillCircle(800, 745, 5);
    }
  }

  private drawPlayerAttack(
    g: Phaser.GameObjects.Graphics, player: ArenaPlayer, x: number, y: number,
    motion: PlayerMotion, elapsed: number, strikeStart: number, strikeEnd: number, index: number,
  ): void {
    const targetX = 800 + ((index % 6) - 2.5) * 34;
    const targetY = 606 + Math.floor(index / 6) * 24;
    const skill = motion.action === 'SKILL';
    const color = skill ? SKILL_COLORS[player.role] : 0x9cecff;
    if (!skill && elapsed < strikeStart) {
      g.lineStyle(3, color, 0.28 * (1 - elapsed / strikeStart))
        .beginPath().moveTo(x, y - 4).lineTo(targetX, targetY - 24).strokePath();
      return;
    }
    if (elapsed < strikeStart || elapsed > strikeEnd) return;
    const progress = (elapsed - strikeStart) / (strikeEnd - strikeStart);
    const alpha = Math.max(0.15, 1 - progress * 0.72);
    if (skill && player.role === 'GUARDIAN') {
      g.lineStyle(9, color, alpha).strokeCircle(targetX, targetY, 30 + progress * 64);
      g.lineStyle(3, 0xd8e8ff, alpha).strokeCircle(targetX, targetY, 18 + progress * 40);
      g.fillStyle(color, alpha * 0.32).fillCircle(targetX, targetY, 30 + progress * 35);
    } else if (skill && player.role === 'HEALER') {
      g.lineStyle(8, color, alpha).beginPath().moveTo(x - 22, y - 25).lineTo(targetX, targetY).strokePath();
      g.lineStyle(3, 0xe2fff6, alpha).strokeCircle(targetX, targetY, 24 + progress * 40);
      g.fillStyle(color, alpha * 0.75).fillCircle(targetX, targetY, 20 - progress * 8);
      for (let i = 0; i < 6; i += 1) {
        const angle = i * Math.PI / 3 + progress;
        g.fillStyle(0xe2fff6, alpha).fillCircle(targetX + Math.cos(angle) * 39, targetY + Math.sin(angle) * 27, 5);
      }
    } else {
      const width = skill ? 58 : 37;
      g.lineStyle(skill ? 12 : 7, color, alpha).beginPath()
        .moveTo(targetX - width, targetY + 24).lineTo(targetX + width, targetY - 30).strokePath();
      g.lineStyle(3, 0xffffff, alpha * 0.9).beginPath()
        .moveTo(targetX - width + 8, targetY + 19).lineTo(targetX + width - 8, targetY - 25).strokePath();
      g.fillStyle(color, alpha * 0.75).fillCircle(targetX, targetY, skill ? 31 : 17);
    }
  }

  private drawEffect(g: Phaser.GameObjects.Graphics, now: number): void {
    const left = this.effectUntil - now;
    if (left <= 0 || !this.effectType) return;
    const alpha = Math.min(1, left / 620);
    if (this.effectType === 'GIFT') {
      g.lineStyle(9, 0xffc56d, alpha).beginPath().moveTo(800, 700).lineTo(800, 470).strokePath();
      g.fillStyle(0xffe2a0, alpha).fillCircle(800, 430, 34);
    } else if (this.effectType === 'HEAL') {
      g.lineStyle(7, 0x65f0c0, alpha).strokeCircle(800, 665, 115 + (1 - alpha) * 55);
      g.fillStyle(0x65f0c0, alpha * 0.28).fillCircle(800, 665, 105);
    } else if (this.effectType === 'DEFEND') {
      g.lineStyle(8, 0x75aaff, alpha).strokeEllipse(800, 680, 950, 205);
    }
  }

  private updateDamagePopups(now: number): void {
    this.damagePopups = this.damagePopups.filter((popup) => {
      const elapsed = now - popup.startedAt;
      if (elapsed >= 1_200) { popup.object.destroy(); return false; }
      popup.object.setPosition(popup.x, popup.y - elapsed * 0.075);
      popup.object.setAlpha(1 - elapsed / 1_200);
      return true;
    });
  }
}