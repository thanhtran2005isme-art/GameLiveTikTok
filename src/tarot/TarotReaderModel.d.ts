export type ReaderMotion = 'IDLE' | 'GREET' | 'SHUFFLE' | 'DRAW' | 'DEAL' | 'PRESENT' | 'CLOSE';
export const READER_MOTIONS: Readonly<Record<ReaderMotion, { label: string; clip: string; duration: number }>>;
export const DEAL_REVEAL_MS: number;
export const DEAL_MS: number;
export function mountTarotReader(canvas: HTMLCanvasElement, onError: (message: string) => void): {
 setMotion(motion: ReaderMotion, index?: number, count?: number): void;
 dispose(): void;
};
export function exportReaderGLB(): Promise<ArrayBuffer>;

interface Position {
  clone(): Position;
  distanceTo(other: Position): number;
  toArray(): number[];
}

interface Orientation {
  clone(): Orientation;
  angleTo(other: Orientation): number;
}

interface ReaderNode {
  isMesh?: boolean;
  isSkinnedMesh?: boolean;
  geometry: { attributes: { position: { count: number }; skinWeight?: { count: number } } };
}

interface ReaderModel {
  root: { getObjectByName(name: string): ReaderNode | undefined };
  right: { wrist: { position: Position } };
  left: { wrist: { position: Position } };
  deck: { position: Position; scale: { y: number } };
  packet: { visible: boolean };
  drawn: { position: Position; quaternion: Orientation; visible: boolean };
}

export function createReaderModel(): ReaderModel;
export function poseReader(model: ReaderModel, motion: ReaderMotion, seconds: number, index?: number, count?: number, idleSeconds?: number): void;
