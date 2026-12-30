import { useEffect, useRef, useState } from 'react';
import { mountTarotReader, type ReaderMotion } from './TarotReaderModel.js';

export default function TarotReaderCanvas({motion, index=0, count=3, replay=0, portraitCamera=false, speechProgress}: {
 motion: ReaderMotion; index?: number; count?: number; replay?: number | string; portraitCamera?: boolean;
 speechProgress?: ((now: number) => number) | null;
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
 useEffect(()=>{controller.current?.setMotion(motion,index,count,speechProgress);},[motion,index,count,replay,speechProgress]);
 useEffect(()=>{controller.current?.setPortraitCamera(portraitCamera);},[portraitCamera]);
 return <div className="luna-canvas-wrap">
   <canvas ref={canvasRef} className="luna-canvas" data-reader-model={variant} aria-label="Madame Luna — nhân vật Tarot 3D" hidden={Boolean(error)} />
   {error&&<div className="luna-fallback"><strong>Madame Luna</strong><span>Không thể hiển thị 3D. Phần lật bài vẫn hoạt động.</span><small>{error}</small></div>}
 </div>;
}
