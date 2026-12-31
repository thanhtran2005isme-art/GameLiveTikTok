import { useEffect, useMemo, useRef, useState } from 'react';
import { TAROT_TOPIC_LABELS, type TarotAutoAck, type TarotAutoStep, type TarotReadingCard, type TarotReadingResult } from '../../shared/tarot-types';
import { lunaGreetingLines, lunaReadingParts } from '../../shared/luna-voice';
import TarotReaderCanvas from './TarotReaderCanvas';
import { DEAL_REVEAL_MS, READER_MOTIONS, type ReaderMotion } from './TarotReaderModel.js';
import LunaKaraokeText from './LunaKaraokeText';
import { useLunaVoice } from './useLunaVoice';

interface TarotHostStageProps {
  reading: TarotReadingResult | null;
  active: boolean;
  revealedCardCount: number;
  connected: boolean;
  waitingCount: number;
  autoMode?: boolean;
  autoStep?: TarotAutoStep | null;
  canAcknowledge?: boolean;
  onStepDone?: (ack: TarotAutoAck) => void;
  onVoiceReady?: (ready: boolean) => void;
  autoStatus?: string;
}

interface StageCue {
  motion: ReaderMotion;
  cardIndex: number;
}

function CardExplanation({ card }: { card: TarotReadingCard }) {
 return <>
   <div className="tarot-explanation-heading">
     <small>{card.positionLabel}</small>
     <strong>{card.nameVi}</strong>
     <span>{card.orientationLabel} · {card.keywords[0]}</span>
   </div>
   <p><b>Ý nghĩa</b> {card.generalMeaning}</p>
   <p><b>Lý giải</b> {card.topicInterpretation}</p>
 </>;
}

export default function TarotHostStage({ reading, active, revealedCardCount, connected, waitingCount, autoMode = false, autoStep, canAcknowledge, onStepDone, onVoiceReady, autoStatus }: TarotHostStageProps) {
 const [voiceEnabled, setVoiceEnabled] = useState(false);
 const { enable, play, stop, mouth, voiceState, voiceError, readingPart, karaokeCaption } = useLunaVoice();
 const cardCount = reading?.cardCount ?? 0;
 const [cue, setCue] = useState<StageCue>({ motion: active ? 'GREET' : 'IDLE', cardIndex: 0 });
 const [flipped, setFlipped] = useState(active ? 0 : cardCount);
 const [presented, setPresented] = useState(false);
 const [closed, setClosed] = useState(false);
 const [voiceFailed, setVoiceFailed] = useState(false);
 const lastReported = useRef<number | null>(null);
 const [wasActive, setWasActive] = useState(active);
 const [readingId, setReadingId] = useState(reading?.id);
 if (reading?.id !== readingId) {
   setReadingId(reading?.id);
   setCue({ motion: active ? 'GREET' : 'IDLE', cardIndex: 0 });
   setFlipped(active ? 0 : cardCount);
   setPresented(false);
   setClosed(false);
   setVoiceFailed(false);
   setWasActive(active);
 }
 const target = Math.min(cardCount, Math.max(0, revealedCardCount));
 const finishing = active || wasActive;
 const visibleCardCount = finishing ? Math.min(flipped, target) : cardCount;
 const { motion, cardIndex } = cue;
 const placedCount = motion === 'DEAL' ? Math.min(cardIndex, visibleCardCount) : visibleCardCount;
 const placedSlots = useMemo(() => Array.from({ length: placedCount }, (_, slot) => slot), [placedCount]);
 const speechCue = voiceEnabled && (motion === 'GREET' || motion === 'PRESENT') ? motion : null;
 const voiceParts = useMemo(() => reading ? lunaReadingParts(reading) : [], [reading]);
 const currentPhrase = speechCue === 'PRESENT' && readingPart !== null ? voiceParts[readingPart] : undefined;
 const narratedSlot = currentPhrase?.cardIndex;
 const readingSlot = narratedSlot != null && narratedSlot < visibleCardCount ? narratedSlot : null;
 const prepareReading = voiceEnabled && Boolean(readingId) && cardCount > 0 && target === cardCount;

 useEffect(() => {
   if (!prepareReading || !readingId) return;
   const controller = new AbortController();
   void fetch('/api/tarot/voice/reading?id=' + encodeURIComponent(readingId) + '&part=0', { signal: controller.signal })
     .then(response => response.body?.cancel()).catch(() => undefined);
   return () => controller.abort();
 }, [prepareReading, readingId]);

 useEffect(() => {
   if (motion === 'IDLE' || (!finishing && motion !== 'CLOSE')) return;
   let current = true;
   let elapsed = false;
   let voiceDone = !speechCue;
   function advance() {
     if (current && elapsed && voiceDone) {
       if (motion === 'CLOSE') setClosed(true);
       setCue({ motion: motion === 'GREET' ? 'SHUFFLE' : 'IDLE', cardIndex: 0 });
     }
   }
   const reveal = motion === 'DEAL'
     ? window.setTimeout(() => setFlipped(cardIndex + 1), DEAL_REVEAL_MS)
     : undefined;
   const end = window.setTimeout(() => {
     elapsed = true;
     advance();
   }, READER_MOTIONS[motion].duration);
   if (speechCue && reading) {
     const narration = speechCue === 'GREET'
       ? play('greeting?id=' + encodeURIComponent(reading.id), lunaGreetingLines(reading))
       : play('reading?id=' + encodeURIComponent(reading.id), voiceParts.map(part => part.text));
     void narration.then(success => { if (!current) return; if (!success) setVoiceFailed(true); voiceDone = true; advance(); });
   } else {
     voiceDone = true;
   }
   return () => {
     current = false;
     window.clearTimeout(reveal);
     window.clearTimeout(end);
     if (speechCue) stop();
   };
 // The reading's script is immutable for this ID. Snapshot updates must not restart a spoken cue.
 }, [finishing, cardIndex, motion, readingId, speechCue, play, stop]);

 useEffect(() => {
   if (!finishing || motion !== 'IDLE') return;
   if (visibleCardCount < target) {
     setCue({ motion: 'DEAL', cardIndex: visibleCardCount });
   } else if (visibleCardCount === cardCount && !presented && (!autoMode || autoStep?.phase === 'PRESENT')) {
     setPresented(true);
     setCue({ motion: 'PRESENT', cardIndex: 0 });
   } else if (active && autoMode && autoStep?.phase === 'CLOSE' && presented && !closed) {
     setCue({ motion: 'CLOSE', cardIndex: 0 });
   } else if (!active && wasActive) {
     setWasActive(false);
     if (!closed) setCue({ motion: 'CLOSE', cardIndex: 0 });
   }
 }, [active, finishing, cardCount, motion, presented, target, visibleCardCount, wasActive, autoMode, autoStep?.phase, closed]);

 useEffect(() => {
   if (!autoMode || !canAcknowledge || !autoStep || !active || readingId !== autoStep.readingId || reading?.id !== readingId || lastReported.current === autoStep.stepId) return;
   const step = autoStep;
   const failed = voiceFailed || !voiceEnabled;
   const settled = motion === 'IDLE' && target === step.revealedCardCount && visibleCardCount === target;
   const complete = settled && (step.phase === 'PREPARE' || step.phase === 'DEAL' || (step.phase === 'PRESENT' && presented) || (step.phase === 'CLOSE' && closed));
   if (!failed && !complete) return;
   lastReported.current = step.stepId;
   onStepDone?.({ ...step, success: !failed });
 }, [autoMode, canAcknowledge, autoStep, active, readingId, reading?.id, voiceFailed, voiceEnabled, motion, target, visibleCardCount, presented, closed, onStepDone]);

 const cards = reading?.cards ?? [];
 const spokenCard = readingSlot === null ? undefined : cards[readingSlot];
 const progress = visibleCardCount;
 const settled = progress === cardCount && cardCount > 0;
 const closingCaption = settled ? voiceParts.find(part => part.section === 'summary') : undefined;
 const greetingCaption = speechCue === 'GREET' ? karaokeCaption : null;
 const caption = currentPhrase ?? (speechCue === 'PRESENT' ? undefined : closingCaption);
 const captionLabel = caption?.section === 'meaning' ? 'Ý nghĩa'
   : caption?.section === 'interpretation' ? 'Lý giải'
   : caption?.section === 'advice' ? 'Lời khuyên'
   : caption?.section === 'summary' ? 'Tổng kết'
   : spokenCard?.positionLabel;

 async function toggleVoice() {
   if (voiceEnabled) {
     stop();
     setVoiceEnabled(false);
     onVoiceReady?.(false);
   } else if (await enable()) {
     setVoiceEnabled(true);
     onVoiceReady?.(true);
     if (!autoMode && active && progress === cardCount && cardCount > 0 && motion === 'IDLE') {
       setPresented(true);
       setCue({ motion: 'PRESENT', cardIndex: 0 });
     }
   }
 }

 return (
   <>
     <section className="tarot-live-capture" aria-label="Khung LIVE 9:16 của Madame Luna">
       <div className="tarot-capture-layout">
         <header className="tarot-overlay-header">
           <span className="tarot-overlay-symbol" aria-hidden="true">✦</span>
           <strong>Madame Luna</strong>
           <div className="luna-voice-controls">
             <button type="button" className="tarot-button" aria-pressed={voiceEnabled} onClick={() => void toggleVoice()}>
               <span aria-hidden="true">♪</span>
               {voiceEnabled ? 'Tắt giọng Lu Na' : 'Bật giọng Lu Na'}
             </button>
           </div>
         </header>

         <section className="tarot-caption-panel" aria-label="Lời đọc">
           {reading ? (
             <>
               <div className="tarot-overlay-viewer">
                 <h1>{reading.displayName}</h1>
                 <span>{TAROT_TOPIC_LABELS[reading.topic]}</span>
               </div>
               <p className="tarot-overlay-question" title={reading.question}>{reading.question}</p>
               <div className="tarot-caption-copy" data-section={caption?.section}>
                 <div className="tarot-caption-heading">
                   <span>{spokenCard ? 'Lá ' + spokenCard.position : captionLabel ?? 'Trải bài'}</span>
                   <strong>{spokenCard ? spokenCard.nameVi : caption ? 'Thông điệp của trải bài'
                     : greetingCaption ? 'Lu Na chào con' : settled ? 'Đang chuẩn bị lời đọc' : 'Đang mở bài'}</strong>
                   {spokenCard && <small>{spokenCard.orientationLabel}</small>}
                 </div>
                 {greetingCaption && <p className="luna-karaoke-caption"><LunaKaraokeText text={greetingCaption.text} caption={greetingCaption} /></p>}
                 {!greetingCaption && caption && <p className="luna-karaoke-caption">
                   {spokenCard && caption.section !== 'intro' && <b>{captionLabel} </b>}
                   <LunaKaraokeText text={caption.text} caption={speechCue === 'PRESENT' ? karaokeCaption : null} />
                 </p>}
               </div>
             </>
           ) : (
             <div className="tarot-overlay-join">
               <h1>Chờ lượt trải bài</h1>
               <p>Bình luận câu hỏi: tình yêu, học tập, công việc, tài chính, bạn bè… Không cần ngày sinh.</p>
               <span>{waitingCount} lượt đang chờ</span>
             </div>
           )}
         </section>

         <div className="tarot-host-stage">
           <div className="luna-scene">
             <TarotReaderCanvas motion={motion} index={cardIndex} count={reading?.cardCount ?? 3} replay={reading?.id}
               readMouth={speechCue ? mouth : null} placedSlots={placedSlots} readingSlot={readingSlot}
               cardFaces={reading?.cards} authorizedCardCount={target} />
             {motion !== 'IDLE' && motion !== 'PRESENT' && (
               <small className="luna-scene-label">{READER_MOTIONS[motion].label}</small>
             )}
           </div>
           {reading && (
             <div className="tarot-host-table">
               <div className="tarot-host-table-header">
                 <span>{readingSlot === null ? 'Trải bài' : 'Đang đọc lá ' + (readingSlot + 1)}</span>
                 <div className="tarot-host-progress">
                   <progress value={progress} max={reading.cardCount} aria-label="Tiến độ lật bài" />
                   <strong aria-live="polite">{progress}/{reading.cardCount} lá đã lật</strong>
                 </div>
               </div>
               <div className={'tarot-host-card-grid tarot-host-card-count-' + reading.cardCount}>
                 {cards.map((card, index) => {
                   const revealed = index < visibleCardCount;
                   const highlighted = index === readingSlot;
                   return (
                     <article
                       className={'tarot-host-card' + (revealed ? ' is-face-up' : '') + (highlighted ? ' is-reading' : '')}
                       aria-current={highlighted || undefined}
                       key={card.position}
                     >
                       <div className="tarot-host-card-art">
                         <div className="tarot-host-card-inner">
                           <div className="tarot-host-card-back" aria-hidden={revealed}><span aria-hidden="true">✦</span><small>Lá {index + 1}</small></div>
                           <div className={'tarot-host-card-front' + (card.orientation === 'REVERSED' ? ' is-reversed' : '')}>
                             {revealed && <img src={card.imagePath} alt={card.nameVi} />}
                           </div>
                         </div>
                       </div>
                       <div className="tarot-host-card-caption">
                         {revealed && <>
                           <strong>{card.nameVi}</strong>
                           <span>{card.orientationLabel}</span>
                         </>}
                       </div>
                     </article>
                   );
                 })}
               </div>
             </div>
           )}
         </div>
         <p className="tarot-overlay-disclaimer">Nhân vật AI · Tarot giải trí và tham khảo</p>
       </div>
     </section>

     <div className="tarot-overlay-tools">
       <p className="tarot-audio-status" role="status">
         {autoStatus && <span>{autoStatus} · </span>}{voiceError || (voiceState === 'loading' ? 'Đang chuẩn bị giọng đọc…'
           : voiceState === 'playing' ? 'Lu Na đang nói' : connected ? 'LIVE giả lập' : 'Đang kết nối')}
       </p>
       {reading && visibleCardCount > 0 && (
         <details className="tarot-host-reading-details" key={reading.id}>
           <summary>Xem lời giải từng lá</summary>
           <p>{reading.question}</p>
           <ol>
             {cards.slice(0, visibleCardCount).map(card => (
               <li key={card.cardId} aria-current={card.position === (readingSlot ?? -1) + 1 || undefined}>
                 <CardExplanation card={card} />
               </li>
             ))}
           </ol>
           {settled && (
             <div className="tarot-host-reading-summary">
               <strong>Thông điệp tổng hợp</strong>
               <p>{reading.summary}</p>
               <p>{reading.advice}</p>
               <p>{reading.disclaimer}</p>
             </div>
           )}
         </details>
       )}
     </div>
   </>
 );
}
