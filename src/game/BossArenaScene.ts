import Phaser from 'phaser';
import type { GameSnapshot } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';

const EMPTY: GameSnapshot = {
  status: 'LOBBY', round: 1, bossName: 'AZRAEL', bossSubtitle: 'RỒNG HẮC ÁM',
  bossHp: 25000, bossMaxHp: 25000, teamHp: 72, teamShield: 0, teamEnergy: 18,
  remainingSeconds: 180, players: [], feed: [], actionSequence: 0, latestAction: null, totalDamage: 0,
  lastTickAt: 0, nextBossAttackAt: 0, bossAttackCount: 0, bossTargetCursor: 0,
};

export class BossArenaScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private snapshot: GameSnapshot = EMPTY;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private effectUntil = 0;
  private effectType: GameSnapshot['latestAction'] = null;
  private lastSequence = 0;

  constructor() { super('BossArena'); }

  create(): void {
    this.graphics = this.add.graphics();
    this.cameras.main.setBackgroundColor('#090f1c');
    this.syncLabels();
  }

  setSnapshot(snapshot: GameSnapshot): void {
    this.snapshot = snapshot;
    if (snapshot.actionSequence !== this.lastSequence) {
      this.lastSequence = snapshot.actionSequence;
      this.effectType = snapshot.latestAction;
      this.effectUntil = Date.now() + 520;
    }
    this.syncLabels();
  }

  update(time: number): void {
    if (this.graphics) this.drawArena(time);
  }

  private syncLabels(): void {
    const visible = this.snapshot.players.slice(0, MAX_VISIBLE_PLAYERS);
    const active = new Set(visible.map((player) => player.id));
    for (const [id, label] of this.labels) {
      if (!active.has(id)) {
        label.destroy();
        this.labels.delete(id);
      }
    }
    visible.forEach((player, index) => {
      let label = this.labels.get(player.id);
      if (!label) {
        label = this.add.text(0, 0, player.displayName.slice(0, 13), {
          fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#e8efff',
          stroke: '#07101d', strokeThickness: 4, align: 'center',
        }).setOrigin(0.5, 0);
        this.labels.set(player.id, label);
      }
      label.setPosition(310 + (index % 6) * 196, 752 + Math.floor(index / 6) * 64);
    });
  }

  private drawArena(time: number): void {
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

    this.drawBoss(g, time, pulse);
    this.drawPlayers(g, time);
    this.drawEffect(g);
  }

  private drawBoss(g: Phaser.GameObjects.Graphics, time: number, pulse: number): void {
    const x = 800;
    const y = 430;
    const bob = Math.sin(time / 500) * 7;
    g.fillStyle(0x291b39, 1);
    g.fillTriangle(x - 75, y - 30 + bob, x - 330, y - 170 + bob, x - 270, y + 105 + bob);
    g.fillTriangle(x + 75, y - 30 + bob, x + 330, y - 170 + bob, x + 270, y + 105 + bob);
    g.lineStyle(7, 0x75456f, 0.85);
    g.beginPath().moveTo(x - 75, y - 30 + bob).lineTo(x - 285, y - 115 + bob).lineTo(x - 270, y + 105 + bob);
    g.moveTo(x + 75, y - 30 + bob).lineTo(x + 285, y - 115 + bob).lineTo(x + 270, y + 105 + bob).strokePath();

    g.fillStyle(0x060b14, 0.48).fillEllipse(x, y + 180, 310, 72);
    g.fillStyle(0x251d36, 1).fillEllipse(x, y + 68 + bob, 218, 245);
    g.lineStyle(9, 0x64436f, 1).strokeEllipse(x, y + 68 + bob, 218, 245);
    g.fillStyle(0x3f2a50, 1).fillEllipse(x, y - 32 + bob, 176, 150);
    g.lineStyle(5, 0x9362a6, 0.9).strokeEllipse(x, y - 32 + bob, 176, 150);

    g.fillStyle(0x9f7b9c, 1);
    g.fillTriangle(x - 60, y - 76 + bob, x - 122, y - 190 + bob, x - 25, y - 113 + bob);
    g.fillTriangle(x + 60, y - 76 + bob, x + 122, y - 190 + bob, x + 25, y - 113 + bob);
    g.fillStyle(0x211a2e, 1);
    g.fillTriangle(x - 52, y - 84 + bob, x - 100, y - 165 + bob, x - 34, y - 111 + bob);
    g.fillTriangle(x + 52, y - 84 + bob, x + 100, y - 165 + bob, x + 34, y - 111 + bob);

    g.fillStyle(0xff5f71, 0.3 + pulse * 0.24).fillCircle(x - 42, y - 37 + bob, 22).fillCircle(x + 42, y - 37 + bob, 22);
    g.fillStyle(0xffc1a3, 1).fillEllipse(x - 42, y - 37 + bob, 8, 18).fillEllipse(x + 42, y - 37 + bob, 8, 18);
    g.fillStyle(0xffb16a, 0.32 + pulse * 0.2).fillCircle(x, y + 73 + bob, 39);
    g.fillStyle(0xffb36b, 1);
    g.fillTriangle(x, y + 43 + bob, x - 20, y + 77 + bob, x + 20, y + 77 + bob);
    g.fillTriangle(x, y + 102 + bob, x - 17, y + 76 + bob, x + 17, y + 76 + bob);
    g.fillStyle(0x8a5b8b, 1);
    g.fillTriangle(x - 72, y + 18 + bob, x - 145, y + 70 + bob, x - 77, y + 105 + bob);
    g.fillTriangle(x + 72, y + 18 + bob, x + 145, y + 70 + bob, x + 77, y + 105 + bob);
    g.lineStyle(3, 0xf2b2a0, 0.55).strokeCircle(x, y + 73 + bob, 43);
  }

  private drawPlayers(g: Phaser.GameObjects.Graphics, time: number): void {
    const visible = this.snapshot.players.slice(0, MAX_VISIBLE_PLAYERS);
    visible.forEach((player, index) => {
      const x = 310 + (index % 6) * 196;
      const y = 686 + Math.floor(index / 6) * 64;
      const bob = Math.sin(time / 210 + index) * 3;
      g.fillStyle(0x050a12, 0.5).fillEllipse(x, y + 24, 62, 18);
      g.fillStyle(player.color, player.hp > 0 ? 1 : 0.35).fillRoundedRect(x - 17, y - 2 + bob, 34, 42, 11);
      g.fillStyle(0xffd4b7, 1).fillCircle(x, y - 18 + bob, 15);
      g.fillStyle(0x253047, 1).fillRoundedRect(x - 17, y - 30 + bob, 34, 11, 5);
      g.lineStyle(3, 0xeaf3ff, 0.68).strokeCircle(x, y - 18 + bob, 17);
      g.fillStyle(0xffffff, 0.92);
      if (player.role === 'WARRIOR') g.fillTriangle(x, y - 7 + bob, x - 5, y + 3 + bob, x + 5, y + 3 + bob);
      else if (player.role === 'HEALER') {
        g.fillRect(x - 2, y - 7 + bob, 4, 13);
        g.fillRect(x - 6, y - 3 + bob, 12, 4);
      } else g.strokeCircle(x, y - 1 + bob, 6);
    });
    if (visible.length === 0) {
      g.lineStyle(2, 0x6d829c, 0.55).strokeCircle(800, 745, 42 + Math.sin(time / 360) * 5);
      g.fillStyle(0x8ba0bb, 0.75).fillCircle(800, 745, 5);
    }
  }

  private drawEffect(g: Phaser.GameObjects.Graphics): void {
    const left = this.effectUntil - Date.now();
    if (left <= 0 || !this.effectType) return;
    const alpha = Math.min(1, left / 520);
    if (this.effectType === 'ATTACK' || this.effectType === 'GIFT') {
      g.lineStyle(this.effectType === 'GIFT' ? 9 : 4, this.effectType === 'GIFT' ? 0xffc56d : 0x7de5ff, alpha);
      g.beginPath().moveTo(310 + (this.snapshot.actionSequence % 6) * 196, 670).lineTo(800, 470).strokePath();
      g.fillStyle(0xffe2a0, alpha).fillCircle(800, 430, this.effectType === 'GIFT' ? 34 : 14);
    } else if (this.effectType === 'HEAL') {
      g.lineStyle(7, 0x65f0c0, alpha).strokeCircle(800, 665, 115 + (1 - alpha) * 55);
      g.fillStyle(0x65f0c0, alpha * 0.28).fillCircle(800, 665, 105);
    } else if (this.effectType === 'DEFEND') {
      g.lineStyle(8, 0x75aaff, alpha).strokeEllipse(800, 680, 950, 205);
    }
  }
}