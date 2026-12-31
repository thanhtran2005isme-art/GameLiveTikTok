export interface KaraokeToken {
  text: string;
  wordIndex: number | null;
}
export interface KaraokeWord {
  start: number;
  end: number;
}
export interface LunaKaraokeCaption {
  text: string;
  wordIndex: number;
}

/** Keep all spaces and punctuation; Vietnamese orthographic syllables are highlighted separately. */
export function karaokeTokens(text: string): KaraokeToken[] {
  let index = 0;
  return (text.match(/\s+|[^\s]+/gu) ?? []).map(text => ({
    text, wordIndex: /[\p{L}\p{N}]/u.test(text) ? index++ : null,
  }));
}

/** Approximate word boundaries using the decoded clip's speech activity and syllable length.
 * This is not phoneme alignment: VAIS1000 currently only provides sentence-level cues.
 */
export function estimateKaraokeWords(text: string, samples: Float32Array, sampleRate: number, start: number, end: number): KaraokeWord[] {
  const words = karaokeTokens(text).filter(token => token.wordIndex !== null);
  if (!words.length || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || !Number.isFinite(sampleRate) || sampleRate <= 0) return [];
  const duration = end - start;
  const frames = Math.max(1, Math.ceil(duration / .02));
  const prefix = [0];
  const levels: number[] = [];
  let peak = 0;
  for (let i = 0; i < frames; i++) {
    const a = Math.max(0, Math.floor((start + duration * i / frames) * sampleRate));
    const b = Math.min(samples.length, Math.ceil((start + duration * (i + 1) / frames) * sampleRate));
    let sum = 0;
    for (let j = a; j < b; j++) sum += samples[j]! ** 2;
    const rms = Math.sqrt(sum / Math.max(1, b - a));
    levels.push(rms);
    peak = Math.max(peak, rms);
  }
  const threshold = Math.max(.004, peak * .07);
  for (const level of levels) prefix.push(prefix[prefix.length - 1]! + (peak < .004 || level >= threshold ? 1 : .16));
  const total = prefix[frames]!;
  const weights = words.map(({ text }) => {
    const length = [...text.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '')].length;
    return .8 + Math.min(12, length) * .12 + (/[,:;]$/.test(text) ? .18 : 0);
  });
  const weightSum = weights.reduce((sum, n) => sum + n, 0);
  let cumulative = 0, cursor = 0, previous = start;
  return weights.map((weight, i) => {
    cumulative += weight;
    const target = cumulative / weightSum * total;
    while (cursor + 1 < frames && prefix[cursor + 1]! < target) cursor++;
    const fraction = Math.max(0, Math.min(1, (target - prefix[cursor]!) / (prefix[cursor + 1]! - prefix[cursor]!)));
    const boundary = i === weights.length - 1 ? end : start + duration * (cursor + fraction) / frames;
    const result = { start: previous, end: boundary };
    previous = boundary;
    return result;
  });
}

export function karaokeWordAt(words: readonly KaraokeWord[], seconds: number): number {
  return words.findIndex(word => seconds >= word.start && seconds < word.end);
}
