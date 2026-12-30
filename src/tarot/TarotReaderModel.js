// Original procedural, articulated 3D host. No third-party model or textures.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export const SHUFFLE_MS = 1800;
export const DEAL_MS = 1500;
const V = (x,y,z) => new T.Vector3(x,y,z);
const smooth = t => { t = T.MathUtils.clamp(t,0,1); return t*t*(3-2*t); };
const material = (color, roughness=.72, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
const palette = () => ({
  skin:material(0xf4bc99,.68), cheek:material(0xe89a8c), lip:material(0xa14b57),
  hair:material(0xded9e7,.56), hairShade:material(0x9a94ad,.7),
  velvet:material(0x43305e,.91), dark:material(0x251a39,.92), purple:material(0x75518e,.8),
  gold:material(0xdab775,.32,.65), ivory:material(0xfff7e7,.45),
  eye:material(0x77533c,.42), pupil:material(0x201825,.38), deck:material(0x352442,.7),
  crystal:material(0x8cced5,.23,.15)
});
function mesh(parent,name,geometry,mat,x=0,y=0,z=0) {
  const m=new T.Mesh(geometry,mat); m.name=name; m.position.set(x,y,z); parent.add(m); return m;
}
function ball(parent,name,mat,x,y,z,sx,sy,sz) {
  const m=mesh(parent,name,new T.SphereGeometry(1,32,24),mat,x,y,z); m.scale.set(sx,sy,sz); return m;
}
function box(parent,name,mat,x,y,z,w,h,d) {return mesh(parent,name,new T.BoxGeometry(w,h,d),mat,x,y,z);}
function line(parent,name,mat,points,r=.018) {
  return mesh(parent,name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),28,r,8,false),mat);
}
function torus(parent,name,mat,x,y,z,r,t) { return mesh(parent,name,new T.TorusGeometry(r,t,10,56),mat,x,y,z); }
function group(parent,name,x=0,y=0,z=0) {
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
function lathe(parent,name,mat,profile,x=0,y=0,z=0) {
  return mesh(parent,name,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),mat,x,y,z);
}
function star(parent,name,mat,x,y,z,size) {
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2===0?size:size*.39;
    const px=Math.cos(a)*r,py=Math.sin(a)*r;
    if(i===0)s.moveTo(px,py);else s.lineTo(px,py);
  }
  s.closePath();
  return mesh(parent,name,new T.ExtrudeGeometry(s,{depth:.007,bevelEnabled:false}),mat,x,y,z);
}
function hatCrown(parent,mat) {
  // Curved pointed crown: circular cross-sections shift sideways toward the tip.
  const rings=[[0,.65,0],[.12,.60,.01],[.37,.43,.04],[.66,.27,.12],[.91,.15,.25],[1.10,.07,.43],[1.15,.008,.57]];
  const vertices=[],indices=[],n=64;
  for(const [y,r,x] of rings) for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n; vertices.push(x+r*Math.cos(a),y,r*.83*Math.sin(a));
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  return mesh(parent,'Hat_Curved_Crown',geo,mat);
}
function card(parent,name,p) {
  const g=group(parent,name);
  box(g,name+'_body',p.deck,0,0,0,.38,.025,.56);
  box(g,name+'_inlay',p.gold,0,.014,0,.342,.004,.52);
  box(g,name+'_velvet',p.dark,0,.018,0,.318,.004,.496);
  const mark=star(g,name+'_star',p.gold,0,.022,0,.094);mark.rotation.x=-Math.PI/2;
  return g;
}
function makeArm(root,p,side) {
  const prefix=side<0?'Left':'Right';
  const upper=mesh(root,prefix+'_UpperSleeve',new T.CylinderGeometry(.195,.235,1,32),p.velvet);
  const lower=mesh(root,prefix+'_ForeSleeve',new T.CylinderGeometry(.14,.19,1,32),p.purple);
  const elbow=ball(root,prefix+'_Elbow',p.velvet,0,0,0,.195,.195,.195);
  const wrist=group(root,prefix+'_Hand');
  const cuff=torus(wrist,prefix+'_GoldCuff',p.gold,0,0,-.1,.112,.018);
  cuff.rotation.y=0;
  ball(wrist,prefix+'_Palm',p.skin,0,0,.035,.105,.075,.14);
  for(let i=0;i<4;i++){
    const finger=ball(wrist,prefix+'_Finger_'+i,p.skin,(i-1.5)*.048,-.009,.15,.028,.04,.09-(i===0||i===3?.016:0));
    finger.rotation.x=.15;
  }
  const thumb=ball(wrist,prefix+'_Thumb',p.skin,-side*.10,.015,.06,.043,.05,.084);thumb.rotation.y=-side*.52;
  return {upper,lower,elbow,wrist};
}
const Y=V(0,1,0), Z=V(0,0,1);
function segment(m,a,b) {
  const direction=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);
  m.scale.y=Math.max(.001,direction.length());m.quaternion.setFromUnitVectors(Y,direction.normalize());
}
function poseArm(arm,shoulder,elbow,hand) {
  segment(arm.upper,shoulder,elbow);segment(arm.lower,elbow,hand);
  arm.elbow.position.copy(elbow);arm.wrist.position.copy(hand);
  arm.wrist.quaternion.setFromUnitVectors(Z,hand.clone().sub(elbow).normalize());
}

export function createReaderModel() {
  const p=palette(),root=new T.Group();root.name='Madame_Luna';
  const torso=lathe(root,'Velvet_Robe',p.velvet,[[0,.56],[.10,.68],[.44,.72],[.8,.58],[1.05,.56],[1.3,.44],[1.39,.28]],0,.72,-.10);
  torso.scale.z=.65;
  ball(root,'Shoulder_Cape',p.dark,0,1.92,-.10,.67,.25,.43);
  ball(root,'Neck',p.skin,0,2.12,.02,.18,.25,.18);
  for(const s of [-1,1]){
    line(root,'Gold_Cape_Trim_'+s,p.gold,[[s*.55,1.96,.20],[s*.39,1.79,.34],[s*.15,1.58,.38],[s*.08,1.16,.39]],.025);
    for(let i=0;i<3;i++)star(root,'Robe_Star_'+s+'_'+i,p.gold,s*(.27+i*.075),1.22-i*.13,.38-i*.01,.042);
  }
  ball(root,'Brooch',p.gold,0,1.72,.38,.105,.12,.04);
  ball(root,'Amethyst_Brooch',p.crystal,0,1.72,.415,.065,.078,.025);

  const head=group(root,'Head',0,2.39,.02);
  ball(head,'Hair_Back',p.hairShade,0,.04,-.11,.63,.67,.46);
  ball(head,'Face',p.skin,0,0,.035,.535,.57,.43);
  ball(head,'Chin',p.skin,0,-.32,.18,.33,.23,.26);
  const eyes=[];
  for(const s of [-1,1]){
    ball(head,'Ear_'+s,p.skin,s*.53,-.025,.02,.10,.17,.12);
    ball(head,'Cheek_'+s,p.cheek,s*.31,-.15,.367,.13,.09,.045);
    const eye=group(head,'Eye_'+s,s*.208,.075,.405);eyes.push(eye);
    ball(eye,'White_'+s,p.ivory,0,0,0,.168,.139,.070);
    ball(eye,'Iris_'+s,p.eye,.006,0,.055,.086,.099,.032);
    ball(eye,'Pupil_'+s,p.pupil,.006,0,.079,.044,.060,.018);
    ball(eye,'Eye_Glint_'+s,p.ivory,-.015,.033,.094,.018,.018,.009);
    line(head,'Eyebrow_'+s,p.hairShade,[[s*.34,.249,.35],[s*.24,.284,.401],[s*.11,.255,.414]],.025);
    line(head,'Smile_Crease_'+s,p.lip,[[s*.18,-.198,.412],[s*.202,-.228,.396],[s*.198,-.255,.384]],.009);
    const rim=torus(head,'Glasses_'+s,p.gold,s*.212,.075,.492,.193,.019);rim.scale.y=.92;
    line(head,'Glasses_Arm_'+s,p.gold,[[s*.405,.10,.49],[s*.47,.12,.33],[s*.53,.09,.08]],.013);
    torus(head,'Earring_'+s,p.gold,s*.55,-.17,.06,.068,.015);
    ball(head,'Earring_Pearl_'+s,p.ivory,s*.55,-.26,.06,.035,.042,.035);
    for(let i=0;i<5;i++){
      const y=.31-i*.135;
      const curl=ball(head,'Silver_Curl_'+s+'_'+i,p.hair,s*(.46+.035*Math.sin(i)),y,-.025+.08*Math.sin(i*.8),.15,.205,.24);
      curl.rotation.z=s*(.24+i*.075);
      line(head,'Hair_Ribbon_'+s+'_'+i,p.hairShade,[[s*.51,y+.1,.167],[s*.55,y,.19],[s*.50,y-.11,.16]],.009);
    }
  }
  line(head,'Glasses_Bridge',p.gold,[[-.027,.10,.493],[0,.16,.514],[.027,.10,.493]],.016);
  ball(head,'Nose',p.skin,0,-.056,.462,.105,.123,.102);
  line(head,'Smile',p.lip,[[-.16,-.206,.411],[-.09,-.246,.445],[0,-.259,.457],[.09,-.246,.445],[.16,-.206,.411]],.021);
  line(head,'Lower_Lip',p.cheek,[[-.077,-.275,.428],[0,-.285,.443],[.077,-.275,.428]],.014);
  for(let i=0;i<5;i++){
    const curl=ball(head,'Fringe_'+i,p.hair,-.37+i*.174,.39+.05*Math.cos(i),.27,.19,.25,.21);
    curl.rotation.z=.52-i*.15;
  }
  const hat=group(head,'Witch_Hat',0,.48,-.035);hat.rotation.z=-.10;
  const brim=lathe(hat,'Wide_Brim',p.dark,[[0,0],[.60,-.045],[.90,-.08],[1.04,-.015],[1.07,.045],[.98,.08],[.63,.07],[0,.065]]);
  brim.scale.z=.78;
  const trim=torus(hat,'Brim_Embroidery',p.gold,0,.048,0,1.025,.018);trim.rotation.x=Math.PI/2;trim.scale.y=.78;
  hatCrown(hat,p.velvet);
  const band=lathe(hat,'Hat_Band',p.purple,[[.66,.015],[.655,.09],[.60,.19],[.565,.19],[.60,.09],[.60,.015]]);band.scale.z=.85;
  const bandTrim=torus(hat,'Band_Trim',p.gold,0,.11,0,.62,.019);bandTrim.rotation.x=Math.PI/2;bandTrim.scale.y=.84;
  star(hat,'Hat_Star',p.gold,-.10,.20,.535,.105);
  for(let i=0;i<5;i++)star(hat,'Hat_Constellation_'+i,p.gold,.16+.08*Math.sin(i),.28+i*.115,.43-i*.059,.033);

  const left=makeArm(root,p,-1),right=makeArm(root,p,1);
  const deck=group(root,'Deck_Anchor');
  for(let i=0;i<7;i++){
    box(deck,'Deck_Layer_'+i,i%2===0?p.ivory:p.deck,0,i*.013,0,.38,.013,.56);
  }
  const deckTop=card(deck,'Deck_Top',p);deckTop.position.y=.095;
  const drawn=card(root,'Drawn_Card',p);
  const model={root,p,head,eyes,left,right,deck,drawn};
  poseReader(model,'IDLE',0);
  return model;
}

export function poseReader(model,motion,seconds,index=0,count=3) {
  const {head,eyes,left,right,deck,drawn}=model;
  const phase=motion==='IDLE'?seconds:Math.max(0,seconds);
  const breath=Math.sin(phase*2)*.012;
  head.position.y=2.39+breath;head.rotation.y=0;head.rotation.z=.035*Math.sin(phase*1.4);head.rotation.x=.025*Math.sin(phase*1.7);
  const blinkPhase=phase%4.3;
  const blink=blinkPhase>4.02?Math.max(.10,1-Math.sin((blinkPhase-4.02)/.28*Math.PI)*.93):1;
  for(const eye of eyes)eye.scale.y=blink;
  const ls=V(-.49,1.92,0),rs=V(.49,1.92,0);
  const le=V(-.73,1.47,.29),re=V(.75,1.48,.30);
  const lh=V(-.32,1.47+breath,.73),rh=V(.35,1.45+breath,.73);
  drawn.visible=false;
  deck.rotation.set(.13,0,-.10);
  if(motion==='SHUFFLE'){
    const t=T.MathUtils.clamp(seconds/(SHUFFLE_MS/1000),0,1),wave=Math.sin(t*Math.PI*6);
    const envelope=Math.sin(Math.PI*t);
    lh.x+=.07*wave*envelope;lh.y+=.05*envelope;rh.x=.35-.52*envelope+.07*wave;rh.y+=.18*envelope;
    deck.rotation.z=-.10+.25*wave*envelope;
    drawn.visible=t>.12&&t<.88;
    drawn.position.copy(rh).add(V(0,.09,.09));drawn.rotation.set(.13,0,.20*wave);
  }else if(motion==='DEAL'){
    const t=T.MathUtils.clamp(seconds/(DEAL_MS/1000),0,1);
    const origin=lh.clone().add(V(0,.13,.10));
    const row=index<3?0:1, column=index<3?index-1:index-3.5;
    const target=V(column*.44,1.12,row===0?1.39:1.83);
    if(count===3)target.z=1.57;
    if(t<.28)rh.lerp(origin,smooth(t/.28));
    else if(t<.72){
      const k=smooth((t-.28)/.44);rh.copy(origin).lerp(target,k);rh.y+=Math.sin(k*Math.PI)*.23;
    }else rh.copy(target).lerp(V(.35,1.45,.73),smooth((t-.72)/.28));
    drawn.visible=t>=.28&&t<.91;
    if(t<.72)drawn.position.copy(rh).add(V(0,.07,.07));else drawn.position.copy(target);
    drawn.rotation.set(.12,0,Math.PI*smooth((t-.62)/.20));
    head.rotation.x=.09*Math.sin(t*Math.PI);head.rotation.y=.10*column*Math.sin(t*Math.PI);
  }else head.rotation.y=0;
  poseArm(left,ls,le,lh);poseArm(right,rs,re,rh);
  deck.position.copy(lh).add(V(0,.12,.10));
}

function addSet(scene,p) {
  const tableMat=material(0x2f1d32,.78), wood=material(0x362232,.65);
  const top=mesh(scene,'TableTop',new T.CylinderGeometry(1.51,1.49,.12,80),tableMat,0,1.02,1.09);top.scale.z=.72;
  const edge=torus(scene,'TableGoldEdge',p.gold,0,1.08,1.09,1.49,.021);edge.rotation.x=Math.PI/2;edge.scale.y=.72;
  const base=mesh(scene,'TablePedestal',new T.CylinderGeometry(.35,.52,.87,48),wood,0,.51,1.09);base.scale.z=.8;
  for(const x of [-1.17,1.17]){
    const candle=mesh(scene,'Candle_'+x,new T.CylinderGeometry(.07,.085,.26,24),p.ivory,x,1.23,1.1);
    ball(scene,'Flame_'+x,new T.MeshBasicMaterial({color:0xffcd79}),x,1.42,1.1,.035,.08,.033);
    const glow=new T.PointLight(0xffa555,1.2,2);glow.position.copy(candle.position).add(V(0,.2,0));scene.add(glow);
  }
  ball(scene,'Crystal_Stand',p.gold,1.02,1.13,1.58,.18,.055,.18);
  ball(scene,'Crystal_Ball',p.crystal,1.02,1.32,1.58,.175,.175,.175);
  const halo=torus(scene,'Astral_Halo',p.gold,0,2.44,-.72,1.30,.012);
  halo.material=material(0x8b658c,.65,.3);
}
function disposeTree(root) {
  const geometries=new Set(),materials=new Set();
  root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
}
export function mountTarotReader(canvas,onError) {
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
  catch(error){throw new Error('WebGL 2 is not available: '+String(error));}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(36,1,.1,30);
  camera.position.set(0,3.05,7.7);camera.lookAt(0,2.05,.25);
  scene.add(new T.HemisphereLight(0xffede4,0x51406a,2.1));
  const key=new T.DirectionalLight(0xffdfb5,3.1);key.position.set(-3,5,5);scene.add(key);
  const rim=new T.DirectionalLight(0xb0a0ff,2.5);rim.position.set(3,4,-3);scene.add(rim);
  const fill=new T.DirectionalLight(0xe5ddff,.8);fill.position.set(2,2,4);scene.add(fill);
  const model=createReaderModel();scene.add(model.root);addSet(scene,model.p);
  let motion='IDLE',started=performance.now(),index=0,count=3,frame=0,disposed=false;
  const resize=()=>{
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;
    // Fit both a portrait preview and a wide embedded scene without cropping the hat.
    camera.fov=36; if(camera.aspect<1)camera.fov=2*Math.atan(Math.tan(18*Math.PI/180)/camera.aspect)*180/Math.PI;
    camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const contextLost=e=>{e.preventDefault();cancelAnimationFrame(frame);onError('WebGL context lost. Reload to retry.');};
  canvas.addEventListener('webglcontextlost',contextLost);
  function tick(now){
    if(disposed)return;
    poseReader(model,motion,(now-started)/1000,index,count);
    renderer.render(scene,camera);frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return {
    setMotion(next,nextIndex=0,nextCount=3){motion=next;index=nextIndex;count=nextCount;started=performance.now();},
    dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener('webglcontextlost',contextLost);disposeTree(scene);renderer.dispose();}
  };
}

// Export the articulated character, with sampled transform clips (not a skinned rig).
// Geometry, materials and joint nodes are editable in Blender.
export async function exportReaderGLB() {
  const model=createReaderModel(),nodes=[];
  model.root.traverse(n=>{if(n.name)nodes.push(n);});
  const clips=[];
  try{
    for(const [name,motion,duration] of [['Idle','IDLE',4.3],['Shuffle','SHUFFLE',SHUFFLE_MS/1000],['Deal','DEAL',DEAL_MS/1000]]){
      const steps=Math.ceil(duration*24),times=Array.from({length:steps+1},(_,i)=>i*duration/steps);
      const values=nodes.map(()=>({position:[],quaternion:[],scale:[]}));
      for(const time of times){
        poseReader(model,motion,time);
        // glTF has no standard visibility animation; hide the moving card via scale.
        model.drawn.scale.setScalar(model.drawn.visible?1:0.0001);model.drawn.visible=true;
        nodes.forEach((n,i)=>{values[i].position.push(...n.position.toArray());values[i].quaternion.push(...n.quaternion.toArray());values[i].scale.push(...n.scale.toArray());});
      }
      const tracks=[];
      nodes.forEach((n,i)=>{
        for(const [property,Track] of [['position',T.VectorKeyframeTrack],['quaternion',T.QuaternionKeyframeTrack],['scale',T.VectorKeyframeTrack]]){
          const v=values[i][property],size=property==='quaternion'?4:3;
          if(v.some((value,j)=>Math.abs(value-v[j%size])>1e-5))tracks.push(new Track(n.name+'.'+property,times,v));
        }
      });
      clips.push(new T.AnimationClip(name,duration,tracks));
    }
    poseReader(model,'IDLE',0);model.drawn.visible=true;model.drawn.scale.setScalar(.0001);
    return await new GLTFExporter().parseAsync(model.root,{binary:true,trs:true,animations:clips,onlyVisible:false});
  }finally{disposeTree(model.root);}
}
