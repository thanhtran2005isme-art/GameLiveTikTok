import { useEffect, useRef, useState } from 'react';
import type { TarotReadingCard } from '../../shared/tarot-types';
import { mountTarotReader, type LunaMouthPose, type ReaderMotion } from './TarotReaderModel.js';

const EMPTY_SPREAD: readonly number[] = [];

export default function TarotReaderCanvas({motion, index=0, count=3, replay=0, portraitCamera=false, readMouth,
  placedSlots=EMPTY_SPREAD, readingSlot=null, cardFaces, authorizedCardCount=0}: {
 motion: ReaderMotion; index?: number; count?: number; replay?: number | string; portraitCamera?: boolean;
 readMouth?: (() => LunaMouthPose) | null;
 placedSlots?: readonly number[];
 readingSlot?: number | null;
 cardFaces?: readonly TarotReadingCard[];
 authorizedCardCount?: number;
}) {
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const controller=useRef<ReturnType<typeof mountTarotReader>|null>(null);
 const [error,setError]=useState('');
 const [variant,setVariant]=useState<'mrs-claus' | 'fallback' | 'loading'>('loading');
 useEffect(()=>{
   if(!canvasRef.current)return;
   try { controller.current=mountTarotReader(canvasRef.current,setError,setVariant); }
   catch(e){setError(e instanceof Error?e.message:String(e));}
   return ()=>{controller.current?.dispose();controller.current=null;};
 },[]);
 useEffect(()=>{controller.current?.setMotion(motion,index,count,readingSlot);},[motion,index,count,replay,readingSlot]);
 useEffect(()=>{controller.current?.setVoice(readMouth ?? null);},[readMouth]);
 useEffect(()=>{controller.current?.setSpread(placedSlots,count);},[placedSlots,count]);
 useEffect(()=>{controller.current?.setCardFaces(cardFaces?.slice(0, authorizedCardCount) ?? []);},[cardFaces,authorizedCardCount]);
 useEffect(()=>{controller.current?.setPortraitCamera(portraitCamera);},[portraitCamera]);
 return <div className="luna-canvas-wrap">
   <canvas ref={canvasRef} className="luna-canvas" data-reader-model={variant} aria-label="Madame Luna — nhân vật Tarot 3D" hidden={Boolean(error)} />
   {error&&<div className="luna-fallback"><strong>Madame Luna</strong><span>Không thể hiển thị 3D. Phần lật bài vẫn hoạt động.</span><small>{error}</small></div>}
 </div>;
}
