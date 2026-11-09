import { useEffect, useRef } from 'react';
import type { ArenaPlayer, GameSnapshot } from '../types';
import { spine } from '../vendor/spine-player-3.8.js';
import '../vendor/spine-player-3.8.css';
import { getCharacterModel } from './characterModels';

interface ZoroFighterProps {
  player: ArenaPlayer;
  snapshot: GameSnapshot;
  left: number;
}

export default function ZoroFighter({ player, snapshot, left }: ZoroFighterProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<spine.SpinePlayer | null>(null);
  const previousSnapshotRef = useRef<GameSnapshot | null>(null);
  const lastCombatSequenceRef = useRef(0);
  const lastFactionSequenceRef = useRef(0);
  const returnTimerRef = useRef<number | undefined>(undefined);
  const triggerRef = useRef<(name: string, loop: boolean, returnToIdle: boolean) => void>(() => undefined);
  const model = getCharacterModel(player.characterId);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const trigger = (name: string, loop: boolean, returnToIdle: boolean) => {
      const activePlayer = playerRef.current;
      if (returnTimerRef.current !== undefined) window.clearTimeout(returnTimerRef.current);
      if (!activePlayer?.loaded) return;
      activePlayer.setAnimation(name, loop);
      if (!loop && returnToIdle) {
        const duration = activePlayer.animationState.getCurrent(0)?.animation.duration ?? 0.8;
        returnTimerRef.current = window.setTimeout(() => {
          if (!disposed && playerRef.current?.loaded) playerRef.current.setAnimation(model.idle, true);
        }, Math.max(350, duration * 1000 + 80));
      }
    };
    triggerRef.current = trigger;

    const instance = new spine.SpinePlayer(host, {
      jsonUrl: model.jsonUrl,
      atlasUrl: model.atlasUrl,
      animation: model.idle,
      alpha: true,
      backgroundColor: '#00000000',
      defaultMix: 0.12,
      showControls: false,
      success: (loadedPlayer) => {
        if (disposed) {
          loadedPlayer.stopRendering();
          return;
        }
        playerRef.current = loadedPlayer;
        loadedPlayer.setAnimation(model.idle, true);
      },
      error: (failedPlayer, message) => {
        failedPlayer.stopRendering();
        if (disposed) return;
        host.dataset.error = 'true';
        console.error('[Zoro fighter Spine 3.8]', message);
      },
    });
    playerRef.current = instance;

    return () => {
      disposed = true;
      if (returnTimerRef.current !== undefined) window.clearTimeout(returnTimerRef.current);
      instance.stopRendering();
      playerRef.current = null;
      triggerRef.current = () => undefined;
      host.replaceChildren();
      delete host.dataset.error;
    };
  }, [model]);

  useEffect(() => {
    const previous = previousSnapshotRef.current;
    previousSnapshotRef.current = snapshot;
    if (!previous) {
      lastCombatSequenceRef.current = snapshot.combatEvents.at(-1)?.sequence ?? 0;
      lastFactionSequenceRef.current = snapshot.factionEffects.at(-1)?.sequence ?? 0;
      return;
    }

    if (snapshot.status === 'VICTORY' && previous.status !== 'VICTORY') {
      triggerRef.current(model.win, false, false);
      return;
    }
    if (snapshot.status === 'DEFEAT' && previous.status !== 'DEFEAT') {
      triggerRef.current(model.dead, false, false);
      return;
    }
    if (snapshot.status === 'LOBBY' && previous.status !== 'LOBBY') {
      triggerRef.current(model.idle, true, false);
      return;
    }

    const latestFactionEffect = snapshot.factionEffects
      .filter((effect) => effect.sequence > lastFactionSequenceRef.current)
      .at(-1);
    const latestFactionSequence = snapshot.factionEffects.at(-1)?.sequence ?? lastFactionSequenceRef.current;
    lastFactionSequenceRef.current = Math.max(lastFactionSequenceRef.current, latestFactionSequence);
    if (latestFactionEffect && latestFactionEffect.faction === player.faction) {
      triggerRef.current(model.ultimate, false, true);
      return;
    }

    const previousPlayer = previous.players.find((item) => item.id === player.id);
    const currentPlayer = snapshot.players.find((item) => item.id === player.id);
    if (previousPlayer && currentPlayer && currentPlayer.hp <= 0 && previousPlayer.hp > 0) {
      triggerRef.current(model.dead, false, false);
      return;
    }
    if (previousPlayer && currentPlayer && currentPlayer.hp > previousPlayer.hp && previousPlayer.hp <= 0) {
      triggerRef.current(model.idle, true, false);
      return;
    }
    if (previousPlayer && currentPlayer && currentPlayer.hp < previousPlayer.hp) {
      triggerRef.current(model.damage, false, true);
      return;
    }

    const latestCombatEvent = snapshot.combatEvents
      .filter((event) => event.sequence > lastCombatSequenceRef.current && event.playerId === player.id)
      .at(-1);
    const latestCombatSequence = snapshot.combatEvents.at(-1)?.sequence ?? lastCombatSequenceRef.current;
    lastCombatSequenceRef.current = Math.max(lastCombatSequenceRef.current, latestCombatSequence);
    if (latestCombatEvent) {
      const animation = latestCombatEvent.action === 'SKILL' ? model.roleSkills[player.role] : model.attack;
      triggerRef.current(animation, false, true);
    }
  }, [snapshot, player.id, player.hp, player.role, model]);

  const hpPercent = player.maxHp > 0 ? Math.max(0, Math.min(100, player.hp / player.maxHp * 100)) : 0;

  return (
    <div className={'zoro-fighter zoro-fighter-' + player.faction.toLowerCase()} style={{ left: left + '%' }} aria-hidden="true">
      <div ref={hostRef} className="zoro-fighter-player" />
      <div className="zoro-fighter-meta">
        <strong className="zoro-fighter-name">{player.displayName}</strong>
        <span className="zoro-fighter-role">{player.faction} · {player.role}</span>
        <div className="zoro-fighter-hp"><i style={{ width: hpPercent + '%' }} /></div>
      </div>
    </div>
  );
}
