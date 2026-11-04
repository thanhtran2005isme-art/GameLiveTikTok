export namespace spine {
  export interface SpineTrackEntry { animation: { duration: number } }
  export interface SpinePlayerConfig {
    jsonUrl?: string; skelUrl?: string; atlasUrl: string; animation?: string;
    defaultMix?: number; alpha?: boolean; backgroundColor?: string; showControls?: boolean;
    success?: (widget: SpinePlayer) => void;
    error?: (widget: SpinePlayer, message: string) => void;
  }
  export class SpinePlayer {
    constructor(parent: HTMLElement | string, config: SpinePlayerConfig);
    loaded: boolean;
    animationState: { getCurrent(trackIndex: number): SpineTrackEntry | null };
    setAnimation(animation: string, loop?: boolean): void;
    stopRendering(): void;
  }
}