import { useEffect, useState } from 'react';
import TarotReaderCanvas from './TarotReaderCanvas';
import { READER_MOTIONS, exportReaderGLB, type ReaderMotion } from './TarotReaderModel.js';
import './tarot.css';

const motions = Object.keys(READER_MOTIONS) as ReaderMotion[];

export default function TarotReaderPreview() {
  const [playback, setPlayback] = useState({ motion: 'IDLE' as ReaderMotion, index: 0, replay: 0 });
  const [index, setIndex] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const { motion } = playback;

  useEffect(() => {
    if (motion === 'IDLE') return;
    const timer = window.setTimeout(() => {
      setPlayback(previous => ({ ...previous, motion: 'IDLE' }));
    }, READER_MOTIONS[motion].duration);
    return () => window.clearTimeout(timer);
  }, [motion, playback.replay]);

  function play(next: ReaderMotion) {
    setPlayback(previous => ({ motion: next, index, replay: previous.replay + 1 }));
  }

  async function download() {
    setExporting(true);
    setMessage('');
    try {
      const data = await exportReaderGLB();
      const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'madame-luna.glb';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Đã xuất Madame Luna cùng 7 clip chuyển động.');
    } catch (error) {
      setMessage('Xuất GLB thất bại: ' + String(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="luna-preview">
      <header>
        <h1>Madame Luna</h1>
        <a className="tarot-button tarot-button-secondary" href="/tarot-live">Về live overlay</a>
      </header>
      <TarotReaderCanvas {...playback} count={5} />
      <section className="luna-preview-controls" aria-label="Thử hoạt ảnh">
        <label>Vị trí lá
          <select value={index} onChange={event => setIndex(Number(event.target.value))}>
            {[0, 1, 2, 3, 4].map(value => <option key={value} value={value}>{value + 1}</option>)}
          </select>
        </label>
        {motions.map(value => (
          <button
            key={value}
            className={'tarot-button ' + (motion === value ? 'tarot-button-primary' : 'tarot-button-secondary')}
            aria-pressed={motion === value}
            onClick={() => play(value)}
          >
            {READER_MOTIONS[value].label}
          </button>
        ))}
        <button onClick={download} disabled={exporting} className="tarot-button tarot-button-secondary">
          {exporting ? 'Đang xuất…' : 'Xuất GLB'}
        </button>
      </section>
      {message && <p role="status">{message}</p>}
    </main>
  );
}
