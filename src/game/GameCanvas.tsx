import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { GameSnapshot } from '../types';
import { BossArenaScene } from './BossArenaScene';
import ZoroFightersLayer from './ZoroFightersLayer';

interface GameCanvasProps { snapshot: GameSnapshot; className?: string }

export default function GameCanvas({ snapshot, className = '' }: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const snapshotRef = useRef(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
    const scene = gameRef.current?.scene.getScene('BossArena') as BossArenaScene | undefined;
    if (scene?.scene.isActive()) scene.setSnapshot(snapshot);
  }, [snapshot]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: host, width: 1600, height: 900,
      // The current arena has no sound assets or effects; avoid creating Web Audio.
      audio: { noAudio: true },
      backgroundColor: '#090f1c', antialias: true,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BossArenaScene],
    });
    gameRef.current = game;
    game.events.once('ready', () => {
      const scene = game.scene.getScene('BossArena') as BossArenaScene | undefined;
      scene?.setSnapshot(snapshotRef.current);
    });
    return () => { game.destroy(true); gameRef.current = null; };
  }, []);

  return (
    <div className={'game-canvas-host ' + className} aria-label="Đấu trường PvP hai đội Zoro">
      <div ref={hostRef} className="game-phaser-host" />
      <ZoroFightersLayer snapshot={snapshot} />
    </div>
  );
}