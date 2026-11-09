import type { GameSnapshot } from '../types';
import { ARENA_HEIGHT, ARENA_WIDTH, getFighterSlots } from './fighterLayout';
import ZoroFighter from './ZoroFighter';

export default function ZoroFightersLayer({ snapshot }: { snapshot: GameSnapshot }) {
  const fighters = new Map(snapshot.players.map(player => [player.id, player]));
  return (
    <div className="zoro-fighters-layer" aria-label="Hai đội Zoro đối kháng, HP riêng cho mỗi chiến binh">
      {getFighterSlots(snapshot).map(slot => {
        const player = fighters.get(slot.id);
        if (!player) return null;
        return (
          <ZoroFighter
            key={player.id + ':' + player.characterId}
            player={player}
            snapshot={snapshot}
            position={{
              left: slot.x / ARENA_WIDTH * 100 + '%',
              bottom: (ARENA_HEIGHT - slot.feetY) / ARENA_HEIGHT * 100 + '%',
              width: slot.width / ARENA_WIDTH * 100 + '%',
              height: slot.height / ARENA_HEIGHT * 100 + '%',
            }}
            compact={slot.count >= 5}
          />
        );
      })}
    </div>
  );
}
