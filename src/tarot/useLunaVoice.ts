import { useCallback, useEffect, useRef, useState } from 'react';
import { estimateKaraokeWords, karaokeWordAt, type LunaKaraokeCaption } from '../../shared/luna-karaoke';
import type { LunaMouthPose } from './TarotReaderModel.js';

type Cue = [start: number, end: number];
interface Playback {
  abort: AbortController;
  source?: AudioBufferSourceNode;
  mouth?: () => LunaMouthPose;
  captionFrame?: number;
}

const CLOSED: LunaMouthPose = { jaw: 0, round: 0, wide: 0, seal: 0 };
const STEP = .015;

function mouthTrack(context: AudioContext, buffer: AudioBuffer, startsAt: number, cues: Cue[], lines: string[]) {
  const voice = buffer.getChannelData(0);
  const stride = Math.max(1, Math.round(STEP * buffer.sampleRate));
  const frames = new Float32Array(Math.ceil(voice.length / stride) + 1);
  for (let i = 0; i < frames.length; i++) {
    const start = Math.max(0, (i - 1) * stride);
    const end = Math.min(voice.length, (i + 2) * stride);
    let energy = 0;
    for (let sample = start; sample < end; sample += 4) energy += voice[sample]! ** 2;
    frames[i] = Math.min(1, Math.max(0, (Math.sqrt(energy / Math.max(1, (end - start) / 4)) - .012) * 6));
  }
  const syllables = lines.map(line => line.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .match(/[\p{Letter}\p{Number}]+/gu) ?? []);
  return () => {
    const time = context.currentTime - startsAt;
    const phrase = cues.findIndex(([start, end]) => time >= start && time < end);
    if (phrase < 0) return CLOSED;
    const [start, end] = cues[phrase]!;
    const words = syllables[phrase]!;
    const position = (time - start) / (end - start) * words.length;
    const syllable = Math.min(words.length - 1, Math.floor(position));
    const word = words[syllable] ?? '';
    const next = words[syllable + 1] ?? '';
    const mix = Math.min(1, Math.max(0, (position % 1 - .67) / .33));
    const f = time * buffer.sampleRate / stride;
    const frame = Math.floor(f);
    const energy = (frames[frame] ?? 0) * (1 - f + frame) + (frames[frame + 1] ?? 0) * (f - frame);
    const shape = (pattern: RegExp) => energy * ((pattern.test(word) ? 1 - mix : 0) + (pattern.test(next) ? mix : 0));
    const seal = /^[bmp]/.test(word) || /[mp]$/.test(word) ? (1 - energy) * .42 : 0;
    return { jaw: energy * .82, round: shape(/[ou]/) * .64, wide: shape(/[ei]/) * .52, seal };
  };
}

function readCues(value: string | null, expected: number): Cue[] {
  const cues: unknown = value && JSON.parse(value);
  if (!Array.isArray(cues) || cues.length !== expected || !cues.every(cue => Array.isArray(cue) &&
    cue.length === 2 && cue.every(Number.isFinite) && cue[0] >= 0 && cue[0] < cue[1])) {
    throw new Error('Tệp giọng đọc thiếu mốc đồng bộ.');
  }
  return cues as Cue[];
}

export function useLunaVoice() {
  const context = useRef<AudioContext | null>(null);
  const current = useRef<Playback | null>(null);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [readingPart, setReadingPart] = useState<number | null>(null);
  const [karaokeCaption, setKaraokeCaption] = useState<LunaKaraokeCaption | null>(null);

  const cancel = useCallback(() => {
    const playback = current.current;
    current.current = null;
    playback?.abort.abort();
    if (playback?.captionFrame !== undefined) cancelAnimationFrame(playback.captionFrame);
    playback?.source?.stop();
  }, []);
  const stop = useCallback(() => {
    cancel();
    setVoiceState('idle');
    setReadingPart(null);
    setKaraokeCaption(null);
  }, [cancel]);
  useEffect(() => () => {
    cancel();
    void context.current?.close();
    context.current = null;
  }, [cancel]);

  const enable = useCallback(async () => {
    try {
      context.current ??= new AudioContext();
      await context.current.resume();
      setVoiceError('');
      return true;
    } catch {
      setVoiceError('Trình duyệt chưa mở được âm thanh. Hãy bấm bật giọng để thử lại.');
      return false;
    }
  }, []);

  const play = useCallback(async (cue: string, lines: string[]) => {
    cancel();
    setReadingPart(null);
    setKaraokeCaption(null);
    const ctx = context.current;
    if (ctx?.state !== 'running') {
      setVoiceError('Hãy bật giọng Lu Na để nghe.');
      return false;
    }
    const playback: Playback = { abort: new AbortController() };
    current.current = playback;
    setVoiceError('');
    setVoiceState('loading');
    const bySentence = cue.startsWith('reading?');
    const clips = bySentence ? lines.map((line, index) => ({ cue: cue + '&part=' + index, lines: [line] })) : [{ cue, lines }];
    const load = async (clip: typeof clips[number]) => {
      const response = await fetch('/api/tarot/voice/' + clip.cue, { signal: playback.abort.signal });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: unknown } | null;
        throw new Error(typeof body?.error === 'string' ? body.error : 'Không tải được giọng Lu Na.');
      }
      const cues = readCues(response.headers.get('X-Luna-Cues'), clip.lines.length);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      return { cues, buffer };
    };
    const prepare = (clip: typeof clips[number]) => load(clip).then(audio => ({ audio }), error => ({ error }));
    try {
      let pending = prepare(clips[0]!);
      for (const [index, clip] of clips.entries()) {
        const ready = await pending;
        if (current.current !== playback) return false;
        if ('error' in ready) throw ready.error;
        const { cues, buffer } = ready.audio;
        const next = clips[index + 1];
        if (next) pending = prepare(next);
        const source = ctx.createBufferSource();
        playback.source = source;
        source.buffer = buffer;
        source.connect(ctx.destination);
        const startsAt = ctx.currentTime + (index === 0 ? .04 : .09);
        playback.mouth = mouthTrack(ctx, buffer, startsAt, cues, clip.lines);
        const tracks = cues.map(([start, end], i) => estimateKaraokeWords(clip.lines[i]!, buffer.getChannelData(0), buffer.sampleRate, start, end));
        let lastLine = -1, lastWord = -1;
        const updateCaption = () => {
          if (current.current !== playback) return;
          const time = ctx.currentTime - startsAt;
          const line = cues.findIndex(([start, end]) => time >= start && time < end);
          const word = line >= 0 ? karaokeWordAt(tracks[line]!, time) : -1;
          if (line !== lastLine || word !== lastWord) {
            lastLine = line; lastWord = word;
            setKaraokeCaption(line >= 0 ? { text: clip.lines[line]!, wordIndex: word } : null);
          }
          playback.captionFrame = requestAnimationFrame(updateCaption);
        };
        setVoiceState('playing');
        await new Promise<void>(resolve => {
          source.onended = () => {
            if (playback.captionFrame !== undefined) cancelAnimationFrame(playback.captionFrame);
            if (current.current === playback) setKaraokeCaption(null);
            source.disconnect(); resolve();
          };
          source.start(startsAt);
          playback.captionFrame = requestAnimationFrame(updateCaption);
          if (bySentence) setReadingPart(index);
        });
      }
      return current.current === playback && !playback.abort.signal.aborted;
    } catch (error) {
      if (!playback.abort.signal.aborted) setVoiceError(error instanceof Error ? error.message : 'Không phát được giọng Lu Na.');
      return false;
    } finally {
      if (current.current === playback) {
        current.current = null;
        if (playback.captionFrame !== undefined) cancelAnimationFrame(playback.captionFrame);
        setVoiceState('idle');
        setReadingPart(null);
        setKaraokeCaption(null);
      }
    }
  }, [cancel]);

  // An audio clock read by the renderer avoids remounting or restarting the gesture on playback events.
  const mouth = useCallback(() => current.current?.mouth?.() ?? CLOSED, []);
  return { enable, play, stop, mouth, voiceState, voiceError, readingPart, karaokeCaption };
}
