import type { IncomingMessage, ServerResponse } from 'node:http';
import { access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LUNA_GREETING_LINES, LUNA_SAMPLE_LINES, lunaGreetingLines, lunaReadingLines } from '../../../shared/luna-voice.js';
import type { TarotSessionSnapshot } from '../../../shared/tarot-types.js';
import { writeLog } from '../observability/logger.js';

const require = createRequire(import.meta.url);
const directory = fileURLToPath(new URL('../../../.luna-voice/vais1000/', import.meta.url));
const modelDirectory = join(directory, 'vits-piper-vi_VN-vais1000-medium');
const modelPath = join(modelDirectory, 'vi_VN-vais1000-medium.onnx');

interface Audio {
  samples: Float32Array;
  sampleRate: number;
}
interface VoiceEngine {
  generateAsync(request: { text: string; generationConfig: { sid: number; speed: number; silenceScale: number } }): Promise<Audio>;
}
interface Narration {
  bytes: Buffer;
  cues: [number, number][];
}

export function selectLunaScript(url: URL, snapshot: TarotSessionSnapshot) {
  if (url.pathname === '/api/tarot/voice/greeting') {
    const id = url.searchParams.get('id');
    if (id === null) return { key: 'greeting', lines: LUNA_GREETING_LINES };
    const reading = snapshot.activeReading;
    if (!reading || reading.id !== id) return undefined;
    return { key: reading.id + '#greeting', group: reading.id, lines: lunaGreetingLines(reading) };
  }
  if (url.pathname === '/api/tarot/voice/sample') return { key: 'sample', lines: LUNA_SAMPLE_LINES };
  if (url.pathname !== '/api/tarot/voice/reading') return undefined;
  const id = url.searchParams.get('id');
  const active = snapshot.activeReading;
  const completed = snapshot.lastCompletedReading;
  const reading = id === active?.id && snapshot.revealedCardCount >= active.cardCount ? active :
    id === completed?.id ? completed : null;
  if (reading) {
    const lines = lunaReadingLines(reading);
    const part = url.searchParams.get('part');
    if (part === null) return { key: reading.id, group: reading.id, lines };
    if (/^\d{1,2}$/.test(part) && lines[Number(part)]) {
      return { key: reading.id + '#' + part, group: reading.id, lines: [lines[Number(part)]!] };
    }
  }
}

function waveFile(samples: Float32Array, sampleRate: number): Buffer {
  const size = samples.length * 2;
  const result = Buffer.alloc(44 + size);
  result.write('RIFF', 0);
  result.writeUInt32LE(36 + size, 4);
  result.write('WAVEfmt ', 8);
  result.writeUInt32LE(16, 16);
  result.writeUInt16LE(1, 20);
  result.writeUInt16LE(1, 22);
  result.writeUInt32LE(sampleRate, 24);
  result.writeUInt32LE(sampleRate * 2, 28);
  result.writeUInt16LE(2, 32);
  result.writeUInt16LE(16, 34);
  result.write('data', 36);
  result.writeUInt32LE(size, 40);
  for (let i = 0; i < samples.length; i++) {
    result.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767), 44 + i * 2);
  }
  return result;
}

async function createEngine(): Promise<VoiceEngine> {
  await access(modelPath);
  const sherpa = require('sherpa-onnx-node') as {
    OfflineTts: { createAsync(config: object): Promise<VoiceEngine> };
  };
  return sherpa.OfflineTts.createAsync({
    model: {
      vits: { model: modelPath, tokens: join(modelDirectory, 'tokens.txt'), lexicon: join(directory, 'lexicon-vi.txt') },
      numThreads: 2,
      provider: 'cpu',
    },
    maxNumSentences: 1,
    ruleFsts: join(directory, 'vietnamese-tn', 'vietnamese_tn.fst'),
  });
}

async function narrate(engine: VoiceEngine, lines: string[]): Promise<Narration> {
  const parts: Float32Array[] = [];
  const cues: [number, number][] = [];
  let length = 0;
  let sampleRate = 0;
  for (const text of lines) {
    const audio = await engine.generateAsync({ text, generationConfig: { sid: 0, speed: .86, silenceScale: .26 } });
    sampleRate = audio.sampleRate;
    // Leave room for a breath between sentences while preserving the generated Vietnamese tones.
    const pause = parts.length ? Math.round(sampleRate * .11) : 0;
    if (pause) parts.push(new Float32Array(pause));
    length += pause;
    const start = length / sampleRate;
    parts.push(audio.samples);
    length += audio.samples.length;
    cues.push([start, length / sampleRate]);
  }
  const samples = new Float32Array(length);
  let offset = 0;
  for (const part of parts) {
    samples.set(part, offset);
    offset += part.length;
  }
  return { bytes: waveFile(samples, sampleRate), cues };
}

export function createLunaVoiceRoute(snapshot: () => TarotSessionSnapshot) {
  let engine: Promise<VoiceEngine> | undefined;
  let tail: Promise<unknown> = Promise.resolve();
  const cache = new Map<string, Promise<Narration>>();
  let previousReading: string | undefined;
  return async (url: URL, request: IncomingMessage, response: ServerResponse) => {
    const script = selectLunaScript(url, snapshot());
    if (!script) {
      response.writeHead(404).end(JSON.stringify({ error: 'Chưa có trải bài đã lật hết để đọc.' }));
      return;
    }
    if (request.headers['sec-fetch-site'] === 'cross-site') {
      response.writeHead(403).end();
      return;
    }
    let recording = cache.get(script.key);
    if (!recording) {
      if ('group' in script && script.group !== previousReading) {
        for (const key of cache.keys()) {
          if (key === previousReading || key.startsWith(previousReading + '#')) cache.delete(key);
        }
        previousReading = script.group;
      }
      recording = tail.then(async () => {
        engine ??= createEngine().catch(error => { engine = undefined; throw error; });
        return narrate(await engine, script.lines);
      });
      cache.set(script.key, recording);
      tail = recording.catch(() => undefined);
    }
    try {
      const { bytes, cues } = await recording;
      if (response.destroyed) return;
      response.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': bytes.length,
        'X-Luna-Cues': JSON.stringify(cues) });
      response.end(bytes);
    } catch (error) {
      if (cache.get(script.key) === recording) {
        cache.delete(script.key);
        writeLog('warn', 'tarot.voice.failed', { message: error instanceof Error ? error.message : String(error) });
      }
      if (!response.destroyed) response.writeHead(503).end(JSON.stringify({
        error: 'Giọng Lu Na chưa sẵn sàng. Kiểm tra model cục bộ bằng npm run setup:luna-voice.',
      }));
    }
  };
}
