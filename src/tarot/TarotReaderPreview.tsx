import { useEffect, useState } from 'react';
import TarotReaderCanvas from './TarotReaderCanvas';
import { DEAL_MS, SHUFFLE_MS, exportReaderGLB, type ReaderMotion } from './TarotReaderModel.js';
import './tarot.css';

export default function TarotReaderPreview(){
 const [motion,setMotion]=useState<ReaderMotion>('IDLE');
 const [replay,setReplay]=useState(0);
 const [index,setIndex]=useState(0);
 const [exporting,setExporting]=useState(false);
 const [message,setMessage]=useState('');
 useEffect(()=>{
   if(motion==='IDLE')return;
   const timer=window.setTimeout(()=>setMotion('IDLE'),motion==='SHUFFLE'?SHUFFLE_MS:DEAL_MS);
   return ()=>window.clearTimeout(timer);
 },[motion,replay]);
 const play=(next:ReaderMotion)=>{setMotion(next);setReplay(n=>n+1);};
 const download=async()=>{
   setExporting(true);setMessage('');
   try{
     const data=await exportReaderGLB();
     const url=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
     const a=document.createElement('a');a.href=url;a.download='madame-luna.glb';a.click();
     window.setTimeout(()=>URL.revokeObjectURL(url),1000);
     setMessage('Đã tạo GLB từ mesh và các clip chuyển động.');
   }catch(e){setMessage('Xuất GLB thất bại: '+String(e));}
   finally{setExporting(false);}
 };
 return <main className="luna-preview"><header><div><span className="tarot-kicker">ORIGINAL 3D CHARACTER · V1</span><h1>Madame Luna</h1><p>Model nguyên bản · tóc bạc, kính vàng, áo nhung tím.</p></div><a className="tarot-button tarot-button-secondary" href="/tarot-live">VỀ LIVE OVERLAY</a></header>
 <TarotReaderCanvas motion={motion} index={index} count={5} replay={replay}/>
 <section className="luna-preview-controls">
 <button onClick={()=>play('IDLE')} className="tarot-button tarot-button-secondary">IDLE</button>
 <button onClick={()=>play('SHUFFLE')} className="tarot-button tarot-button-secondary">SHUFFLE</button>
 <label>Vị trí lá <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{[0,1,2,3,4].map(i=><option key={i} value={i}>{i+1}</option>)}</select></label>
 <button onClick={()=>play('DEAL')} className="tarot-button tarot-button-primary">DRAW / DEAL / REVEAL</button>
 <button onClick={download} disabled={exporting} className="tarot-button tarot-button-primary">{exporting?'ĐANG XUẤT…':'XUẤT MODEL GLB'}</button>
 </section><p role="status">{message||'Các chuyển động được tạo bằng khớp mesh. GLB có clip Idle, Shuffle, Deal; chưa có skin-weight rig.'}</p></main>;
}
