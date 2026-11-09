import { useEffect, useRef, type CSSProperties } from 'react';
import type { ArenaPlayer, GameSnapshot } from '../types';
import { spine } from '../vendor/spine-player-3.8.js';
import '../vendor/spine-player-3.8.css';
import { getCharacterModel } from './characterModels';
import { getFighterHpState, getFighterVisualState } from './fighterPresentation';
import {
  getAnimationCursors, getPendingFighterAnimations,
  type AnimationCursors, type FighterAnimationEvent, type FighterAnimationKind,
} from './fighterAnimationEvents';

interface ZoroFighterProps {
  player: ArenaPlayer;
  snapshot: GameSnapshot;
  position: CSSProperties;
  compact: boolean;
}

const MAX_ANIMATION_QUEUE = 16;

export default function ZoroFighter({ player, snapshot, position, compact }: ZoroFighterProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fighterRef = useRef<HTMLDivElement | null>(null);
  const spineRef = useRef<spine.SpinePlayer | null>(null);
  const previousSnapshotRef = useRef<GameSnapshot | null>(null);
  const latestPlayerRef = useRef(player);
  const latestSnapshotRef = useRef(snapshot);
  const cursorsRef = useRef<AnimationCursors>(getAnimationCursors(snapshot));
  const queueRef = useRef<FighterAnimationEvent[]>([]);
  const animationTimerRef = useRef<number | undefined>(undefined);
  const hitTimerRef = useRef<number | undefined>(undefined);
  const effectTimerRef = useRef<number | undefined>(undefined);
  const processingRef = useRef(false);
  const processQueueRef = useRef<() => void>(() => undefined);
  const model = getCharacterModel(player.characterId);
  latestPlayerRef.current = player;
  latestSnapshotRef.current = snapshot;

  const flash = (kind: FighterAnimationKind) => {
    const container = fighterRef.current;
    if (!container) return;
    const cls = kind === 'DAMAGE' || kind === 'ULTIMATE_HIT' ? 'is-hit' :
      kind === 'HEALED' || kind === 'HEAL' ? 'is-healed' :
      kind === 'DEFEND' ? 'is-shielded' : kind === 'SKILL' || kind === 'ULTIMATE' ? 'is-attacking' : '';
    if (!cls) return;
    container.classList.remove('is-hit','is-healed','is-shielded','is-attacking');
    void container.offsetWidth;
    container.classList.add(cls);
    if (hitTimerRef.current !== undefined) window.clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => container.classList.remove(cls), 520);
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    const stopTimer = () => {
      if (animationTimerRef.current !== undefined) window.clearTimeout(animationTimerRef.current);
      animationTimerRef.current = undefined;
    };
    const animationName = (kind: FighterAnimationKind, role: ArenaPlayer['role']): string => {
      switch (kind) {
        case 'ATTACK': return model.attack;
        case 'SKILL': return model.roleSkills[role];
        case 'DAMAGE': case 'ULTIMATE_HIT': return model.damage;
        case 'HEAL': return model.roleSkills.HEALER;
        case 'DEFEND': return model.roleSkills.GUARDIAN;
        case 'ULTIMATE': return model.ultimate;
        case 'HEALED': return model.idle;
      }
    };
    const processQueue = () => {
      if (disposed || processingRef.current) return;
      const state = getFighterVisualState(latestSnapshotRef.current, latestPlayerRef.current);
      if (state !== 'FIGHTING') return;
      const active = spineRef.current;
      if (!active?.loaded) return;
      const item = queueRef.current.shift();
      if (!item) {
        active.setAnimation(model.idle, true);
        return;
      }
      processingRef.current = true;
      const clip = animationName(item.kind, latestPlayerRef.current.role);
      if (item.kind === 'HEALED') {
        // The receiver flashes green; do not replace their own combat animation.
        flash(item.kind);
      } else {
        active.setAnimation(clip, false);
        flash(item.kind);
      }
      const duration = item.kind === 'HEALED' ? 360 :
        (active.animationState.getCurrent(0)?.animation.duration ?? 0.65) * 1000;
      // Keep events ordered and bounded; no old hit can override death/victory.
      animationTimerRef.current = window.setTimeout(() => {
        if (disposed) return;
        processingRef.current = false;
        processQueue();
      }, Math.max(340, Math.min(1400, duration + 40)));
    };
    processQueueRef.current = processQueue;

    const instance = new spine.SpinePlayer(host, {
      jsonUrl: model.jsonUrl,
      atlasUrl: model.atlasUrl,
      animation: model.idle,
      alpha: true,
      backgroundColor: '#00000000',
      defaultMix: 0.1,
      showControls: false,
      viewport: {
        x: -215, y: -28, width: 430, height: 515,
        padLeft: '0%', padRight: '0%', padTop: '0%', padBottom: '0%',
        transitionTime: 0.1,
      },
      success: loaded => {
        if (disposed) { loaded.stopRendering(); return; }
        spineRef.current = loaded;
        const state = getFighterVisualState(latestSnapshotRef.current, latestPlayerRef.current);
        if (state === 'DEAD') loaded.setAnimation(model.dead, false);
        else if (state === 'WIN') loaded.setAnimation(model.win, false);
        else {
          loaded.setAnimation(model.idle, true);
          // Spine 3.8 invokes success() before setting loaded=true.
          // Flush queued animations immediately after initialization completes.
          window.setTimeout(processQueue, 0);
        }
      },
      error: (failed,message) => {
        failed.stopRendering();
        if (disposed) return;
        host.dataset.error = 'true';
        console.error('[Zoro fighter Spine 3.8]',message);
      },
    });
    spineRef.current = instance;
    return () => {
      disposed = true;
      stopTimer();
      if (hitTimerRef.current !== undefined) window.clearTimeout(hitTimerRef.current);
      if (effectTimerRef.current !== undefined) window.clearTimeout(effectTimerRef.current);
      processingRef.current = false;
      queueRef.current = [];
      instance.stopRendering();
      spineRef.current = null;
      processQueueRef.current = () => undefined;
      host.replaceChildren();
      delete host.dataset.error;
    };
  }, [model]);

  useEffect(() => {
    const previous = previousSnapshotRef.current;
    previousSnapshotRef.current = snapshot;
    const oldCursors = cursorsRef.current;
    cursorsRef.current = getAnimationCursors(snapshot);
    if (!previous) return;
    const currentState = getFighterVisualState(snapshot, player);
    const previousPlayer = previous.players.find(p=>p.id===player.id);
    const previousState = previousPlayer ? getFighterVisualState(previous,previousPlayer) : null;

    const playTerminal = (clip: string, loop: boolean) => {
      if (animationTimerRef.current !== undefined) window.clearTimeout(animationTimerRef.current);
      processingRef.current = false;
      queueRef.current = [];
      const active=spineRef.current;
      if (active?.loaded) active.setAnimation(clip,loop);
    };
    if (snapshot.round !== previous.round) {
      playTerminal(model.idle,true);
      return;
    }
    if (currentState === 'DEAD') {
      if (previousState !== 'DEAD') playTerminal(model.dead,false);
      return;
    }
    if (currentState === 'WIN' || currentState === 'LOST' || currentState === 'DRAW') {
      if (previousState !== currentState) playTerminal(currentState==='WIN'?model.win:model.idle,currentState!=='WIN');
      return;
    }
    if (previousState && previousState !== currentState && currentState === 'READY') {
      playTerminal(model.idle,true);
      return;
    }
    if (previousState === 'DEAD') {
      playTerminal(model.idle,true);
    }

    if (currentState !== 'FIGHTING') return;
    const newEvents = getPendingFighterAnimations(snapshot,player,oldCursors);
    if (newEvents.length) {
      queueRef.current.push(...newEvents);
      // Avoid an unbounded replay storm after reconnect or heavy burst.
      if (queueRef.current.length > MAX_ANIMATION_QUEUE)
        queueRef.current.splice(0,queueRef.current.length - MAX_ANIMATION_QUEUE);
      processQueueRef.current();
    }
  }, [snapshot,player.id,player.hp,player.faction,model]);

  const hp=Math.max(0,player.hp);
  const maxHp=Math.max(1,player.maxHp);
  const hpPercent=Math.max(0,Math.min(100,hp/maxHp*100));
  const state=getFighterVisualState(snapshot,player);
  const hpState=getFighterHpState(player);
  const stateLabel=state==='DEAD'?'ĐÃ GỤC':state==='WIN'?'CHIẾN THẮNG':
    state==='LOST'?'THẤT BẠI':state==='DRAW'?'HÒA':null;

  return (
    <div ref={fighterRef}
      className={[
        'zoro-fighter','zoro-fighter-'+player.faction.toLowerCase(),
        'zoro-fighter-hp-'+hpState,'zoro-fighter-state-'+state.toLowerCase(),
        compact?'zoro-fighter-compact':'',
      ].filter(Boolean).join(' ')}
      style={position}
      role="group"
      aria-label={player.displayName+' phe '+player.faction+', '+hp+'/'+maxHp+' HP'}>
      <div className="zoro-fighter-hud">
        <div className="zoro-fighter-header">
          <strong className="zoro-fighter-name" title={player.displayName}>{player.displayName}</strong>
          <b className="zoro-fighter-hp-value">{hp}/{maxHp}</b>
        </div>
        <div className="zoro-fighter-hp" role="progressbar" aria-label={'Sinh lực '+player.displayName}
          aria-valuenow={hp} aria-valuemin={0} aria-valuemax={maxHp}>
          <i style={{width:hpPercent+'%'}} />
        </div>
        <div className="zoro-fighter-details">
          <span>{player.role==='WARRIOR'?'CHIẾN BINH':player.role==='HEALER'?'TRỊ LIỆU':'HỘ VỆ'}</span>
          {player.shield>0&&<span className="zoro-fighter-shield">🛡 {player.shield}</span>}
        </div>
      </div>
      <div ref={hostRef} className="zoro-spine-host" aria-hidden="true"/>
      {stateLabel&&<div className="zoro-fighter-state-tag">{stateLabel}</div>}
    </div>
  );
}
