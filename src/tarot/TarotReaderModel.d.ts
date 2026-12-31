import type { TarotReadingCard } from '../../shared/tarot-types.js';

export type ReaderMotion = 'IDLE' | 'GREET' | 'SHUFFLE' | 'DRAW' | 'DEAL' | 'PRESENT' | 'CLOSE';
export const READER_MOTIONS: Readonly<Record<ReaderMotion, { label: string; clip: string; duration: number }>>;
export const DEAL_REVEAL_MS: number;
export const DEAL_MS: number;
export const ARM_LENGTHS: Readonly<{ upper: number; lower: number }>;
export const CARD_SIZE: Readonly<{ halfWidth: number; halfLength: number; deck: number; packet: number; drawn: number }>;
export interface LunaMouthPose {
  jaw: number;
  round: number;
  wide: number;
  seal: number;
}
export function mountTarotReader(canvas: HTMLCanvasElement, onError: (message: string) => void,
  onReady: (variant: 'mrs-claus' | 'fallback') => void): {
 setMotion(motion: ReaderMotion, index?: number, count?: number, readingSlot?: number | null): void;
 setVoice(readMouth: (() => LunaMouthPose) | null): void;
 setSpread(slots: readonly number[], count: number): void;
 setCardFaces(cards: ReadonlyArray<Pick<TarotReadingCard, 'imagePath' | 'orientation'>>): void;
 setPortraitCamera(enabled: boolean): void;
 dispose(): void;
};
export function exportReaderGLB(cardIndex?: number, cardCount?: number): Promise<ArrayBuffer>;

interface WorldMatrix {
  clone(): WorldMatrix;
  invert(): WorldMatrix;
  multiply(other: WorldMatrix): WorldMatrix;
}

interface Position {
  x: number;
  y: number;
  z: number;
  set(x: number, y: number, z: number): Position;
  applyMatrix4(matrix: WorldMatrix): Position;
  clone(): Position;
  distanceTo(other: Position): number;
  toArray(): number[];
}

interface Orientation {
  clone(): Orientation;
  angleTo(other: Orientation): number;
}

interface VertexPositions {
  count: number;
  getX(index: number): number;
  getY(index: number): number;
  getZ(index: number): number;
}

interface ReaderNode {
  name: string;
  isMesh?: boolean;
  isSkinnedMesh?: boolean;
  material?: { vertexColors?: boolean };
  geometry?: {
    attributes: { position: VertexPositions; skinWeight?: { count: number }; color?: { count: number } };
    morphAttributes?: { position?: { count: number }[] };
  };
  matrixWorld: WorldMatrix;
  position: Position;
  traverse(visitor: (node: ReaderNode) => void): void;
}

interface ReaderArm {
  wrist: ReaderNode;
  joints: ReaderNode[];
}

interface ReaderModel {
  root: ReaderNode & { getObjectByName(name: string): ReaderNode | undefined; updateMatrixWorld(force?: boolean): void };
  right: ReaderArm;
  left: ReaderArm;
  mouth: { morphTargetInfluences: number[] }[];
  deck: ReaderNode & { scale: { y: number }; visible: boolean };
  packet: ReaderNode & { visible: boolean };
  drawn: ReaderNode & { quaternion: Orientation; visible: boolean };
}

export function createReaderModel(): ReaderModel;
export function poseReader(model: ReaderModel, motion: ReaderMotion, seconds: number, index?: number, count?: number, idleSeconds?: number,
  speech?: LunaMouthPose, readingSlot?: number | null): void;

interface PortraitMeshData {
  positions: number[];
  uvs: number[];
  indices: number[];
  eyes: number[][][];
  mouth: number[][];
  chin: number[];
}

export function makeReaderPortraitGeometry(data: PortraitMeshData): {
  getAttribute(name: 'position' | 'uv'): VertexPositions;
  morphAttributes: { position: (VertexPositions & { name: string })[] };
  getIndex(): { count: number; getX(index: number): number };
  dispose(): void;
};
