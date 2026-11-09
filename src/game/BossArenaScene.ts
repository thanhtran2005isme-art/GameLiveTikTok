import Phaser from 'phaser';
import type { GameSnapshot, PlayerRole } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';

const EMPTY: GameSnapshot = {
  status: 'LOBBY', winner: null, round: 1, bossName: 'AZRAEL', bossSubtitle: 'ĐẤU TRƯỜNG HAI PHE',
  bossHp: 0, bossMaxHp: 0, teamHp: 100, teamShield: 0, bossTeamHp: 100, bossTeamShield: 0, playerEnergy: 0, bossEnergy: 0,
  playerEnergyReadyAt: null, bossEnergyReadyAt: null, factionMembers: [], factionEffects: [],
  remainingSeconds: 180, players: [], feed: [], actionSequence: 0, latestAction: null, totalDamage: 0,
  latestActorId: null, combatEvents: [],
  lastTickAt: 0, nextBossAttackAt: 0, bossAttackCount: 0, bossTargetCursor: 0,
};

interface DamagePopup {
  object: Phaser.GameObjects.Text;
  startedAt: number;
  x: number;
  y: number;
}
const SKILL_COLORS: Record<PlayerRole, number> = {
  WARRIOR: 0xffbd68, HEALER: 0x65f0c0, GUARDIAN: 0x78aaff,
};
export class BossArenaScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private snapshot: GameSnapshot = EMPTY;
  private lastCombatEventSequence = 0;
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
  }

  setSnapshot(snapshot: GameSnapshot): void {
    const now = Date.now();
    if (!this.hasSnapshot) {
      this.lastCombatEventSequence = snapshot.combatEvents.at(-1)?.sequence ?? 0;
    } else {
      for (const event of snapshot.combatEvents) {
        if (event.sequence <= this.lastCombatEventSequence) continue;
        const player = snapshot.players.find((item) => item.id === event.playerId);
        if (!player) continue;
        this.bossHitAt = now;
        if (!event.damage) continue;
        const skill = event.action === 'SKILL';
        const color = skill ? SKILL_COLORS[player.role] : 0x9cecff;
        const targets = snapshot.players.filter(p => p.faction !== event.faction);
        const lane = Math.max(0, targets.findIndex(p => p.id === event.targetId));
        const popupX = (event.faction === 'PLAYER' ? 940 : 660) + (lane % 6 - 2.5) * 30;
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
  }

  update(time: number): void {
    const now = Date.now();
    if (this.graphics) this.drawArena(time, now);
    this.updateDamagePopups(now);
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
    this.drawCenterMark(g, time, pulse, now);
    this.drawBossImpact(g, now);
    this.drawPlayers(g, time, now);
    this.drawEffect(g, now);
  }

  private drawCenterMark(g: Phaser.GameObjects.Graphics, time: number, pulse: number, now: number): void {
    const x = 800, y = 458;
    const hit = Phaser.Math.Clamp(1 - (now - this.bossHitAt) / 430, 0, 1);
    g.fillStyle(0x090f1b, 0.88).fillCircle(x, y, 93);
    g.lineStyle(6, 0xd9b5ff, 0.6 + pulse * 0.2).strokeCircle(x, y, 93);
    g.lineStyle(3, 0x6be5b8, 0.6).beginPath().arc(x, y, 110, time / 2400, time / 2400 + Math.PI * .8).strokePath();
    g.lineStyle(3, 0xff7b98, 0.6).beginPath().arc(x, y, 110, time / 2400 + Math.PI, time / 2400 + Math.PI * 1.8).strokePath();
    g.fillStyle(0x684782, 0.45 + pulse * .16 + hit * .2).fillCircle(x, y, 55);
    g.lineStyle(7, 0xe3c6ff, .75).beginPath().moveTo(x-28,y-30).lineTo(x+30,y+30).strokePath();
    g.lineStyle(7, 0xe3c6ff, .75).beginPath().moveTo(x+28,y-30).lineTo(x-30,y+30).strokePath();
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

  private drawPlayers(g: Phaser.GameObjects.Graphics, _time: number, _now: number): void {
    const visible = [
      ...this.snapshot.players.filter(p => p.faction === 'PLAYER').slice(0, MAX_VISIBLE_PLAYERS),
      ...this.snapshot.players.filter(p => p.faction === 'BOSS').slice(0, MAX_VISIBLE_PLAYERS),
    ];
    const playerCount = visible.filter(p => p.faction === 'PLAYER').length;
    visible.forEach((player, index) => {
      const x = player.faction === 'PLAYER' ? 128 + index * 114 : 912 + (index-playerCount) * 114;
      const y = 790;
      g.fillStyle(0x050a12, player.hp > 0 ? 0.48 : 0.2).fillEllipse(x, y, 110, 24);
      if (player.hp <= 0) g.lineStyle(2, 0x8590a3, 0.6).strokeEllipse(x, y - 3, 66, 22);
    });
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