import type { Faction, GameSnapshot } from '../types';

export interface FactionSummary {
  faction: Faction;
  fighters: number;
  alive: number;
  currentHp: number;
  maxHp: number;
  hpPercent: number;
  damage: number;
  healing: number;
  shield: number;
  contribution: number;
}

export function summarizeFaction(snapshot: GameSnapshot, faction: Faction): FactionSummary {
  const roster=snapshot.players.filter(p=>p.faction===faction);
  const currentHp=roster.reduce((v,p)=>v+p.hp,0);
  const maxHp=roster.reduce((v,p)=>v+p.maxHp,0);
  return {
    faction, fighters:roster.length, alive:roster.filter(p=>p.hp>0).length,
    currentHp,maxHp,hpPercent:maxHp?Math.round(currentHp/maxHp*100):0,
    damage:roster.reduce((v,p)=>v+p.damage,0),
    healing:roster.reduce((v,p)=>v+p.healing,0),
    shield:roster.reduce((v,p)=>v+p.shield,0),
    contribution:snapshot.factionMembers.filter(m=>m.faction===faction).reduce((v,m)=>v+m.contribution,0),
  };
}

export function getMatchMvp(snapshot: GameSnapshot) {
  return [...snapshot.players].sort((a,b)=>
    b.damage-a.damage || b.healing-a.healing || b.support-a.support || a.joinedAt-b.joinedAt)[0] ?? null;
}
