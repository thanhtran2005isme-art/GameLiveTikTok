import type { ActionResult, ArenaPlayer, Faction, FactionMember, GameAction, GameCommandRequest, GameSnapshot, PlayerRole } from '../../../shared/types.js';

const PLAYER_LIMIT = 2500;
const FACTION_MEMBER_LIMIT = 5000;
const ROUND_SECONDS = 180;
const MAX_HP = 100;
const MAX_AUTO_ACTIONS_PER_TICK = 16;
const SKILL_DELAY = 5500;
const ULTIMATE_DAMAGE = 24;
const ACTION_COOLDOWNS: Partial<Record<GameAction, number>> = { ATTACK: 1200, SKILL: 8000, HEAL: 4500, DEFEND: 4000 };
const ROLE_COLORS: Record<PlayerRole, number> = { WARRIOR: 0xf0a34a, HEALER: 0x55d6b3, GUARDIAN: 0x78a6ff };

function feed(user: string, message: string, kind: GameSnapshot['feed'][number]['kind'], at: number) {
  return { id: String(at) + '-' + Math.random().toString(36).slice(2, 9), time: new Date(at).toLocaleTimeString('vi-VN'), user, message, kind };
}
function log(snapshot: GameSnapshot, user: string, message: string, kind: GameSnapshot['feed'][number]['kind'], at: number) {
  return [...snapshot.feed, feed(user, message, kind, at)].slice(-30);
}
function memberId(id: string): string { return id.trim().normalize('NFKC').toLocaleLowerCase().slice(0, 128); }
function displayName(name: string): string { return name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24) || 'Viewer'; }
function chooseRole(players: ArenaPlayer[], faction: Faction): PlayerRole {
  const counts: Record<PlayerRole, number> = { WARRIOR: 0, HEALER: 0, GUARDIAN: 0 };
  for (const p of players) if (p.faction === faction) counts[p.role]++;
  return (Object.keys(counts) as PlayerRole[]).sort((a, b) => counts[a] - counts[b])[0];
}
function cadence(role: PlayerRole): number { return role === 'WARRIOR' ? 2700 : role === 'GUARDIAN' ? 3000 : 3200; }
function normalDamage(role: PlayerRole): number { return role === 'WARRIOR' ? 16 : role === 'GUARDIAN' ? 13 : 10; }
function skillDamage(role: PlayerRole): number { return role === 'WARRIOR' ? 30 : role === 'GUARDIAN' ? 24 : 20; }
function other(faction: Faction): Faction { return faction === 'PLAYER' ? 'BOSS' : 'PLAYER'; }
function alive(players: ArenaPlayer[], faction: Faction) { return players.filter(p => p.faction === faction && p.hp > 0); }
function bars(players: ArenaPlayer[]) {
  const summary = (faction: Faction) => {
    const team = players.filter(p => p.faction === faction);
    const current = team.reduce((n, p) => n + p.hp, 0);
    const maximum = team.reduce((n, p) => n + p.maxHp, 0);
    const shield = team.length ? Math.round(team.reduce((n, p) => n + p.shield, 0) / team.length) : 0;
    return { current, maximum, pct: maximum ? Math.round(current / maximum * 100) : 100, shield };
  };
  const player = summary('PLAYER'), boss = summary('BOSS');
  return { teamHp: player.pct, teamShield: player.shield, bossTeamHp: boss.pct, bossTeamShield: boss.shield, bossHp: boss.current, bossMaxHp: boss.maximum };
}
function result(request: GameCommandRequest, accepted: boolean, code: ActionResult['code'], message: string, retryAfterMs?: number): ActionResult {
  return { eventId: request.eventId, accepted, code, message, action: request.action, ...(retryAfterMs ? { retryAfterMs } : {}) };
}
function outcome(snapshot: GameSnapshot, now: number, timeout = false): GameSnapshot {
  if (snapshot.status !== 'BATTLE') return snapshot;
  const a = alive(snapshot.players, 'PLAYER').length;
  const b = alive(snapshot.players, 'BOSS').length;
  let winner: Faction | 'DRAW' | null = null;
  if (a === 0 && b === 0) winner = 'DRAW';
  else if (a === 0) winner = 'BOSS';
  else if (b === 0) winner = 'PLAYER';
  else if (timeout) {
    if (snapshot.teamHp > snapshot.bossTeamHp) winner = 'PLAYER';
    else if (snapshot.teamHp < snapshot.bossTeamHp) winner = 'BOSS';
    else winner = 'DRAW';
  }
  if (!winner) return snapshot;
  const status = winner === 'DRAW' ? 'DRAW' : winner === 'PLAYER' ? 'VICTORY' : 'DEFEAT';
  return { ...snapshot, winner, status, feed: log(snapshot, 'SYSTEM', winner === 'DRAW' ? 'Hai phe hòa nhau!' : 'PHE ' + winner + ' CHIẾN THẮNG!', 'system', now) };
}
function hit(target: ArenaPlayer, rawDamage: number): { target: ArenaPlayer; damage: number } {
  const absorbed = Math.min(target.shield, rawDamage);
  const damage = Math.min(target.hp, Math.max(0, rawDamage - absorbed));
  return { target: { ...target, shield: target.shield - absorbed, hp: target.hp - damage }, damage };
}
function targetFor(snapshot: GameSnapshot, faction: Faction): ArenaPlayer | undefined {
  const opponents = alive(snapshot.players, other(faction));
  return opponents.length ? opponents[snapshot.actionSequence % opponents.length] : undefined;
}
function commitHit(snapshot: GameSnapshot, attacker: ArenaPlayer, target: ArenaPlayer, action: 'ATTACK' | 'SKILL', rawDamage: number, now: number, schedule = false): GameSnapshot {
  const changed = hit(target, rawDamage);
  const attackDamage = changed.damage;
  const nextAttacker: ArenaPlayer = {
    ...attacker, damage: attacker.damage + attackDamage,
    cooldowns: { ...attacker.cooldowns, [action]: now + ACTION_COOLDOWNS[action]! },
    nextAutoAttackAt: now + cadence(attacker.role),
    nextAutoSkillAt: action === 'SKILL' ? now + ACTION_COOLDOWNS.SKILL! : attacker.nextAutoSkillAt,
  };
  const players = snapshot.players.map(p => p.id === target.id ? changed.target : p.id === attacker.id ? nextAttacker : p);
  const sequence = snapshot.actionSequence + 1;
  return {
    ...snapshot, players, ...bars(players), totalDamage: snapshot.totalDamage + attackDamage,
    actionSequence: sequence, latestAction: action, latestActorId: attacker.id,
    combatEvents: [...snapshot.combatEvents, { sequence, playerId: attacker.id, targetId: target.id, faction: attacker.faction, action, damage: attackDamage, at: now }].slice(-64),
    feed: log(snapshot, attacker.displayName, (schedule ? 'tự động ' : '') + (action === 'SKILL' ? 'dùng kỹ năng' : 'tấn công') + ' phe ' + other(attacker.faction) + ' (' + attackDamage + ' HP).', 'attack', now),
  };
}
export function createInitialSnapshot(now = Date.now()): GameSnapshot {
  return {
    status: 'LOBBY', winner: null, round: 1, bossName: 'PHE ĐỎ', bossSubtitle: 'ĐẤU TRƯỜNG HAI PHE',
    bossHp: 0, bossMaxHp: 0, teamHp: 100, teamShield: 0, bossTeamHp: 100, bossTeamShield: 0,
    playerEnergy: 0, bossEnergy: 0, playerEnergyReadyAt: null, bossEnergyReadyAt: null,
    factionMembers: [], factionEffects: [], remainingSeconds: ROUND_SECONDS, players: [],
    feed: [feed('SYSTEM', 'Bình luận PLAYER/P hoặc BOSS/B để chọn phe.', 'system', now)],
    actionSequence: 0, latestAction: null, latestActorId: null, combatEvents: [], supportEvents: [], totalDamage: 0,
    lastTickAt: now, nextBossAttackAt: 0, bossAttackCount: 0, bossTargetCursor: 0,
  };
}
export function startBattle(snapshot: GameSnapshot, now = Date.now()) {
  if (snapshot.status !== 'LOBBY')
    return { snapshot, result: { accepted: false, code: 'INVALID_STATE' as const, message: 'Trận không ở trạng thái phòng chờ.' } };
  if (!alive(snapshot.players, 'PLAYER').length || !alive(snapshot.players, 'BOSS').length)
    return { snapshot, result: { accepted: false, code: 'NO_PLAYERS' as const, message: 'Mỗi phe cần ít nhất một chiến binh trước khi bắt đầu.' } };
  const indices: Record<Faction, number> = { PLAYER: 0, BOSS: 0 };
  const players = snapshot.players.map(p => {
    const index = indices[p.faction]++;
    return { ...p, nextAutoAttackAt: now + 900 + index % 12 * 170, nextAutoSkillAt: now + SKILL_DELAY + index % 12 * 170 };
  });
  return { snapshot: { ...snapshot, status: 'BATTLE' as const, winner: null, remainingSeconds: ROUND_SECONDS, players, lastTickAt: now, feed: log(snapshot, 'SYSTEM', 'Trận hai phe bắt đầu. Các chiến binh tự động giao tranh!', 'system', now) }, result: { accepted: true, code: 'ACCEPTED' as const, message: 'Bắt đầu giao tranh hai phe.' } };
}
export function resetBattle(snapshot: GameSnapshot, now = Date.now()): GameSnapshot {
  const players = snapshot.players.map(p => ({ ...p, hp: p.maxHp, shield: 0, damage: 0, healing: 0, support: 0, cooldowns: {}, nextAutoAttackAt: 0, nextAutoSkillAt: 0 }));
  const members: FactionMember[] = players.map(p => ({ id: p.id, displayName: p.displayName, faction: p.faction, contribution: 0, joinedAt: p.joinedAt }));
  return { ...snapshot, ...bars(players), players, factionMembers: members, winner: null, status: 'LOBBY',
    round: snapshot.round + 1, remainingSeconds: ROUND_SECONDS, playerEnergy: 0, bossEnergy: 0,
    playerEnergyReadyAt: null, bossEnergyReadyAt: null, factionEffects: [], combatEvents: [], supportEvents: [],
    totalDamage: 0, actionSequence: snapshot.actionSequence + 1, latestAction: null, latestActorId: null,
    lastTickAt: now, feed: log(snapshot, 'SYSTEM', 'Vòng mới. Hai đội đã hồi đầy HP.', 'system', now) };
}
export function applyPlayerAction(snapshot: GameSnapshot, request: GameCommandRequest, now = Date.now()): { snapshot: GameSnapshot; result: ActionResult } {
  const name = displayName(request.displayName), id = memberId(request.userId);
  const current = snapshot.factionMembers.find(m => m.id === id);
  if (request.action === 'JOIN' || request.action === 'JOIN_BOSS') {
    if (snapshot.status !== 'LOBBY' && snapshot.status !== 'BATTLE')
      return { snapshot, result: result(request, false, 'NOT_IN_BATTLE', 'Trận đã kết thúc, hãy đợi vòng mới.') };
    const faction: Faction = request.action === 'JOIN' ? 'PLAYER' : 'BOSS';
    if (current) return { snapshot, result: result(request, false, current.faction === faction ? 'ALREADY_JOINED' : 'FACTION_LOCKED', 'Bạn đã chọn phe ' + current.faction + ' cho vòng này.') };
    if (snapshot.factionMembers.length >= FACTION_MEMBER_LIMIT)
      return { snapshot, result: result(request, false, 'FACTION_LIMIT_REACHED', 'Đã đủ số thành viên.') };
    if (snapshot.players.length >= PLAYER_LIMIT)
      return { snapshot, result: result(request, false, 'PLAYER_LIMIT_REACHED', 'Đã đủ số chiến binh.') };
    const role = chooseRole(snapshot.players, faction);
    const player: ArenaPlayer = {
      id, displayName: name, faction, characterId: 'zoro', role, hp: MAX_HP, maxHp: MAX_HP,
      shield: 0, damage: 0, healing: 0, support: 0, joinedAt: now, color: ROLE_COLORS[role],
      cooldowns: {}, nextAutoAttackAt: snapshot.status === 'BATTLE' ? now + 900 : 0,
      nextAutoSkillAt: snapshot.status === 'BATTLE' ? now + SKILL_DELAY : 0,
    };
    const players = [...snapshot.players, player];
    const next = {
      ...snapshot, ...bars(players), players,
      factionMembers: [...snapshot.factionMembers, { id, displayName: name, faction, contribution: 0, joinedAt: now }],
      actionSequence: snapshot.actionSequence + 1, latestAction: request.action, latestActorId: id,
      feed: log(snapshot, name, 'gia nhập phe ' + faction + ' với Zoro (' + role + ').', 'join', now),
    };
    return { snapshot: next, result: result(request, true, 'ACCEPTED', 'Đã vào phe ' + faction + ' với chiến binh Zoro.') };
  }
  if (request.action === 'GIFT') {
    if (snapshot.status !== 'LOBBY' && snapshot.status !== 'BATTLE')
      return { snapshot, result: result(request, false, 'NOT_IN_BATTLE', 'Trận đã kết thúc.') };
    if (!current) return { snapshot, result: result(request, false, 'FACTION_REQUIRED', 'Bạn phải chọn phe trước.') };
    const player = current.faction === 'PLAYER';
    const playerEnergy = player ? Math.min(100, snapshot.playerEnergy + 20) : snapshot.playerEnergy;
    const bossEnergy = !player ? Math.min(100, snapshot.bossEnergy + 20) : snapshot.bossEnergy;
    const next = {
      ...snapshot, playerEnergy, bossEnergy,
      playerEnergyReadyAt: player && playerEnergy === 100 ? snapshot.playerEnergyReadyAt ?? now : snapshot.playerEnergyReadyAt,
      bossEnergyReadyAt: !player && bossEnergy === 100 ? snapshot.bossEnergyReadyAt ?? now : snapshot.bossEnergyReadyAt,
      factionMembers: snapshot.factionMembers.map(m => m.id === id ? { ...m, contribution: m.contribution + 20 } : m),
      actionSequence: snapshot.actionSequence + 1, latestAction: 'GIFT' as const, latestActorId: id,
      feed: log(snapshot, name, 'tiếp 20 Energy cho phe ' + current.faction + '.', 'gift', now),
    };
    return { snapshot: next, result: result(request, true, 'ACCEPTED', 'Đã cộng 20 Energy cho phe ' + current.faction + '.') };
  }
  if (snapshot.status !== 'BATTLE') return { snapshot, result: result(request, false, 'NOT_IN_BATTLE', 'Chưa có trận đấu đang diễn ra.') };
  const player = snapshot.players.find(p => p.id === id);
  if (!player) return { snapshot, result: result(request, false, 'NOT_JOINED', 'Cần chọn phe trước.') };
  if (player.hp <= 0) return { snapshot, result: result(request, false, 'PLAYER_DEFEATED', 'Nhân vật đã bị hạ.') };
  const cooldown = player.cooldowns[request.action] ?? 0;
  if (cooldown > now) return { snapshot, result: result(request, false, 'COOLDOWN', 'Đang hồi chiêu.', cooldown - now) };
  if (request.action === 'ATTACK' || request.action === 'SKILL') {
    const target = targetFor(snapshot, player.faction);
    if (!target) return { snapshot, result: result(request, false, 'NOT_JOINED', 'Phe đối diện không còn mục tiêu.') };
    const updated = commitHit(snapshot, player, target, request.action, request.action === 'SKILL' ? skillDamage(player.role) : normalDamage(player.role), now);
    return { snapshot: outcome(updated, now), result: result(request, true, 'ACCEPTED', 'Đã tấn công chiến binh phe đối diện.') };
  }
  if (request.action === 'HEAL') {
    const target = alive(snapshot.players, player.faction).filter(p => p.hp < p.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!target) return { snapshot, result: result(request, false, 'TEAM_FULL', 'Đồng đội đang đầy máu.') };
    const amount = Math.min(target.maxHp - target.hp, player.role === 'HEALER' ? 28 : 12);
    const players = snapshot.players.map(p => {
      if (p.id === player.id && p.id === target.id) return { ...p, hp: p.hp + amount, healing: p.healing + amount, cooldowns: { ...p.cooldowns, HEAL: now + ACTION_COOLDOWNS.HEAL! } };
      if (p.id === player.id) return { ...p, healing: p.healing + amount, cooldowns: { ...p.cooldowns, HEAL: now + ACTION_COOLDOWNS.HEAL! } };
      if (p.id === target.id) return { ...p, hp: p.hp + amount };
      return p;
    });
    const sequence = snapshot.actionSequence + 1;
    const next = { ...snapshot, ...bars(players), players, actionSequence: sequence, latestAction: 'HEAL' as const, latestActorId: id,
      supportEvents: [...snapshot.supportEvents, { sequence, playerId: id, targetId: target.id, faction: player.faction, action: 'HEAL' as const, amount, at: now }].slice(-64),
      feed: log(snapshot, name, 'hồi ' + amount + ' HP cho đồng đội ' + target.displayName + '.', 'heal', now) };
    return { snapshot: next, result: result(request, true, 'ACCEPTED', 'Đã hồi máu đồng đội.') };
  }
  if (request.action === 'DEFEND') {
    const amount = player.role === 'GUARDIAN' ? 30 : 15;
    const shieldGained = Math.max(0, Math.min(60, player.shield + amount) - player.shield);
    if (shieldGained === 0) return { snapshot, result: result(request, false, 'NO_SHIELD_NEEDED', 'Khiên đã đạt giới hạn.') };
    const players = snapshot.players.map(p => p.id === id ? { ...p, shield: p.shield + shieldGained, support: p.support + shieldGained, cooldowns: { ...p.cooldowns, DEFEND: now + ACTION_COOLDOWNS.DEFEND! } } : p);
    const sequence = snapshot.actionSequence + 1;
    const next = { ...snapshot, ...bars(players), players, actionSequence: sequence, latestAction: 'DEFEND' as const, latestActorId: id,
      supportEvents: [...snapshot.supportEvents, { sequence, playerId: id, targetId: id, faction: player.faction, action: 'DEFEND' as const, amount: shieldGained, at: now }].slice(-64),
      feed: log(snapshot, name, 'tạo ' + shieldGained + ' khiên phòng thủ.', 'defend', now) };
    return { snapshot: next, result: result(request, true, 'ACCEPTED', 'Đã phòng thủ.') };
  }
  return { snapshot, result: result(request, false, 'INVALID_ACTION', 'Lệnh không hợp lệ.') };
}
export function tickBattle(snapshot: GameSnapshot, now = Date.now()): GameSnapshot {
  if (snapshot.status !== 'BATTLE') return snapshot;
  const elapsed = Math.max(0, Math.floor((now - snapshot.lastTickAt) / 1000));
  let next: GameSnapshot = elapsed ? { ...snapshot, remainingSeconds: Math.max(0, snapshot.remainingSeconds - elapsed), lastTickAt: snapshot.lastTickAt + elapsed * 1000 } : snapshot;
  if (next.remainingSeconds <= 0) return outcome(next, now, true);

  // Resolve both sides' charged effects before testing the winner, avoiding first-side priority.
  const charged = [
    ...(next.playerEnergyReadyAt !== null && next.playerEnergy >= 100 ? [{ faction: 'PLAYER' as const, at: next.playerEnergyReadyAt }] : []),
    ...(next.bossEnergyReadyAt !== null && next.bossEnergy >= 100 ? [{ faction: 'BOSS' as const, at: next.bossEnergyReadyAt }] : []),
  ].sort((a, b) => a.at - b.at);
  for (const effect of charged) {
    const players = next.players.map(p => p.faction === effect.faction || p.hp === 0 ? p : hit(p, ULTIMATE_DAMAGE).target);
    const sequence = next.actionSequence + 1;
    next = {
      ...next, ...bars(players), players, actionSequence: sequence, latestAction: 'GIFT',
      factionEffects: [...next.factionEffects, { sequence, faction: effect.faction, action: 'ULTIMATE' as const, value: ULTIMATE_DAMAGE, at: now }].slice(-16),
      playerEnergy: effect.faction === 'PLAYER' ? 0 : next.playerEnergy,
      bossEnergy: effect.faction === 'BOSS' ? 0 : next.bossEnergy,
      playerEnergyReadyAt: effect.faction === 'PLAYER' ? null : next.playerEnergyReadyAt,
      bossEnergyReadyAt: effect.faction === 'BOSS' ? null : next.bossEnergyReadyAt,
      feed: log(next, 'PHE ' + effect.faction, 'kích hoạt Ultimate, gây ' + ULTIMATE_DAMAGE + ' sát thương lên từng địch còn sống.', 'faction', now),
    };
  }
  next = outcome(next, now);
  if (next.status !== 'BATTLE') return next;

  // Plan moves using a common pre-tick snapshot: both teams can act in the same tick.
  const planned = next.players.filter(p => p.hp > 0 && (p.nextAutoAttackAt <= now || p.nextAutoSkillAt <= now))
    .sort((a, b) => Math.min(a.nextAutoAttackAt, a.nextAutoSkillAt) - Math.min(b.nextAutoAttackAt, b.nextAutoSkillAt) || (a.faction < b.faction ? -1 : 1))
    .slice(0, MAX_AUTO_ACTIONS_PER_TICK);
  const actors = planned.map(p => {
    const skill = p.nextAutoSkillAt <= now;
    const targets = alive(next.players, other(p.faction));
    const target = targets.length ? targets[(next.actionSequence + planned.indexOf(p)) % targets.length] : undefined;
    return { actor: p, target, action: (skill ? 'SKILL' : 'ATTACK') as 'SKILL' | 'ATTACK', raw: skill ? skillDamage(p.role) : normalDamage(p.role) };
  }).filter((entry): entry is { actor: ArenaPlayer; target: ArenaPlayer; action: 'SKILL' | 'ATTACK'; raw: number } => !!entry.target);
  const working = new Map(next.players.map(p => [p.id, p]));
  for (const event of actors) {
    const actor = working.get(event.actor.id)!;
    const target = working.get(event.target.id)!;
    const updated = hit(target, event.raw);
    working.set(target.id, updated.target);
    working.set(actor.id, {
      ...actor, damage: actor.damage + updated.damage, cooldowns: { ...actor.cooldowns, [event.action]: now + ACTION_COOLDOWNS[event.action]! },
      nextAutoAttackAt: now + cadence(actor.role), nextAutoSkillAt: event.action === 'SKILL' ? now + ACTION_COOLDOWNS.SKILL! : actor.nextAutoSkillAt,
    });
    const sequence = next.actionSequence + 1;
    next = {
      ...next, actionSequence: sequence, totalDamage: next.totalDamage + updated.damage, latestAction: event.action, latestActorId: actor.id,
      combatEvents: [...next.combatEvents, { sequence, playerId: actor.id, targetId: target.id, faction: actor.faction, action: event.action, damage: updated.damage, at: now }].slice(-64),
      feed: log(next, actor.displayName, 'tự động ' + event.action + ' vào phe ' + other(actor.faction) + ' (' + updated.damage + ' HP).', 'attack', now),
    };
  }
  if (actors.length) {
    const players = next.players.map(p => working.get(p.id)!);
    next = { ...next, players, ...bars(players) };
  }
  return outcome(next, now);
}
