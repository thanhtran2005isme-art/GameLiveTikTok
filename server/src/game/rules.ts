import type {
  ActionResult,
  ArenaPlayer,
  GameAction,
  GameCommandRequest,
  GameSnapshot,
  PlayerRole,
} from '../../../shared/types.js';

const PLAYER_LIMIT = 2500;
const MATCH_DURATION_SECONDS = 180;
const BOSS_ATTACK_INTERVAL_MS = 5_000;
const BOSS_ATTACK_DAMAGE = 22;
const BOSS_NOVA_DAMAGE = 15;
const PLAYER_MAX_HP = 100;
const PLAYER_COLORS: Record<PlayerRole, number> = {
  WARRIOR: 0xf0a34a,
  HEALER: 0x55d6b3,
  GUARDIAN: 0x78a6ff,
};

const ACTION_COOLDOWNS: Partial<Record<GameAction, number>> = {
  ATTACK: 1_200,
  SKILL: 8_000,
  HEAL: 4_500,
  DEFEND: 4_000,
};

function makeFeed(user: string, message: string, kind: GameSnapshot['feed'][number]['kind'], now: number) {
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 9)}`,
    time: new Date(now).toLocaleTimeString('vi-VN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }),
    user,
    message,
    kind,
  };
}

function appendFeed(snapshot: GameSnapshot, item: GameSnapshot['feed'][number]): GameSnapshot['feed'] {
  return [...snapshot.feed, item].slice(-30);
}

function normalizePlayerId(userId: string, displayName: string): string {
  const source = userId.trim() || displayName;
  return source.normalize('NFKC').toLocaleLowerCase().slice(0, 128);
}

function normalizeDisplayName(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24) || 'Viewer';
}

function chooseRole(players: ArenaPlayer[]): PlayerRole {
  const counts: Record<PlayerRole, number> = { WARRIOR: 0, HEALER: 0, GUARDIAN: 0 };
  for (const player of players) counts[player.role] += 1;
  return (Object.keys(counts) as PlayerRole[]).sort((a, b) => counts[a] - counts[b])[0];
}

function updateTeamBars(players: ArenaPlayer[]): Pick<GameSnapshot, 'teamHp' | 'teamShield'> {
  if (players.length === 0) return { teamHp: 100, teamShield: 0 };
  const totalMaxHp = players.reduce((sum, player) => sum + player.maxHp, 0);
  const totalHp = players.reduce((sum, player) => sum + player.hp, 0);
  const averageShield = players.reduce((sum, player) => sum + player.shield, 0) / players.length;
  return {
    teamHp: Math.round((totalHp / totalMaxHp) * 100),
    teamShield: Math.min(100, Math.round(averageShield)),
  };
}

function makeResult(
  request: GameCommandRequest,
  accepted: boolean,
  code: ActionResult['code'],
  message: string,
  retryAfterMs?: number,
): ActionResult {
  return {
    eventId: request.eventId,
    accepted,
    code,
    message,
    action: request.action,
    ...(retryAfterMs && retryAfterMs > 0 ? { retryAfterMs } : {}),
  };
}

export function createInitialSnapshot(now = Date.now()): GameSnapshot {
  return {
    status: 'LOBBY',
    round: 1,
    bossName: 'AZRAEL',
    bossSubtitle: 'RỒNG HẮC ÁM',
    bossHp: 25_000,
    bossMaxHp: 25_000,
    teamHp: 100,
    teamShield: 0,
    teamEnergy: 0,
    remainingSeconds: MATCH_DURATION_SECONDS,
    players: [],
    feed: [makeFeed('SYSTEM', 'Phòng chiến đấu đã sẵn sàng. Bình luận JOIN để tập hợp chiến binh.', 'system', now)],
    actionSequence: 0,
    latestAction: null,
    totalDamage: 0,
    lastTickAt: now,
    nextBossAttackAt: now + BOSS_ATTACK_INTERVAL_MS,
    bossAttackCount: 0,
    bossTargetCursor: 0,
  };
}

export function startBattle(snapshot: GameSnapshot, now = Date.now()): { snapshot: GameSnapshot; result: { accepted: boolean; code: 'ACCEPTED' | 'INVALID_STATE' | 'NO_PLAYERS'; message: string } } {
  if (snapshot.status !== 'LOBBY') {
    return { snapshot, result: { accepted: false, code: 'INVALID_STATE', message: 'Chỉ có thể bắt đầu trận từ phòng chờ.' } };
  }
  if (snapshot.players.length === 0) {
    return { snapshot, result: { accepted: false, code: 'NO_PLAYERS', message: 'Cần ít nhất một chiến binh JOIN trước khi bắt đầu.' } };
  }
  const next: GameSnapshot = {
    ...snapshot,
    status: 'BATTLE',
    remainingSeconds: MATCH_DURATION_SECONDS,
    lastTickAt: now,
    nextBossAttackAt: now + BOSS_ATTACK_INTERVAL_MS,
    feed: appendFeed(snapshot, makeFeed('SYSTEM', `Trận ${snapshot.round} bắt đầu! Boss Azrael đã xuất hiện.`, 'system', now)),
  };
  return { snapshot: next, result: { accepted: true, code: 'ACCEPTED', message: 'Trận đấu đã bắt đầu.' } };
}

export function resetBattle(snapshot: GameSnapshot, now = Date.now()): GameSnapshot {
  const players = snapshot.players.map((player) => ({
    ...player,
    hp: player.maxHp,
    shield: 0,
    damage: 0,
    healing: 0,
    support: 0,
    cooldowns: {},
  }));
  const bars = updateTeamBars(players);
  return {
    ...snapshot,
    status: 'LOBBY',
    round: snapshot.round + 1,
    bossHp: snapshot.bossMaxHp,
    teamHp: bars.teamHp,
    teamShield: 0,
    teamEnergy: 0,
    remainingSeconds: MATCH_DURATION_SECONDS,
    players,
    totalDamage: 0,
    actionSequence: snapshot.actionSequence + 1,
    latestAction: null,
    lastTickAt: now,
    nextBossAttackAt: now + BOSS_ATTACK_INTERVAL_MS,
    bossAttackCount: 0,
    bossTargetCursor: 0,
    feed: appendFeed(snapshot, makeFeed('SYSTEM', `Boss mới đã xuất hiện. Chuẩn bị cho trận ${snapshot.round + 1}.`, 'system', now)),
  };
}

export function applyPlayerAction(
  snapshot: GameSnapshot,
  request: GameCommandRequest,
  now = Date.now(),
): { snapshot: GameSnapshot; result: ActionResult } {
  const displayName = normalizeDisplayName(request.displayName);
  const playerId = normalizePlayerId(request.userId, displayName);

  if (request.action === 'JOIN') {
    if (snapshot.status !== 'LOBBY' && snapshot.status !== 'BATTLE') {
      return { snapshot, result: makeResult(request, false, 'NOT_IN_BATTLE', 'Trận đã kết thúc. Hãy chờ vòng tiếp theo.') };
    }
    const existing = snapshot.players.find((player) => player.id === playerId);
    if (existing) {
      return { snapshot, result: makeResult(request, false, 'ALREADY_JOINED', 'Bạn đã ở trong đội chiến đấu.') };
    }
    if (snapshot.players.length >= PLAYER_LIMIT) {
      return { snapshot, result: makeResult(request, false, 'PLAYER_LIMIT_REACHED', 'Phòng đã đạt giới hạn chiến binh.') };
    }
    const role = chooseRole(snapshot.players);
    const player: ArenaPlayer = {
      id: playerId,
      displayName,
      role,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      shield: 0,
      damage: 0,
      healing: 0,
      support: 0,
      joinedAt: now,
      color: PLAYER_COLORS[role],
      cooldowns: {},
    };
    const players = [...snapshot.players, player];
    const bars = updateTeamBars(players);
    const roleLabel = role === 'WARRIOR' ? 'Chiến Binh' : role === 'HEALER' ? 'Trị Liệu' : 'Hộ Vệ';
    const next = {
      ...snapshot,
      players,
      ...bars,
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'JOIN' as const,
      feed: appendFeed(snapshot, makeFeed(displayName, `đã tham gia với vai trò ${roleLabel}.`, 'join', now)),
    };
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', 'Đã tham gia đội chiến đấu.') };
  }

  if (request.action === 'GIFT') {
    const next = {
      ...snapshot,
      teamEnergy: Math.min(100, snapshot.teamEnergy + 20),
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'GIFT' as const,
      feed: appendFeed(snapshot, makeFeed(displayName, 'đã gửi hiệu ứng cổ vũ toàn đội!', 'gift', now)),
    };
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', 'Đã ghi nhận hiệu ứng cổ vũ demo.') };
  }

  if (snapshot.status !== 'BATTLE') {
    return { snapshot, result: makeResult(request, false, 'NOT_IN_BATTLE', 'Hiện không có trận đấu đang diễn ra.') };
  }

  const player = snapshot.players.find((item) => item.id === playerId);
  if (!player) {
    return { snapshot, result: makeResult(request, false, 'NOT_JOINED', 'Bạn cần bình luận JOIN trước.') };
  }
  if (player.hp <= 0) {
    return { snapshot, result: makeResult(request, false, 'PLAYER_DEFEATED', 'Chiến binh đã bị hạ. Hãy chờ vòng tiếp theo.') };
  }

  const cooldownMs = ACTION_COOLDOWNS[request.action] ?? 0;
  const cooldownUntil = player.cooldowns[request.action] ?? 0;
  if (cooldownUntil > now) {
    return {
      snapshot,
      result: makeResult(request, false, 'COOLDOWN', 'Hành động đang hồi chiêu.', cooldownUntil - now),
    };
  }

  const setCooldown = (updated: ArenaPlayer, action: GameAction): ArenaPlayer => ({
    ...updated,
    cooldowns: { ...updated.cooldowns, [action]: now + cooldownMs },
  });

  if (request.action === 'ATTACK') {
    const baseDamage = player.role === 'WARRIOR' ? 260 : player.role === 'GUARDIAN' ? 190 : 150;
    const dealt = Math.min(baseDamage, snapshot.bossHp);
    const bossHp = Math.max(0, snapshot.bossHp - dealt);
    const players = snapshot.players.map((item) => item.id === playerId
      ? setCooldown({ ...item, damage: item.damage + dealt }, 'ATTACK')
      : item);
    const bars = updateTeamBars(players);
    const next: GameSnapshot = {
      ...snapshot,
      players,
      ...bars,
      bossHp,
      totalDamage: snapshot.totalDamage + dealt,
      status: bossHp === 0 ? 'VICTORY' : snapshot.status,
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'ATTACK',
      feed: appendFeed(snapshot, makeFeed(displayName, `gây ${dealt.toLocaleString('vi-VN')} sát thương lên Boss.`, 'attack', now)),
    };
    if (bossHp === 0) {
      next.feed = appendFeed(next, makeFeed('SYSTEM', 'BOSS ĐÃ BỊ HẠ! Chiến thắng thuộc về toàn đội.', 'system', now));
    }
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', `Gây ${dealt} sát thương.`) };
  }

  if (request.action === 'SKILL') {
    const skill = player.role === 'WARRIOR'
      ? { name: 'LONG TRẢM', damage: 1_100 }
      : player.role === 'GUARDIAN'
        ? { name: 'ĐỊA CHẤN', damage: 900 }
        : { name: 'THÁNH QUANG', damage: 780 };
    const dealt = Math.min(skill.damage, snapshot.bossHp);
    const bossHp = Math.max(0, snapshot.bossHp - dealt);
    const players = snapshot.players.map((item) => item.id === playerId
      ? setCooldown({ ...item, damage: item.damage + dealt }, 'SKILL')
      : item);
    const next: GameSnapshot = {
      ...snapshot,
      players,
      bossHp,
      totalDamage: snapshot.totalDamage + dealt,
      status: bossHp === 0 ? 'VICTORY' : snapshot.status,
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'SKILL',
      feed: appendFeed(snapshot, makeFeed(displayName, `kích hoạt ${skill.name}, gây ${dealt.toLocaleString('vi-VN')} sát thương lên Boss.`, 'attack', now)),
    };
    if (bossHp === 0) {
      next.feed = appendFeed(next, makeFeed('SYSTEM', 'BOSS ĐÃ BỊ HẠ! Chiến thắng thuộc về toàn đội.', 'system', now));
    }
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', `${skill.name} gây ${dealt} sát thương.`) };
  }

  if (request.action === 'HEAL') {
    const target = [...snapshot.players]
      .filter((candidate) => candidate.hp > 0 && candidate.hp < candidate.maxHp)
      .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (!target) {
      return { snapshot, result: makeResult(request, false, 'TEAM_FULL', 'Cả đội đang đầy máu.') };
    }
    const healAmount = player.role === 'HEALER' ? 28 : 12;
    const restored = Math.min(healAmount, target.maxHp - target.hp);
    const players = snapshot.players.map((item) => {
      if (item.id === target.id && item.id === playerId) {
        return setCooldown({ ...item, hp: item.hp + restored, healing: item.healing + restored }, 'HEAL');
      }
      if (item.id === target.id) return { ...item, hp: item.hp + restored };
      if (item.id === playerId) return setCooldown({ ...item, healing: item.healing + restored }, 'HEAL');
      return item;
    });
    const bars = updateTeamBars(players);
    const next: GameSnapshot = {
      ...snapshot,
      players,
      ...bars,
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'HEAL',
      feed: appendFeed(snapshot, makeFeed(displayName, `hồi ${restored} HP cho ${target.displayName}.`, 'heal', now)),
    };
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', `Đã hồi ${restored} HP cho ${target.displayName}.`) };
  }

  if (request.action === 'DEFEND') {
    const shieldGain = player.role === 'GUARDIAN' ? 30 : 15;
    const players = snapshot.players.map((item) => item.id === playerId
      ? setCooldown({ ...item, shield: Math.min(60, item.shield + shieldGain), support: item.support + shieldGain }, 'DEFEND')
      : item);
    const bars = updateTeamBars(players);
    const next: GameSnapshot = {
      ...snapshot,
      players,
      ...bars,
      actionSequence: snapshot.actionSequence + 1,
      latestAction: 'DEFEND',
      feed: appendFeed(snapshot, makeFeed(displayName, `tạo thêm ${shieldGain} điểm khiên bảo vệ.`, 'defend', now)),
    };
    return { snapshot: next, result: makeResult(request, true, 'ACCEPTED', 'Đã tạo khiên bảo vệ.') };
  }

  return { snapshot, result: makeResult(request, false, 'INVALID_ACTION', 'Loại hành động không hợp lệ.') };
}

export function tickBattle(snapshot: GameSnapshot, now = Date.now()): GameSnapshot {
  if (snapshot.status !== 'BATTLE') return snapshot;
  const elapsedSeconds = Math.floor((now - snapshot.lastTickAt) / 1_000);
  if (elapsedSeconds <= 0) return snapshot;

  let next: GameSnapshot = {
    ...snapshot,
    lastTickAt: snapshot.lastTickAt + elapsedSeconds * 1_000,
    remainingSeconds: Math.max(0, snapshot.remainingSeconds - elapsedSeconds),
  };

  if (next.remainingSeconds === 0) {
    next.status = 'DEFEAT';
    next.feed = appendFeed(next, makeFeed('SYSTEM', 'Hết thời gian! Boss vẫn còn trụ vững.', 'error', now));
    return next;
  }

  if (now >= next.nextBossAttackAt) {
    const living = next.players.filter((player) => player.hp > 0);
    if (living.length > 0) {
      const attackNumber = next.bossAttackCount + 1;
      const isNova = attackNumber % 3 === 0;
      let affectedNames: string[] = [];

      const players = next.players.map((player) => {
        if (player.hp <= 0) return player;
        if (!isNova && player.id !== living[next.bossTargetCursor % living.length].id) return player;

        const rawDamage = isNova ? BOSS_NOVA_DAMAGE : BOSS_ATTACK_DAMAGE;
        const absorbed = Math.min(player.shield, rawDamage);
        const hpDamage = rawDamage - absorbed;
        affectedNames.push(player.displayName);
        return {
          ...player,
          shield: player.shield - absorbed,
          hp: Math.max(0, player.hp - hpDamage),
        };
      });

      const bars = updateTeamBars(players);
      const description = isNova
        ? `kích hoạt HẮC ÁM NOVA, tấn công ${affectedNames.length} chiến binh (${BOSS_NOVA_DAMAGE} sát thương mỗi người trước khi trừ khiên).`
        : `tấn công ${affectedNames[0]}, gây ${BOSS_ATTACK_DAMAGE} sát thương trước khi trừ khiên.`;

      next = {
        ...next,
        players,
        ...bars,
        bossAttackCount: attackNumber,
        bossTargetCursor: next.bossTargetCursor + 1,
        nextBossAttackAt: now + BOSS_ATTACK_INTERVAL_MS,
        actionSequence: next.actionSequence + 1,
        latestAction: null,
        feed: appendFeed(next, makeFeed(next.bossName, description, 'boss', now)),
      };

      if (players.every((player) => player.hp <= 0)) {
        next.status = 'DEFEAT';
        next.feed = appendFeed(next, makeFeed('SYSTEM', 'TOÀN ĐỘI ĐÃ GỤC NGÃ! Trận đấu kết thúc.', 'error', now));
      }
    } else {
      next.nextBossAttackAt = now + BOSS_ATTACK_INTERVAL_MS;
    }
  }

  return next;
}
