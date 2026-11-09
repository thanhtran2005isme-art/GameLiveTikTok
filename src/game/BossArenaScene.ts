import Phaser from 'phaser';
import type { GameSnapshot, PlayerRole } from '../types';
import { getFighterSlots, getVisibleTargetSlot } from './fighterLayout';

const EMPTY: GameSnapshot = {
  status: 'LOBBY', winner: null, round: 1, bossName: 'PHE ĐỎ', bossSubtitle: 'ĐẤU TRƯỜNG HAI PHE',
  bossHp: 0, bossMaxHp: 0, teamHp: 100, teamShield: 0, bossTeamHp: 100, bossTeamShield: 0, playerEnergy: 0, bossEnergy: 0,
  playerEnergyReadyAt: null, bossEnergyReadyAt: null, factionMembers: [], factionEffects: [],
  remainingSeconds: 180, players: [], feed: [], actionSequence: 0, latestAction: null, totalDamage: 0,
  latestActorId: null, combatEvents: [], supportEvents: [],
  lastTickAt: 0, nextBossAttackAt: 0, bossAttackCount: 0, bossTargetCursor: 0,
};

interface DamagePopup {
  object: Phaser.GameObjects.Text;
  startedAt: number;
  x: number;
  y: number;
}
interface HitFlash {
  x: number;
  y: number;
  color: number;
  startedAt: number;
}
interface UltimateWave {
  faction: 'PLAYER' | 'BOSS';
  startedAt: number;
  sequence: number;
}
const SKILL_COLORS: Record<PlayerRole, number> = {
  WARRIOR: 0xffbd68, HEALER: 0x65f0c0, GUARDIAN: 0x78aaff,
};
export class BossArenaScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private snapshot: GameSnapshot = EMPTY;
  private lastCombatEventSequence = 0;
  private damagePopups: DamagePopup[] = [];
  private hitFlashes: HitFlash[] = [];
  private ultimateWaves: UltimateWave[] = [];
  private lastSupportSequence = 0;
  private lastUltimateSequence = 0;
  private hasSnapshot = false;

  constructor() { super('BossArena'); }

  create(): void {
    this.graphics = this.add.graphics();
    this.cameras.main.setBackgroundColor('#090f1c');
  }

  setSnapshot(snapshot: GameSnapshot): void {
    const now = Date.now();
    if (!this.hasSnapshot || snapshot.round !== this.snapshot.round) {
      // A new scene or round must never replay old hits.
      this.lastCombatEventSequence = snapshot.combatEvents.at(-1)?.sequence ?? 0;
      this.lastSupportSequence = snapshot.supportEvents.at(-1)?.sequence ?? 0;
      this.lastUltimateSequence = snapshot.factionEffects.at(-1)?.sequence ?? 0;
      this.ultimateWaves = [];
      this.damagePopups.forEach(popup => popup.object.destroy());
      this.damagePopups = [];
      this.hitFlashes = [];
    } else {
      for (const event of snapshot.combatEvents) {
        if (event.sequence <= this.lastCombatEventSequence) continue;
        const fighter = snapshot.players.find(player => player.id === event.playerId);
        const target = snapshot.players.find(player => player.id === event.targetId);
        const slot = getVisibleTargetSlot(snapshot, event.targetId);
        // Off-screen fighters still take server damage, but should not display a hit
        // over an unrelated on-screen character.
        if (!slot || !fighter || !target || fighter.faction === target.faction) continue;
        const skill = event.action === 'SKILL';
        const color = event.damage === 0 ? 0x9ccaff :
          skill ? SKILL_COLORS[fighter.role] : (event.faction === 'PLAYER' ? 0x63e5ba : 0xff879a);
        const x = slot.x;
        const y = slot.feetY - Math.min(170, slot.height * 0.54);
        const label = event.damage > 0 ? '-' + event.damage.toLocaleString('vi-VN') : 'ĐỠ ĐÒN';
        const popup = this.add.text(x, y, label, {
          fontFamily: 'Arial, sans-serif', fontSize: skill ? '26px' : '22px',
          fontStyle: 'bold', color: '#' + color.toString(16).padStart(6, '0'),
          stroke: '#09111f', strokeThickness: 6,
          shadow: { color: '#000000', blur: 8, fill: true },
        }).setOrigin(0.5).setDepth(10);
        this.damagePopups.push({ object: popup, startedAt: now, x, y });
        this.hitFlashes.push({ x, y: slot.feetY - Math.min(105, slot.height * .35), color, startedAt: now });
        if (this.damagePopups.length > 24) this.damagePopups.shift()?.object.destroy();
        if (this.hitFlashes.length > 24) this.hitFlashes.shift();
      }
      for (const event of snapshot.supportEvents) {
        if (event.sequence <= this.lastSupportSequence) continue;
        const caster = snapshot.players.find(p => p.id === event.playerId);
        const target = snapshot.players.find(p => p.id === event.targetId);
        const slot = getVisibleTargetSlot(snapshot, event.targetId);
        if (!slot || !caster || !target || caster.faction !== target.faction) continue;
        const color = event.action === 'HEAL' ? 0x67f0b1 : 0x8bc9ff;
        const label = event.action === 'HEAL' ? '+' + event.amount + ' HP' : '+' + event.amount + ' KHIÊN';
        this.spawnPopup(slot.x, slot.feetY - slot.height * .62, label, color, now);
        this.hitFlashes.push({
          x:slot.x, y:slot.feetY-Math.min(100, slot.height*.3), color, startedAt:now,
        });
      }
      for (const effect of snapshot.factionEffects) {
        if (effect.sequence <= this.lastUltimateSequence) continue;
        this.ultimateWaves.push({ faction: effect.faction, sequence: effect.sequence, startedAt:now });
        if (this.ultimateWaves.length > 6) this.ultimateWaves.shift();
        const targetFaction = effect.faction === 'PLAYER' ? 'BOSS' : 'PLAYER';
        const slots=getFighterSlots(snapshot).filter(slot => slot.faction === targetFaction);
        // Do not show a fake damage number: the backend may absorb it via shields.
        if (slots.length) this.spawnPopup(
          slots.reduce((sum,slot)=>sum+slot.x,0)/slots.length,
          380, 'ULTIMATE!', effect.faction==='PLAYER'?0x7debc0:0xff8fa5, now, 32,
        );
      }
    }
    const latestEvent = snapshot.combatEvents.at(-1);
    if (latestEvent) this.lastCombatEventSequence = Math.max(this.lastCombatEventSequence, latestEvent.sequence);
    this.lastSupportSequence = Math.max(this.lastSupportSequence, snapshot.supportEvents.at(-1)?.sequence ?? 0);
    this.lastUltimateSequence = Math.max(this.lastUltimateSequence, snapshot.factionEffects.at(-1)?.sequence ?? 0);
    this.hasSnapshot = true;
    this.snapshot = snapshot;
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
    this.drawCenterMark(g, time, pulse);
    this.drawPlayers(g);
    this.drawHitFlashes(g, now);
    this.drawUltimateWaves(g, now);
  }

  private drawCenterMark(g: Phaser.GameObjects.Graphics, time: number, pulse: number): void {
    const x = 800, y = 458;
    g.fillStyle(0x090f1b, 0.88).fillCircle(x, y, 93);
    g.lineStyle(6, 0xd9b5ff, 0.6 + pulse * 0.2).strokeCircle(x, y, 93);
    g.lineStyle(3, 0x6be5b8, 0.6).beginPath().arc(x, y, 110, time / 2400, time / 2400 + Math.PI * .8).strokePath();
    g.lineStyle(3, 0xff7b98, 0.6).beginPath().arc(x, y, 110, time / 2400 + Math.PI, time / 2400 + Math.PI * 1.8).strokePath();
    g.fillStyle(0x684782, 0.45 + pulse * .16).fillCircle(x, y, 55);
    g.lineStyle(7, 0xe3c6ff, .75).beginPath().moveTo(x-28,y-30).lineTo(x+30,y+30).strokePath();
    g.lineStyle(7, 0xe3c6ff, .75).beginPath().moveTo(x+28,y-30).lineTo(x-30,y+30).strokePath();
  }

  private drawPlayers(g: Phaser.GameObjects.Graphics): void {
    const players = new Map(this.snapshot.players.map(player => [player.id, player]));
    for (const slot of getFighterSlots(this.snapshot)) {
      const fighter = players.get(slot.id);
      if (!fighter) continue;
      const { x, feetY, width } = slot;
      g.fillStyle(fighter.faction === 'PLAYER' ? 0x1d6b52 : 0x8f3a51, fighter.hp > 0 ? 0.48 : 0.2)
        .fillEllipse(x, feetY, width * .78, 24);
      if (fighter.hp <= 0) g.lineStyle(2, 0x8590a3, 0.6).strokeEllipse(x, feetY - 3, width * .5, 20);
    }
  }

  private drawHitFlashes(g: Phaser.GameObjects.Graphics, now: number): void {
    this.hitFlashes = this.hitFlashes.filter(effect => now - effect.startedAt < 420);
    for (const effect of this.hitFlashes) {
      const progress = Math.max(0, (now - effect.startedAt) / 420);
      const alpha = 1 - progress;
      const radius = 20 + 42 * progress;
      g.lineStyle(5 - progress * 3, effect.color, alpha * .9)
        .strokeCircle(effect.x, effect.y, radius);
      g.fillStyle(effect.color, alpha * .22).fillCircle(effect.x, effect.y, 22 + progress * 18);
    }
  }

  private drawUltimateWaves(g: Phaser.GameObjects.Graphics, now: number): void {
    this.ultimateWaves = this.ultimateWaves.filter(effect => now - effect.startedAt < 1150);
    for (const effect of this.ultimateWaves) {
      const elapsed = Math.max(0, (now - effect.startedAt) / 1150);
      const alpha = 1 - elapsed;
      const color = effect.faction === 'PLAYER' ? 0x78e4b6 : 0xfb7899;
      const x = effect.faction === 'PLAYER' ? 1165 : 435;
      g.fillStyle(color, alpha * .07).fillEllipse(x, 615, 790, 480);
      g.lineStyle(7 - elapsed * 5, color, alpha * .9)
        .strokeEllipse(x, 620, 200 + elapsed * 620, 65 + elapsed * 300);
      g.lineStyle(3, 0xfdf0ca, alpha * .6)
        .strokeEllipse(x, 620, 140 + elapsed * 440, 35 + elapsed * 210);
    }
  }

  private spawnPopup(x: number, y: number, label: string, color: number, now: number, fontSize = 23): void {
    const popup = this.add.text(x, y, label, {
      fontFamily:'Arial, sans-serif', fontSize:fontSize+'px',
      fontStyle:'bold', color:'#'+color.toString(16).padStart(6,'0'),
      stroke:'#09111f', strokeThickness:6,
      shadow:{color:'#000000',blur:8,fill:true},
    }).setOrigin(.5).setDepth(10);
    this.damagePopups.push({object:popup,startedAt:now,x,y});
    if (this.damagePopups.length>24) this.damagePopups.shift()?.object.destroy();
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