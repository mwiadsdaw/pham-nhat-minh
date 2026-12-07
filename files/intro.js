let ac,gn;
const sound=on=>{if(on&&!ac){ac=new AudioContext();gn=ac.createGain();gn.gain.value=0;gn.connect(ac.destination);[55,82.5].forEach(f=>{const o=ac.createOscillator();o.frequency.value=f;o.connect(gn);o.start()})}if(gn)gn.gain.setTargetAtTime(on?.15:0,ac.currentTime,.3)};
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-v)**3;
export function runIntro(done){
 const I=document.getElementById('intro'),c=document.getElementById('fx'),x=c.getContext('2d'),M=document.getElementById('msg'),Sb=document.getElementById('sub'),S=document.getElementById('start'),K=document.getElementById('skip'),B=document.getElementById('snd');
 I.style.opacity=1;I.style.transition='';M.className='';M.innerHTML='';Sb.textContent='';Sb.className='';S.hidden=true;
 let W,H,go=0,end=0,raf,i=0,titled=0,chap=0,btn=0;const t0=performance.now();
 const rs=()=>{W=c.width=innerWidth;H=c.height=innerHeight};rs();addEventListener('resize',rs);
 const P=Array.from({length:innerWidth<700?250:520},()=>({a:Math.random()*6.283,r:Math.random(),s:Math.random()}));
 const ST=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),s:Math.random()}));
 const T=[[4,'EVERY DAY COUNTS.'],[6.6,'NO ONE CAN DO IT FOR YOU.'],[9.2,'YOUR FUTURE IS BUILT BY WHAT YOU DO TODAY.']];
 const show=(h,cls)=>{M.className='';M.innerHTML=h;void M.offsetWidth;M.className=cls};
 const on=()=>localStorage.getItem('lu_snd')==='1';B.textContent=on()?'🔊':'🔇';
 B.onclick=()=>{localStorage.setItem('lu_snd',on()?'0':'1');B.textContent=on()?'🔊':'🔇';sound(on())};
 function fin(){if(end)return;end=1;cancelAnimationFrame(raf);removeEventListener('resize',rs);sound(false);done()}
 K.onclick=fin;
 S.onclick=()=>{go=performance.now();I.style.transition='opacity 1.1s';I.style.opacity=0;setTimeout(fin,1150)};
 function f(now){
  const t=(now-t0)/1000,m=Math.min(W,H),cx=W/2,cy=H/2;
  x.globalCompositeOperation='source-over';x.fillStyle='rgba(3,4,14,.28)';x.fillRect(0,0,W,H);
  if(T[i]&&t>T[i][0]){show(T[i][1],'pop');i++}
  if(!titled&&t>12.8){titled=1;show('LEVEL UP<small>180 DAYS</small>','title')}
  if(!chap&&t>15.5){chap=1;Sb.textContent='THIS IS YOUR NEXT CHAPTER.';Sb.className='on'}
  if(!btn&&t>16.5){btn=1;S.hidden=false}
  const g=ease(clamp((t-2.5)/8)),pull=clamp((t-11)/3),z=go?1+(now-go)/120:1;
  x.globalCompositeOperation='lighter';
  for(const s of ST){x.fillStyle=`rgba(180,200,255,${.2+.5*Math.abs(Math.sin(t*s.s*2+s.x*9))})`;x.fillRect(s.x*W,s.y*H,1.5,1.5)}
  const pr=(5+Math.sin(t*9)*1.5+g*28)*z*(1+pull),gr=x.createRadialGradient(cx,cy,0,cx,cy,pr*4);
  gr.addColorStop(0,'#fff');gr.addColorStop(.25,'rgba(110,130,255,.7)');gr.addColorStop(1,'transparent');x.fillStyle=gr;x.beginPath();x.arc(cx,cy,pr*4,0,7);x.fill();
  for(const p of P){p.a+=.003+(1-p.r)*.01+pull*.03;const r=p.r*m*.7*g*(1-pull*.9)*z,a=p.a+p.r*5;
   x.fillStyle=`hsla(${210+p.r*90},100%,${60+p.s*30}%,${.4+p.s*.6})`;x.fillRect(cx+Math.cos(a)*r*1.3,cy+Math.sin(a)*r*.65,1+p.s*2,1+p.s*2)}
  if(t>11){x.globalCompositeOperation='source-over';x.shadowBlur=40;x.shadowColor='#8a5cff';x.lineWidth=6;x.strokeStyle=`hsl(${260+pull*30},100%,65%)`;
   x.beginPath();x.ellipse(cx,cy,pull*m*.32*z,pull*m*.32*z*1.1,0,0,7);x.stroke();x.shadowBlur=0}
  if(!end)raf=requestAnimationFrame(f)}
 raf=requestAnimationFrame(f);
}
