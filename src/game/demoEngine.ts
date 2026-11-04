import type { ArenaPlayer, DemoAction, FeedItem, GameSnapshot, PlayerRole } from '../types';

const roles: PlayerRole[] = ['WARRIOR', 'HEALER', 'GUARDIAN'];
const colors: Record<PlayerRole, number> = {
  WARRIOR: 0xf0a34a,
  HEALER: 0x55d6b3,
  GUARDIAN: 0x78a6ff,
};

function feed(user: string, message: string, kind: FeedItem['kind']): FeedItem {
  return {
    id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    user,
    message,
    kind,
  };
}

export function createInitialSnapshot(): GameSnapshot {
  return {
    status: 'LOBBY', round: 1, bossName: 'AZRAEL', bossSubtitle: 'RỒNG HẮC ÁM',
    bossHp: 25000, bossMaxHp: 25000, teamHp: 72, teamShield: 0, teamEnergy: 18,
    remainingSeconds: 180, players: [],
    feed: [feed('SYSTEM', 'Phòng chiến đấu đã sẵn sàng. Nhấn BẮT ĐẦU TRẬN để mở cổng.', 'system')],
    actionSequence: 0, latestAction: null, totalDamage: 0,
  };
}

function pushFeed(snapshot: GameSnapshot, item: FeedItem): FeedItem[] {
  return [...snapshot.feed, item].slice(-8);
}

function safeId(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'viewer';
}

function getPlayer(snapshot: GameSnapshot, name: string): { players: ArenaPlayer[]; player: ArenaPlayer; created: boolean } {
  const displayName = name.trim().slice(0, 24) || 'Viewer';
  const id = safeId(displayName);
  const found = snapshot.players.find((player) => player.id === id);
  if (found) return { players: snapshot.players, player: found, created: false };

  const role = roles[snapshot.players.length % roles.length];
  const player: ArenaPlayer = {
    id, displayName, role, damage: 0, healing: 0, color: colors[role],
  };
  return { players: [...snapshot.players, player], player, created: true };
}

export function startBattle(snapshot: GameSnapshot): GameSnapshot {
  if (snapshot.status === 'BATTLE') return snapshot;
  return {
    ...snapshot,
    status: 'BATTLE',
    remainingSeconds: 180,
    feed: pushFeed(snapshot, feed('SYSTEM', 'Trận ' + snapshot.round + ' bắt đầu! Tất cả chiến binh, tấn công!', 'system')),
  };
}

export function resetBattle(snapshot: GameSnapshot): GameSnapshot {
  return {
    ...snapshot,
    status: 'LOBBY',
    round: snapshot.round + 1,
    bossHp: snapshot.bossMaxHp,
    teamHp: 72,
    teamShield: 0,
    teamEnergy: 18,
    remainingSeconds: 180,
    players: snapshot.players.map((player) => ({ ...player, damage: 0, healing: 0 })),
    totalDamage: 0,
    actionSequence: snapshot.actionSequence + 1,
    latestAction: null,
    feed: pushFeed(snapshot, feed('SYSTEM', 'Boss mới đã xuất hiện. Chuẩn bị cho trận ' + (snapshot.round + 1) + '.', 'system')),
  };
}

export function applyDemoAction(snapshot: GameSnapshot, action: DemoAction, rawName: string): GameSnapshot {
  const name = rawName.trim().slice(0, 24) || 'Viewer';
  const result = getPlayer(snapshot, name);
  const player = result.player;
  let next: GameSnapshot = { ...snapshot, players: result.players };

  if (action === 'JOIN') {
    if (!result.created) {
      return { ...next, feed: pushFeed(next, feed(name, 'đã có mặt trong đội chiến đấu.', 'system')) };
    }
    const roleName = player.role === 'WARRIOR' ? 'Chiến Binh' : player.role === 'HEALER' ? 'Trị Liệu' : 'Hộ Vệ';
    return {
      ...next,
      actionSequence: next.actionSequence + 1,
      latestAction: 'JOIN',
      feed: pushFeed(next, feed(name, 'đã tham gia với vai trò ' + roleName + '.', 'join')),
    };
  }

  if (action === 'ATTACK' || action === 'HEAL' || action === 'DEFEND') {
    if (snapshot.status !== 'BATTLE') {
      return { ...snapshot, feed: pushFeed(snapshot, feed(name, 'hãy chờ trận đấu bắt đầu rồi thử lại.', 'error')) };
    }
    if (!snapshot.players.some((item) => item.id === player.id)) {
      return { ...snapshot, feed: pushFeed(snapshot, feed(name, 'cần tham gia đội bằng JOIN trước.', 'error')) };
    }
  }

  if (action === 'ATTACK') {
    const amount = player.role === 'WARRIOR' ? 260 : player.role === 'GUARDIAN' ? 155 : 125;
    const dealt = Math.min(amount, next.bossHp);
    const hp = Math.max(0, next.bossHp - dealt);
    next = {
      ...next,
      players: next.players.map((item) => item.id === player.id ? { ...item, damage: item.damage + dealt } : item),
      bossHp: hp,
      totalDamage: next.totalDamage + dealt,
      status: hp === 0 ? 'VICTORY' : next.status,
      actionSequence: next.actionSequence + 1,
      latestAction: 'ATTACK',
      feed: pushFeed(next, feed(name, 'gây ' + dealt.toLocaleString('vi-VN') + ' sát thương lên Boss.', 'attack')),
    };
    if (hp === 0) next.feed = pushFeed(next, feed('SYSTEM', 'BOSS ĐÃ BỊ HẠ! Chiến thắng thuộc về toàn đội.', 'system'));
    return next;
  }

  if (action === 'HEAL') {
    const amount = player.role === 'HEALER' ? 18 : 10;
    return {
      ...next,
      teamHp: Math.min(100, next.teamHp + amount),
      players: next.players.map((item) => item.id === player.id ? { ...item, healing: item.healing + amount } : item),
      actionSequence: next.actionSequence + 1,
      latestAction: 'HEAL',
      feed: pushFeed(next, feed(name, 'hồi ' + amount + '% sinh lực cho đội.', 'heal')),
    };
  }

  if (action === 'DEFEND') {
    const amount = player.role === 'GUARDIAN' ? 20 : 12;
    return {
      ...next,
      teamShield: Math.min(100, next.teamShield + amount),
      actionSequence: next.actionSequence + 1,
      latestAction: 'DEFEND',
      feed: pushFeed(next, feed(name, 'tạo khiên bảo vệ toàn đội.', 'defend')),
    };
  }

  if (action === 'GIFT') {
    const dealt = snapshot.status === 'BATTLE' ? Math.min(1500, snapshot.bossHp) : 0;
    const hp = Math.max(0, snapshot.bossHp - dealt);
    next = {
      ...next,
      bossHp: hp,
      totalDamage: next.totalDamage + dealt,
      teamEnergy: Math.min(100, next.teamEnergy + 35),
      status: snapshot.status === 'BATTLE' && hp === 0 ? 'VICTORY' : snapshot.status,
      actionSequence: next.actionSequence + 1,
      latestAction: 'GIFT',
      feed: pushFeed(next, feed(name, snapshot.status === 'BATTLE' ? 'kích hoạt CỔ VŨ TOÀN ĐỘI! +' + dealt.toLocaleString('vi-VN') + ' sát thương.' : 'gửi hiệu ứng cổ vũ cho phòng chiến đấu.', 'gift')),
    };
    if (next.status === 'VICTORY') next.feed = pushFeed(next, feed('SYSTEM', 'BOSS ĐÃ BỊ HẠ! Chiến thắng thuộc về toàn đội.', 'system'));
    return next;
  }

  return snapshot;
}

export function tickBattle(snapshot: GameSnapshot): GameSnapshot {
  if (snapshot.status !== 'BATTLE') return snapshot;
  const remaining = Math.max(0, snapshot.remainingSeconds - 1);
  if (remaining === 0) {
    return {
      ...snapshot,
      remainingSeconds: 0,
      status: 'DEFEAT',
      feed: pushFeed(snapshot, feed('SYSTEM', 'Hết thời gian! Boss vẫn còn trụ vững.', 'error')),
    };
  }
  return { ...snapshot, remainingSeconds: remaining };
}

export function roleLabel(role: PlayerRole): string {
  if (role === 'WARRIOR') return 'Chiến Binh';
  if (role === 'HEALER') return 'Trị Liệu';
  return 'Hộ Vệ';
}