import { useEffect, useRef, useState } from 'react';
import TarotReaderCanvas from './TarotReaderCanvas';
import { LUNA_GREETING, READER_MOTIONS, exportReaderGLB, type ReaderMotion } from './TarotReaderModel.js';
import './tarot.css';

const motions = Object.keys(READER_MOTIONS) as ReaderMotion[];

export default function TarotReaderPreview() {
  const [playback, setPlayback] = useState({ motion: 'IDLE' as ReaderMotion, index: 0, replay: 0 });
  const [index, setIndex] = useState(0);
  const [portraitCamera, setPortraitCamera] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const [speechProgress, setSpeechProgress] = useState<((now: number) => number) | null>(null);
  const speechJob = useRef<SpeechSynthesisUtterance | null>(null);
  const { motion } = playback;

  useEffect(() => {
    if (motion === 'IDLE' || speechProgress) return;
    const timer = window.setTimeout(() => {
      setPlayback(previous => ({ ...previous, motion: 'IDLE' }));
    }, READER_MOTIONS[motion].duration);
    return () => window.clearTimeout(timer);
  }, [motion, playback.replay, speechProgress]);

  useEffect(() => () => {
    if (speechJob.current) {
      speechJob.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  function play(next: ReaderMotion) {
    if (speechJob.current) {
      speechJob.current = null;
      window.speechSynthesis.cancel();
    }
    setSpeechProgress(null);
    setPlayback(previous => ({ motion: next, index, replay: previous.replay + 1 }));
  }

  function tryGreeting() {
    play('GREET');
    const synthesis = window.speechSynthesis;
    const voice = synthesis?.getVoices().find(option => option.lang.toLowerCase().split(/[-_]/)[0] === 'vi');
    if (!voice) {
      setMessage('Đang thử chuyển động miệng. Trình duyệt chưa có giọng tiếng Việt.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(LUNA_GREETING);
    utterance.voice = voice;
    utterance.lang = 'vi-VN';
    utterance.rate = .94;
    let start = performance.now();
    let correctionAt = start, from = 0, to = 0;
    const correction = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - correctionAt) / 110));
      return from + (to - from) * t * t * (3 - 2 * t);
    };
    const wordStarts = [...LUNA_GREETING.matchAll(/\S+/g)].map(word => word.index);
    const nextProgress = [.18, .31, .50, .77];
    utterance.onstart = () => {
      if (speechJob.current !== utterance) return;
      start = performance.now();
      setSpeechProgress(() => (now: number) =>
        Math.min(.94, (now - start) / READER_MOTIONS.GREET.duration + correction(now)));
      setPlayback(previous => ({ motion: 'GREET', index, replay: previous.replay + 1 }));
    };
    utterance.onboundary = event => {
      const word = wordStarts.indexOf(event.charIndex);
      if (word >= 0) {
        const now = performance.now();
        from = correction(now);
        to = nextProgress[word] - (now - start) / READER_MOTIONS.GREET.duration;
        correctionAt = now;
      }
    };
    utterance.onend = finish;
    utterance.onerror = event => {
      if (speechJob.current === utterance) setMessage('Trình duyệt không phát được giọng đọc (' + event.error + ').');
      finish();
    };
    function finish() {
      if (speechJob.current !== utterance) return;
      speechJob.current = null;
      setSpeechProgress(null);
      setPlayback(previous => ({ ...previous, motion: 'IDLE' }));
    }
    speechJob.current = utterance;
    setMessage('');
    synthesis.speak(utterance);
  }

  async function download() {
    setExporting(true);
    setMessage('');
    try {
      const data = await exportReaderGLB(index, 5);
      const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'madame-luna.glb';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setMessage('Đã xuất Madame Luna cùng 7 clip chuyển động.');
    } catch (error) {
      setMessage('Xuất GLB thất bại: ' + String(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="luna-preview">
      <header className="luna-preview-header">
        <div>
          <h1>Madame Luna</h1>
          <p>Thử chuyển động và xem cách nhân vật cầm, chia từng lá bài.</p>
        </div>
        <a className="tarot-button luna-light-button" href="/tarot-live">Mở khung LIVE ↗</a>
      </header>
      <TarotReaderCanvas {...playback} count={5} portraitCamera={portraitCamera} speechProgress={speechProgress} />
      <section className="luna-preview-controls" aria-label="Thử hoạt ảnh">
        <div className="luna-preview-actions">
          <label>Vị trí lá
            <select value={index} onChange={event => setIndex(Number(event.target.value))}>
              {[0, 1, 2, 3, 4].map(value => <option key={value} value={value}>{value + 1}</option>)}
            </select>
          </label>
          <button type="button" className="tarot-button luna-motion-button" aria-pressed={portraitCamera}
            onClick={() => setPortraitCamera(value => !value)}>
            Góc cận mặt
          </button>
          <button type="button" className="tarot-button luna-motion-button" onClick={tryGreeting}>Thử lời chào</button>
          <button onClick={download} disabled={exporting} className="tarot-button luna-light-button">
            {exporting ? 'Đang xuất…' : 'Xuất GLB'}
          </button>
        </div>
        <div className="luna-preview-motions">
          {motions.map(value => (
            <button
              key={value}
              className="tarot-button luna-motion-button"
              aria-pressed={motion === value}
              onClick={() => play(value)}
            >
              {READER_MOTIONS[value].label}
            </button>
          ))}
        </div>
      </section>
      {message && <p role="status">{message}</p>}
    </main>
  );
}
