export type ReaderMotion = 'IDLE' | 'SHUFFLE' | 'DEAL';
export const SHUFFLE_MS: number;
export const DEAL_MS: number;
export function mountTarotReader(canvas: HTMLCanvasElement, onError: (message: string) => void): {
 setMotion(motion: ReaderMotion, index?: number, count?: number): void;
 dispose(): void;
};
export function exportReaderGLB(): Promise<ArrayBuffer>;

interface Position { clone(): Position; distanceTo(other: Position): number; }
interface ReaderNode { isMesh?: boolean; geometry: { attributes: { position: { count: number } } }; }
interface ReaderModel {
 root: { getObjectByName(name: string): ReaderNode | undefined };
 right: { wrist: { position: Position } };
 left: { wrist: { position: Position } };
 deck: { position: Position };
 drawn: { position: Position; visible: boolean };
}
export function createReaderModel(): ReaderModel;
export function poseReader(model: ReaderModel, motion: ReaderMotion, seconds: number, index?: number, count?: number): void;
