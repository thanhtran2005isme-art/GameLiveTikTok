import type { Faction, GameSnapshot } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';
import ZoroFighter from './ZoroFighter';

export default function ZoroFightersLayer({ snapshot }: { snapshot: GameSnapshot }) {
  const getTeam = (faction: Faction) => snapshot.players.filter(p => p.faction === faction).slice(0, MAX_VISIBLE_PLAYERS);
  return (
    <div className="zoro-fighters-layer" aria-label="Hai phe Zoro đối kháng">
      {getTeam('PLAYER').map((player, index) =>
        <ZoroFighter key={player.id + ':' + player.characterId} player={player} snapshot={snapshot} left={8 + index * 7.1} />)}
      {getTeam('BOSS').map((player, index) =>
        <ZoroFighter key={player.id + ':' + player.characterId} player={player} snapshot={snapshot} left={57 + index * 7.1} />)}
    </div>
  );
}
