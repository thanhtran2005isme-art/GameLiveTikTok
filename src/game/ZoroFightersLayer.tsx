import type { GameSnapshot } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';
import ZoroFighter from './ZoroFighter';

export default function ZoroFightersLayer({ snapshot }: { snapshot: GameSnapshot }) {
  const visiblePlayers = snapshot.players.slice(0, MAX_VISIBLE_PLAYERS);
  const firstCenter = 50 - ((visiblePlayers.length - 1) * 5);

  return (
    <div className="zoro-fighters-layer" aria-label="Các chiến binh dùng chung model Zoro">
      {visiblePlayers.map((player, index) => (
        <ZoroFighter
          key={player.id + ':' + player.characterId}
          player={player}
          snapshot={snapshot}
          left={firstCenter + index * 10}
        />
      ))}
    </div>
  );
}
