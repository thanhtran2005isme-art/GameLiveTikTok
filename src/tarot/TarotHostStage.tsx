import { useEffect, useState, type CSSProperties } from 'react';
import type { TarotReadingResult } from '../../shared/tarot-types';
import TarotReaderCanvas from './TarotReaderCanvas';
import { DEAL_MS, SHUFFLE_MS, type ReaderMotion } from './TarotReaderModel.js';

interface TarotHostStageProps {
 reading: TarotReadingResult | null;
 active: boolean;
 revealedCardCount: number;
}

export default function TarotHostStage(props:TarotHostStageProps){
 // Reset animation timers and local presentation state on every reading boundary.
 return <HostReading key={(props.reading?.id??'waiting')+':'+props.active} {...props}/>;
}

function HostReading({reading,active,revealedCardCount}:TarotHostStageProps){
 const [motion,setMotion]=useState<ReaderMotion>(active&&reading?'SHUFFLE':'IDLE');
 const [visibleCardCount,setVisibleCardCount]=useState(active?0:reading?.cardCount??0);
 const target=Math.min(reading?.cardCount??0,Math.max(0,revealedCardCount));
 useEffect(()=>{
   if(motion==='SHUFFLE'){
     const timer=window.setTimeout(()=>setMotion('IDLE'),SHUFFLE_MS);
     return ()=>window.clearTimeout(timer);
   }
   if(motion==='DEAL'){
     const timer=window.setTimeout(()=>{setVisibleCardCount(n=>n+1);setMotion('IDLE');},DEAL_MS);
     return ()=>window.clearTimeout(timer);
   }
 },[motion]);
 useEffect(()=>{
   if(active&&reading&&motion==='IDLE'&&visibleCardCount<target)setMotion('DEAL');
 },[active,reading,motion,visibleCardCount,target]);

 const dealingCardIndex=motion==='DEAL'?visibleCardCount:null;
 const cards=reading?.cards??[];
 const progress=reading?Math.min(visibleCardCount,reading.cardCount):0;
 return (
   <div className="tarot-host-stage">
     <div className="luna-scene">
       <TarotReaderCanvas motion={motion} index={motion==='DEAL'?visibleCardCount:0} count={reading?.cardCount??3}/>
       <div className="luna-scene-label"><strong>Madame Luna</strong><small>{motion==='SHUFFLE'?'Đang xáo bài':motion==='DEAL'?'Đang chia và lật bài':'Đang chờ'}</small></div>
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
              const dealing = index === dealingCardIndex;
              return (
                <article
                  className={'tarot-host-card' + (revealed ? ' is-face-up' : '') + (dealing ? ' is-dealing' : '')}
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
