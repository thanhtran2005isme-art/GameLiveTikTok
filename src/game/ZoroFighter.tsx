import { useEffect, useRef, type CSSProperties } from 'react';
import type { ArenaPlayer, GameSnapshot } from '../types';
import { spine } from '../vendor/spine-player-3.8.js';
import '../vendor/spine-player-3.8.css';
import { getCharacterModel } from './characterModels';
import { getFighterHpState, getFighterVisualState } from './fighterPresentation';

interface ZoroFighterProps {
  player: ArenaPlayer;
  snapshot: GameSnapshot;
  position: CSSProperties;
  compact: boolean;
}

export default function ZoroFighter({ player, snapshot, position, compact }: ZoroFighterProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fighterRef = useRef<HTMLDivElement | null>(null);
  const spineRef = useRef<spine.SpinePlayer | null>(null);
  const previousSnapshotRef = useRef<GameSnapshot | null>(null);
  const latestPlayerRef = useRef(player);
  const latestSnapshotRef = useRef(snapshot);
  const lastCombatSequenceRef = useRef(0);
  const lastFactionSequenceRef = useRef(0);
  const returnTimerRef = useRef<number | undefined>(undefined);
  const hitTimerRef = useRef<number | undefined>(undefined);
  const triggerRef = useRef<(name: string, loop: boolean, returnToIdle: boolean) => void>(() => undefined);
  const model = getCharacterModel(player.characterId);
  latestPlayerRef.current = player;
  latestSnapshotRef.current = snapshot;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const trigger = (name: string, loop: boolean, returnToIdle: boolean) => {
      if (returnTimerRef.current !== undefined) window.clearTimeout(returnTimerRef.current);
      const active = spineRef.current;
      if (!active?.loaded) return;
      active.setAnimation(name, loop);
      if (returnToIdle && !loop) {
        const duration = active.animationState.getCurrent(0)?.animation.duration ?? 0.7;
        returnTimerRef.current = window.setTimeout(() => {
          if (disposed || !spineRef.current?.loaded) return;
          const state = getFighterVisualState(latestSnapshotRef.current, latestPlayerRef.current);
          // A delayed damage animation must never revive a dead fighter.
          if (state === 'READY' || state === 'FIGHTING') spineRef.current.setAnimation(model.idle, true);
        }, Math.max(360, duration * 1000 + 80));
      }
    };
    triggerRef.current = trigger;

    const instance = new spine.SpinePlayer(host, {
      jsonUrl: model.jsonUrl,
      atlasUrl: model.atlasUrl,
      animation: model.idle,
      alpha: true,
      backgroundColor: '#00000000',
      defaultMix: 0.1,
      showControls: false,
      // Fixed camera bounds stop different skills from snapping the character's apparent scale.
      // Hero_69.json source bounds: x=-272.61, y=-26.02, width=560.16, height=497.05.
      viewport: {
        x: -215, y: -28, width: 430, height: 515,
        padLeft: '0%', padRight: '0%', padTop: '0%', padBottom: '0%',
        transitionTime: 0.1,
      },
      success: (loaded) => {
        if (disposed) { loaded.stopRendering(); return; }
        spineRef.current = loaded;
        const state = getFighterVisualState(latestSnapshotRef.current, latestPlayerRef.current);
        const initial = state === 'DEAD' ? model.dead : state === 'WIN' ? model.win : model.idle;
        loaded.setAnimation(initial, initial === model.idle);
      },
      error: (failed, message) => {
        failed.stopRendering();
        if (disposed) return;
        host.dataset.error = 'true';
        console.error('[Zoro fighter Spine 3.8]', message);
      },
    });
    spineRef.current = instance;

    return () => {
      disposed = true;
      if (returnTimerRef.current !== undefined) window.clearTimeout(returnTimerRef.current);
      if (hitTimerRef.current !== undefined) window.clearTimeout(hitTimerRef.current);
      instance.stopRendering();
      spineRef.current = null;
      triggerRef.current = () => undefined;
      host.replaceChildren();
      delete host.dataset.error;
    };
  }, [model]);

  useEffect(() => {
    const previous = previousSnapshotRef.current;
    previousSnapshotRef.current = snapshot;
    const nextCombatEvents = snapshot.combatEvents.filter(event => event.sequence > lastCombatSequenceRef.current);
    lastCombatSequenceRef.current = Math.max(
      lastCombatSequenceRef.current, snapshot.combatEvents.at(-1)?.sequence ?? 0,
    );
    const nextFactionEffects = snapshot.factionEffects.filter(effect => effect.sequence > lastFactionSequenceRef.current);
    lastFactionSequenceRef.current = Math.max(
      lastFactionSequenceRef.current, snapshot.factionEffects.at(-1)?.sequence ?? 0,
    );
    if (!previous) return;

    const before = previous.players.find(p => p.id === player.id);
    const state = getFighterVisualState(snapshot, player);
    const previousState = before ? getFighterVisualState(previous, before) : null;
    if (snapshot.round !== previous.round) {
      triggerRef.current(state === 'DEAD' ? model.dead : model.idle, state !== 'DEAD', false);
      return;
    }

    // HP death takes priority over global match outcome.
    if (state === 'DEAD') {
      if (previousState !== 'DEAD') triggerRef.current(model.dead, false, false);
      return;
    }
    if (state === 'WIN' || state === 'LOST' || state === 'DRAW') {
      if (previousState !== state) {
        triggerRef.current(state === 'WIN' ? model.win : model.idle, state !== 'WIN', false);
      }
      return;
    }
    if (previousState === 'DEAD') {
      triggerRef.current(model.idle, true, false);
      return;
    }

    const wasHit = nextCombatEvents.some(event => event.targetId === player.id);
    const lostHp = before ? player.hp < before.hp : false;
    const lostShield = before ? player.shield < before.shield : false;
    if (wasHit || lostHp || lostShield) {
      const fighter = fighterRef.current;
      if (fighter) {
        fighter.classList.remove('is-hit');
        // Restart CSS keyframe when consecutive hits arrive in separate snapshots.
        void fighter.offsetWidth;
        fighter.classList.add('is-hit');
        if (hitTimerRef.current !== undefined) window.clearTimeout(hitTimerRef.current);
        hitTimerRef.current = window.setTimeout(() => fighter.classList.remove('is-hit'), 430);
      }
      triggerRef.current(model.damage, false, true);
      return;
    }
    if (nextFactionEffects.some(effect => effect.faction === player.faction)) {
      triggerRef.current(model.ultimate, false, true);
      return;
    }
    const attack = nextCombatEvents.filter(event => event.playerId === player.id).at(-1);
    if (attack) {
      triggerRef.current(attack.action === 'SKILL' ? model.roleSkills[player.role] : model.attack, false, true);
    }
  }, [snapshot, player.id, player.hp, player.shield, player.role, player.faction, model]);

  const hp = Math.max(0, player.hp);
  const maxHp = Math.max(1, player.maxHp);
  const hpPercent = Math.max(0, Math.min(100, hp / maxHp * 100));
  const state = getFighterVisualState(snapshot, player);
  const hpState = getFighterHpState(player);
  const stateLabel = state === 'DEAD' ? 'ĐÃ GỤC' : state === 'WIN' ? 'CHIẾN THẮNG' :
    state === 'LOST' ? 'THẤT BẠI' : state === 'DRAW' ? 'HÒA' : null;

  return (
    <div
      ref={fighterRef}
      className={[
        'zoro-fighter',
        'zoro-fighter-' + player.faction.toLowerCase(),
        'zoro-fighter-hp-' + hpState,
        'zoro-fighter-state-' + state.toLowerCase(),
        compact ? 'zoro-fighter-compact' : '',
      ].filter(Boolean).join(' ')}
      style={position}
      role="group"
      aria-label={player.displayName + ' phe ' + player.faction + ', ' + hp + '/' + maxHp + ' HP'}
    >
      <div className="zoro-fighter-hud">
        <div className="zoro-fighter-header">
          <strong className="zoro-fighter-name" title={player.displayName}>{player.displayName}</strong>
          <b className="zoro-fighter-hp-value">{hp}/{maxHp}</b>
        </div>
        <div
          className="zoro-fighter-hp"
          role="progressbar"
          aria-label={'Sinh lực ' + player.displayName}
          aria-valuenow={hp}
          aria-valuemin={0}
          aria-valuemax={maxHp}
        ><i style={{ width: hpPercent + '%' }} /></div>
        <div className="zoro-fighter-details">
          <span>{player.role === 'WARRIOR' ? 'CHIẾN BINH' : player.role === 'HEALER' ? 'TRỊ LIỆU' : 'HỘ VỆ'}</span>
          {player.shield > 0 && <span className="zoro-fighter-shield">🛡 {player.shield}</span>}
        </div>
      </div>
      <div ref={hostRef} className="zoro-fighter-player" aria-hidden="true" />
      {stateLabel && <div className="zoro-fighter-state-tag">{stateLabel}</div>}
    </div>
  );
}
