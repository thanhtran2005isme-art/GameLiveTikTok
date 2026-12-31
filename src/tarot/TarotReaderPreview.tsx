import { useEffect, useRef, useState } from 'react';
import TarotReaderCanvas from './TarotReaderCanvas';
import { READER_MOTIONS, exportReaderGLB, type ReaderMotion } from './TarotReaderModel.js';
import { LUNA_GREETING_LINES, LUNA_SAMPLE_LINES } from '../../shared/luna-voice';
import LunaKaraokeText from './LunaKaraokeText';
import { useLunaVoice } from './useLunaVoice';
import './tarot.css';

const motions = Object.keys(READER_MOTIONS) as ReaderMotion[];

export default function TarotReaderPreview() {
  const [playback, setPlayback] = useState({ motion: 'IDLE' as ReaderMotion, index: 0, replay: 0 });
  const [index, setIndex] = useState(0);
  const [portraitCamera, setPortraitCamera] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const [placedSlots, setPlacedSlots] = useState<number[]>([]);
  const [narrating, setNarrating] = useState(false);
  const voice = useLunaVoice();
  const requestId = useRef(0);
  const { motion } = playback;

  useEffect(() => {
    if (motion === 'IDLE' || narrating) return;
    const timer = window.setTimeout(() => {
      if (motion === 'DEAL') {
        setPlacedSlots(previous => previous.includes(playback.index) ? previous : [...previous, playback.index]);
      }
      setPlayback(previous => ({ ...previous, motion: 'IDLE' }));
    }, READER_MOTIONS[motion].duration);
    return () => window.clearTimeout(timer);
  }, [motion, playback.index, playback.replay, narrating]);

  function begin(next: ReaderMotion) {
    setPlayback(previous => ({ motion: next, index, replay: previous.replay + 1 }));
  }

  function play(next: ReaderMotion) {
    requestId.current++;
    voice.stop();
    setNarrating(false);
    if (next === 'SHUFFLE') setPlacedSlots([]);
    begin(next);
  }

  async function tryVoice(kind: 'greeting' | 'sample') {
    const id = ++requestId.current;
    const motion = kind === 'greeting' ? 'GREET' : 'PRESENT';
    const lines = kind === 'greeting' ? LUNA_GREETING_LINES : LUNA_SAMPLE_LINES;
    voice.stop();
    setNarrating(true);
    begin(motion);
    if (await voice.enable() && requestId.current === id) await voice.play(kind, lines);
    if (requestId.current !== id) return;
    setNarrating(false);
    begin('IDLE');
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
      <TarotReaderCanvas {...playback} count={5} portraitCamera={portraitCamera}
        readMouth={narrating ? voice.mouth : null} placedSlots={placedSlots} />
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
          <button type="button" className="tarot-button luna-motion-button" onClick={() => void tryVoice('greeting')}>Thử lời chào</button>
          <button type="button" className="tarot-button luna-motion-button" onClick={() => void tryVoice('sample')}>Đọc thử trải bài</button>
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
      {voice.voiceState !== 'idle' && <p role="status">{voice.voiceState === 'loading' ? 'Đang chuẩn bị giọng Lu Na…' : 'Lu Na đang nói'}</p>}
      {voice.karaokeCaption && <p className="luna-karaoke-preview"><LunaKaraokeText text={voice.karaokeCaption.text} caption={voice.karaokeCaption}/></p>}
      {(voice.voiceError || message) && <p role="status">{voice.voiceError || message}</p>}
    </main>
  );
}
