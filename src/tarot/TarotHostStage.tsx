import { useEffect, useState, type CSSProperties } from 'react';
import type { TarotReadingResult } from '../../shared/tarot-types';
import TarotReaderCanvas from './TarotReaderCanvas';
import { DEAL_REVEAL_MS, READER_MOTIONS, type ReaderMotion } from './TarotReaderModel.js';

interface TarotHostStageProps {
  reading: TarotReadingResult | null;
  active: boolean;
  revealedCardCount: number;
}

interface StageCue {
  motion: ReaderMotion;
  cardIndex: number;
}

export default function TarotHostStage(props: TarotHostStageProps) {
  return <HostReading key={props.reading?.id ?? 'waiting'} {...props} />;
}

function HostReading({ reading, active, revealedCardCount }: TarotHostStageProps) {
 const cardCount = reading?.cardCount ?? 0;
 const [cue, setCue] = useState<StageCue>({ motion: active ? 'GREET' : 'IDLE', cardIndex: 0 });
 const [flipped, setFlipped] = useState(active ? 0 : cardCount);
 const [presented, setPresented] = useState(false);
 const [wasActive, setWasActive] = useState(active);
 const target = Math.min(cardCount, Math.max(0, revealedCardCount));
 const visibleCardCount = active ? Math.min(flipped, target) : cardCount;
 const { motion, cardIndex } = cue;

 useEffect(() => {
   if (wasActive && !active) {
     setWasActive(false);
     setCue({ motion: 'CLOSE', cardIndex: 0 });
   }
 }, [active, wasActive]);

 useEffect(() => {
   if (motion === 'IDLE' || (!active && motion !== 'CLOSE')) return;
   const reveal = motion === 'DEAL'
     ? window.setTimeout(() => setFlipped(cardIndex + 1), DEAL_REVEAL_MS)
     : undefined;
   const end = window.setTimeout(() => {
     setCue({ motion: motion === 'GREET' ? 'SHUFFLE' : 'IDLE', cardIndex: 0 });
   }, READER_MOTIONS[motion].duration);
   return () => {
     window.clearTimeout(reveal);
     window.clearTimeout(end);
   };
 }, [active, cardIndex, motion]);

 useEffect(() => {
   if (!active || motion !== 'IDLE') return;
   if (visibleCardCount < target) {
     setCue({ motion: 'DEAL', cardIndex: visibleCardCount });
   } else if (visibleCardCount === cardCount && !presented) {
     setPresented(true);
     setCue({ motion: 'PRESENT', cardIndex: 0 });
   }
 }, [active, cardCount, motion, presented, target, visibleCardCount]);

 const cards = reading?.cards ?? [];
 const progress = visibleCardCount;
 return (
   <div className="tarot-host-stage">
     <div className="luna-scene">
       <TarotReaderCanvas motion={motion} index={cardIndex} count={reading?.cardCount ?? 3} />
       <div className="luna-scene-label"><strong>Madame Luna</strong><small>{motion === 'IDLE' ? 'Đang chờ' : READER_MOTIONS[motion].label}</small></div>
     </div>
      {reading ? (
        <div className="tarot-host-table">
          <div className="tarot-host-table-header">
            <span>{reading.spreadName}</span>
            <strong>{progress}/{reading.cardCount} LÁ ĐÃ CHIA</strong>
          </div>
          <div className={'tarot-host-card-grid tarot-host-card-count-' + reading.cardCount}>
            {cards.map((card, index) => {
              const revealed = index < visibleCardCount;
              return (
                <article
                  className={'tarot-host-card' + (revealed ? ' is-face-up' : '')}
                  key={index}
                  style={{ '--card-order': index } as CSSProperties}
                >
                  <div className="tarot-host-card-inner">
                    <div className="tarot-host-card-back"><span>✦</span><small>{index + 1}</small></div>
                    <div className={'tarot-host-card-front' + (card.orientation === 'REVERSED' ? ' is-reversed' : '')}>
                      {revealed && <img src={card.imagePath} alt={card.nameVi} />}
                      {revealed && <div className="tarot-host-card-caption">
                        <small>{card.positionLabel}</small>
                        <strong>{card.nameVi}</strong>
                        <span>{card.orientationLabel} · {card.keywords.slice(0, 2).join(' / ')}</span>
                        <p>{card.topicInterpretation}</p>
                      </div>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {visibleCardCount >= reading.cardCount && (
            <div className="tarot-host-reading-summary">
              <small>THÔNG ĐIỆP TỔNG HỢP</small>
              <p>{reading.summary}</p>
              <p>{reading.advice}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="tarot-host-table tarot-host-table-empty">
          <div className="tarot-host-table-header"><span>MẶT BÀN TRẢI BÀI</span><strong>78 TAROT CARDS</strong></div>
          <div className="tarot-host-empty-deck"><span>✦</span><strong>Thông điệp đang chờ được chia</strong><small>Nhấn NEXT trong Dashboard để bắt đầu một lượt.</small></div>
        </div>
      )}
    </div>
  );
}
