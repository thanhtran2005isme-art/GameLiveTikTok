import { useEffect, useRef } from 'react';
import type { GameAction, GameSnapshot } from '../types';
import { spine } from '../vendor/spine-player-3.8.js';
import '../vendor/spine-player-3.8.css';

type AnimationRequest = { name: string; loop: boolean; returnToIdle: boolean };
const ACTION_ANIMATIONS: Record<GameAction, string> = {
  JOIN: 'rise', JOIN_BOSS: 'rise', ATTACK: 'swipe', SKILL: 'skill4', HEAL: 'skill3', DEFEND: 'skill2', GIFT: 'skill1',
};
interface Hero69CharacterProps { snapshot: GameSnapshot }

export default function Hero69Character({ snapshot }: Hero69CharacterProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<spine.SpinePlayer | null>(null);
  const previousSnapshotRef = useRef<GameSnapshot | null>(null);
  const desiredAnimationRef = useRef<AnimationRequest>({ name: 'idling', loop: true, returnToIdle: false });
  const triggerRef = useRef<(request: AnimationRequest) => void>(() => undefined);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let returnTimer: number | undefined;

    const triggerAnimation = (request: AnimationRequest) => {
      desiredAnimationRef.current = request;
      const player = playerRef.current;
      if (!player || !player.loaded) return;
      if (returnTimer !== undefined) window.clearTimeout(returnTimer);
      player.setAnimation(request.name, request.loop);
      if (!request.loop && request.returnToIdle) {
        const duration = player.animationState.getCurrent(0)?.animation.duration ?? 0.8;
        returnTimer = window.setTimeout(() => {
          const activePlayer = playerRef.current;
          if (!activePlayer || !activePlayer.loaded) return;
          const idle: AnimationRequest = { name: 'idling', loop: true, returnToIdle: false };
          desiredAnimationRef.current = idle;
          activePlayer.setAnimation(idle.name, true);
        }, Math.max(350, duration * 1000 + 80));
      }
    };
    triggerRef.current = triggerAnimation;

    const player = new spine.SpinePlayer(host, {
      jsonUrl: '/assets/zoro/Hero_69.json',
      atlasUrl: '/assets/zoro/Hero_69.atlas.atlas',
      animation: 'idling',
      alpha: true,
      backgroundColor: '#00000000',
      defaultMix: 0.12,
      showControls: false,
      success: (loadedPlayer) => {
        playerRef.current = loadedPlayer;
        window.setTimeout(() => {
          const pending = desiredAnimationRef.current;
          if (pending.name !== 'idling') triggerRef.current(pending);
        }, 0);
      },
      error: (failedPlayer, message) => {
        // The player retries loadSkeleton on every frame after an error unless stopped.
        failedPlayer.stopRendering();
        host.dataset.error = 'true';
        console.error('[Hero69 Spine 3.8]', message);
      },
    });
    playerRef.current = player;

    return () => {
      if (returnTimer !== undefined) window.clearTimeout(returnTimer);
      player.stopRendering();
      playerRef.current = null;
      triggerRef.current = () => undefined;
      host.replaceChildren();
      delete host.dataset.error;
    };
  }, []);

  useEffect(() => {
    const previous = previousSnapshotRef.current;
    previousSnapshotRef.current = snapshot;
    if (!previous) return;

    let request: AnimationRequest | null = null;
    if (snapshot.status === 'VICTORY' && previous.status !== 'VICTORY') {
      request = { name: 'win', loop: false, returnToIdle: false };
    } else if (snapshot.status === 'DEFEAT' && previous.status !== 'DEFEAT') {
      request = { name: 'dead', loop: false, returnToIdle: false };
    } else if (snapshot.status === 'LOBBY' && previous.status !== 'LOBBY') {
      request = { name: 'idling', loop: true, returnToIdle: false };
    } else if (snapshot.teamHp < previous.teamHp) {
      request = { name: 'damage', loop: false, returnToIdle: true };
    } else if (snapshot.actionSequence !== previous.actionSequence && snapshot.latestAction) {
      request = { name: ACTION_ANIMATIONS[snapshot.latestAction], loop: false, returnToIdle: true };
    }
    if (request) triggerRef.current(request);
  }, [snapshot]);

  return <div ref={hostRef} className="hero69-character-layer" aria-hidden="true" />;
}