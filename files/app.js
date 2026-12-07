import {auth,db,storage} from './firebase.js';
import {runIntro} from './intro.js';
import {onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import * as F from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import {ref,uploadBytesResumable,getDownloadURL,deleteObject} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addD=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d)};
const today=()=>ymd(new Date()),isD=v=>/^\d{4}-\d\d-\d\d$/.test(v||'');
const S={user:null,tasks:[],days:{},media:[],cfg:{},tab:'fitness',date:addD(today(),1),sel:null};
let un=[],upd=()=>{},introOver=false,authKnown=false;
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3500)};
const sync=s=>{const e=$('#sync');if(e)e.textContent=!navigator.onLine?'○ Offline – sẽ tự đồng bộ lại':s=='wait'?'◌ Đang đồng bộ…':'● Đã đồng bộ'};
const col=n=>F.collection(db,'users',S.user.uid,n),dref=(n,id)=>F.doc(db,'users',S.user.uid,n,id),cfgRef=()=>dref('meta','cfg');
const burst=e=>{for(let i=0;i<16;i++){const p=document.createElement('i');p.className='p';const a=i/16*6.28,d=40+Math.random()*50;p.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d}px`;document.body.append(p);setTimeout(()=>p.remove(),900)}};
// ---- Intro & gate
function gate(){if(!introOver||!authKnown)return;$('#auth').hidden=!!S.user;$('#app').hidden=!S.user;if(S.user&&!S.started){S.started=1;go('home')}}
function intro(force){if(!force&&(localStorage.getItem('lu_intro')||matchMedia('(prefers-reduced-motion:reduce)').matches)){introOver=true;return gate()}
 $('#intro').hidden=false;$('#app').hidden=true;$('#auth').hidden=true;runIntro(()=>{localStorage.setItem('lu_intro','1');$('#intro').hidden=true;introOver=true;gate()})}
// ---- Auth
const run=async f=>{try{await f()}catch(e){toast('Lỗi: '+(e.code||e.message))}};
$('#li').onclick=()=>run(()=>signInWithEmailAndPassword(auth,$('#em').value.trim(),$('#pw').value));
$('#re').onclick=()=>run(()=>createUserWithEmailAndPassword(auth,$('#em').value.trim(),$('#pw').value));
$('#fp').onclick=()=>run(async()=>{await sendPasswordResetEmail(auth,$('#em').value.trim());toast('Đã gửi email khôi phục mật khẩu')});
onAuthStateChanged(auth,u=>{un.forEach(f=>f());un=[];S.user=u;S.started=0;authKnown=true;if(u)listen();gate()});
function listen(){const m=s=>sync(s.metadata.hasPendingWrites?'wait':'ok'),er=e=>toast('Lỗi đồng bộ: '+e.code),o={includeMetadataChanges:true};
 const L=(n,fn)=>F.onSnapshot(col(n),o,s=>{fn(s);m(s);upd()},er);
 un=[L('tasks',s=>S.tasks=s.docs.map(d=>({id:d.id,...d.data()}))),
  L('days',s=>{S.days={};s.docs.forEach(d=>S.days[d.id]=d.data().status)}),
  L('media',s=>S.media=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds??1e12)-(a.createdAt?.seconds??1e12))),
  F.onSnapshot(cfgRef(),s=>{S.cfg=s.data()||{};upd()},er)]}
addEventListener('online',()=>sync('ok'));addEventListener('offline',()=>sync('off'));
// ---- Navigation
const NAV=[['home','HOME'],['tomorrow','TOMORROW'],['cal','CALENDAR'],['media','MEDIA VAULT'],['set','SETTINGS']];
$('#nav').innerHTML='<b class="logo">LEVEL UP</b>'+NAV.map(([k,l])=>`<button class="g" data-k="${k}">${l}</button>`).join('')+'<small id="sync"></small>';
$('#nav').onclick=e=>{const k=e.target.dataset?.k;if(k)go(k)};
function go(k){upd=()=>{};$('#view').innerHTML='';V[k]();upd();document.querySelectorAll('#nav [data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k==k));sync('ok')}
// ---- Stats
function stats(){const st=S.cfg.start,t=today();let done=0,part=0,rest=0,run=0,best=0,n=0;
 if(st){n=Math.floor((new Date(t)-new Date(st))/864e5)+1;for(let i=0;i<180;i++){const d=addD(st,i),s=S.days[d];if(s=='completed')done++;if(s=='partial')part++;if(s=='rest')rest++;
  if(d<=t){if(s=='completed'||s=='partial'){run++;best=Math.max(best,run)}else if(s!='rest'&&d<t)run=0}}}
 return{done,part,rest,streak:run,best,n,rate:n>0?Math.round((done+part*.5)/Math.min(n,180)*100):0}}
const ti=t=>`<div class="t ${t.done?'done':''}"><input type="checkbox" data-a="tg" data-id="${t.id}" ${t.done?'checked':''}><span>${esc(t.title)} <small>${esc(t.time||'')} ${'!'.repeat(+t.prio||0)}</small></span><button class="g" data-a="ed" data-id="${t.id}">✎</button><button class="g" data-a="mv" data-id="${t.id}">→</button><button class="g" data-a="del" data-id="${t.id}">✕</button></div>`;
const byT=(a,b)=>(a.time||'99').localeCompare(b.time||'99')||b.prio-a.prio;
const list=d=>S.tasks.filter(t=>t.date==d).sort(byT);
// ---- Views
const V={
home(){$('#view').innerHTML=`<div class="card"><h1 id="hi"></h1><p id="dt"></p></div><div class="card"><h2 id="dn"></h2><div class="bar"><i id="pb"></i></div><p id="st"></p></div><div class="card"><h3>Nhiệm vụ hôm nay</h3><div id="a"></div></div><div class="card"><h3>Ngày mai</h3><div id="b"></div></div>`;
 upd=()=>{const h=new Date().getHours(),s=stats();$('#hi').textContent=(h<12?'Chào buổi sáng':h<18?'Chào buổi chiều':'Chào buổi tối')+', '+(S.cfg.name||S.user.email.split('@')[0]);
 $('#dt').textContent=new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('#dn').textContent=!S.cfg.start?'Hãy chọn ngày bắt đầu trong CALENDAR':s.n<1?'Hành trình chưa bắt đầu':s.n>180?'Đã hoàn tất 180 ngày!':`Ngày ${s.n} / 180`;
 $('#pb').style.width=Math.min(100,s.done/1.8)+'%';$('#st').textContent=`Hoàn thành ${s.done} · Một phần ${s.part} · Nghỉ ${s.rest} · Chuỗi ${s.streak} (tốt nhất ${s.best}) · Tỷ lệ ${s.rate}%`;
 const a=list(today()),b=list(addD(today(),1));$('#a').innerHTML=a.map(ti).join('')||'<p>Chưa có nhiệm vụ hôm nay.</p>';$('#b').innerHTML=b.map(ti).join('')||'<p>Chưa lập kế hoạch ngày mai.</p>'}},
tomorrow(){$('#view').innerHTML=`<div class="card"><h2>PLAN TOMORROW</h2><input type="date" id="pd" value="${S.date}"><form id="tf"><input id="tt" placeholder="Tiêu đề" required><div class="row"><select id="tc"><option>FITNESS<option>STUDY<option>PERSONAL</select><input type="time" id="tm"><select id="tp"><option value="2">Ưu tiên cao<option value="1" selected>Vừa<option value="0">Thấp</select></div><textarea id="td" placeholder="Mô tả"></textarea><button>Thêm nhiệm vụ</button></form></div><div class="card"><div class="bar"><i id="pb"></i></div><p id="pt"></p><button class="g" data-a="cp">Sao chép kế hoạch sang ngày…</button></div><div id="tl"></div>`;
 $('#pd').onchange=e=>{if(isD(e.target.value)){S.date=e.target.value;upd()}};
 $('#tf').onsubmit=e=>{e.preventDefault();run(async()=>{await F.addDoc(col('tasks'),{title:$('#tt').value.trim(),desc:$('#td').value.trim(),cat:$('#tc').value,time:$('#tm').value,prio:+$('#tp').value,date:S.date,done:false,createdAt:F.serverTimestamp()});e.target.reset()})};
 upd=()=>{const l=list(S.date),d=l.filter(t=>t.done).length;$('#pb').style.width=(l.length?d/l.length*100:0)+'%';$('#pt').textContent=`${d}/${l.length} hoàn thành`;
 $('#tl').innerHTML=['FITNESS','STUDY','PERSONAL'].map(c=>{const x=l.filter(t=>t.cat==c);return x.length?`<div class="card"><h3>${c}</h3>${x.map(ti).join('')}</div>`:''}).join('')}},
cal(){$('#view').innerHTML=`<div class="card"><h2>180 DAYS</h2><label>Ngày bắt đầu</label><input type="date" id="sd" value="${S.cfg.start||''}"></div><div class="card"><div class="cal" id="cg"></div></div><div class="card" id="cd"></div>`;
 $('#sd').onchange=e=>isD(e.target.value)&&run(()=>F.setDoc(cfgRef(),{start:e.target.value},{merge:true}));
 upd=()=>{const st=S.cfg.start,t=today();if(st&&document.activeElement!==$('#sd'))$('#sd').value=st;
 $('#cg').innerHTML=st?Array.from({length:180},(_,i)=>{const d=addD(st,i),s=S.days[d]||(d<t?'missed':'future');return`<div class="d ${s} ${d==t?'today':''} ${d==S.sel?'sel':''}" data-a="sel" data-id="${d}">${i+1}</div>`}).join(''):'<p>Chọn ngày bắt đầu để tạo lịch 180 ngày.</p>';
 const d=S.sel,l=d?S.tasks.filter(x=>x.date==d):[];$('#cd').innerHTML=d?`<h3>${d} — ${S.days[d]||'chưa ghi nhận'}</h3><p>${l.filter(x=>x.done).length}/${l.length} nhiệm vụ xong</p><div class="row"><button data-a="ds" data-id="completed">Hoàn thành</button><button data-a="ds" data-id="partial">Một phần</button><button class="g" data-a="ds" data-id="rest">Ngày nghỉ</button><button class="g" data-a="ds" data-id="clear">Bỏ ghi nhận</button></div>`:'<p>Nhấn vào một ngày để xem chi tiết.</p>'}},
media(){const k=S.tab;$('#view').innerHTML=`<div class="card row"><button class="${k=='fitness'?'':'g'}" data-a="tab" data-id="fitness">FITNESS MEDIA</button><button class="${k=='study'?'':'g'}" data-a="tab" data-id="study">STUDY MEDIA</button></div><div class="card"><input type="file" id="mf" accept="image/*,video/*,application/pdf"><div id="pv"></div><input id="mt" placeholder="Tiêu đề"><select id="ms" ${k=='study'?'':'hidden'}>${['Toán','Ngữ văn','Tiếng Anh','Vật lý','Hóa học','Sinh học','Lịch sử','Địa lý','Tin học','Khác'].map(s=>`<option>${s}`).join('')}</select><textarea id="mn" placeholder="Ghi chú"></textarea><div class="row"><button id="mu">Tải lên</button><button id="mc" class="g" hidden>Hủy</button></div><div class="bar"><i id="mp"></i></div><small id="mx"></small></div><input id="mq" placeholder="Tìm kiếm"><div class="mg" id="ml"></div>`;
 let task,url;$('#mq').oninput=()=>upd();
 $('#mf').onchange=e=>{const f=e.target.files[0];url&&URL.revokeObjectURL(url);if(!f){$('#pv').innerHTML='';return}url=URL.createObjectURL(f);$('#pv').innerHTML=f.type.startsWith('image/')?`<img src="${url}">`:f.type.startsWith('video/')?`<video controls src="${url}"></video>`:`<p>📄 ${esc(f.name)}</p>`};
 $('#mu').onclick=()=>{const f=$('#mf').files[0];if(!f)return toast('Chọn file trước');const ty=f.type.startsWith('image/')?'image':f.type.startsWith('video/')?'video':f.type=='application/pdf'?'pdf':'';
  if(!ty)return toast('Chỉ hỗ trợ ảnh, video, PDF');if(f.size>({image:10,pdf:20,video:200}[ty])*1048576)return toast('File quá lớn (ảnh 10MB, PDF 20MB, video 200MB)');
  const path=`users/${S.user.uid}/${k}/${crypto.randomUUID()}_${f.name.replace(/[^\w.\-]+/g,'_')}`;task=uploadBytesResumable(ref(storage,path),f,{contentType:f.type});$('#mc').hidden=false;$('#mu').disabled=true;
  task.on('state_changed',s=>{const p=Math.round(s.bytesTransferred/s.totalBytes*100);$('#mp').style.width=p+'%';$('#mx').textContent=p+'%'},e=>{toast(e.code=='storage/canceled'?'Đã hủy upload':'Lỗi upload: '+e.code);$('#mc').hidden=true;$('#mu').disabled=false;$('#mp').style.width=0},
  async()=>{try{const u=await getDownloadURL(task.snapshot.ref);await F.addDoc(col('media'),{kind:k,type:ty,name:$('#mt').value.trim()||f.name,note:$('#mn').value.trim(),subject:k=='study'?$('#ms').value:'',path,url:u,size:f.size,createdAt:F.serverTimestamp()});toast('Đã tải lên');V.media()}catch(e){toast('Lỗi lưu metadata: '+e.code);$('#mu').disabled=false}});};
 $('#mc').onclick=()=>task?.cancel();
 upd=()=>{const q=$('#mq').value.toLowerCase();$('#ml').innerHTML=S.media.filter(m=>m.kind==k&&(m.name+m.note+m.subject).toLowerCase().includes(q)).map(m=>`<div class="card">${m.type=='image'?`<img src="${esc(m.url)}" loading="lazy">`:m.type=='video'?`<video controls preload="metadata" src="${esc(m.url)}"></video>`:`<a href="${esc(m.url)}" target="_blank" rel="noopener">📄 Mở / tải PDF</a>`}<b>${esc(m.name)}</b> <small>${esc(m.subject)}</small><p>${esc(m.note)}</p><button class="g" data-a="med" data-id="${m.id}">✎</button><button class="g" data-a="mdel" data-id="${m.id}">✕</button></div>`).join('')||'<p>Chưa có media.</p>'}},
set(){$('#view').innerHTML=`<div class="card"><h2>SETTINGS</h2><label>Tên hiển thị</label><input id="nm" value="${esc(S.cfg.name||'')}"><button data-a="sn">Lưu</button></div><div class="card row"><button class="g" data-a="ri">Phát lại intro</button><button class="g" data-a="sd2">Bật/tắt âm thanh intro</button><button class="g" data-a="lo">Đăng xuất</button></div>`}};
// ---- Actions
const tk=id=>S.tasks.find(t=>t.id==id),md=id=>S.media.find(m=>m.id==id);
const ACT={tg:id=>F.updateDoc(dref('tasks',id),{done:!tk(id).done}),del:id=>confirm('Xóa nhiệm vụ?')&&F.deleteDoc(dref('tasks',id)),
 ed:id=>{const v=prompt('Sửa tiêu đề',tk(id).title);return v&&F.updateDoc(dref('tasks',id),{title:v})},
 mv:id=>{const v=prompt('Chuyển sang ngày (YYYY-MM-DD)',addD(tk(id).date,1));return isD(v)&&F.updateDoc(dref('tasks',id),{date:v})},
 cp:()=>{const v=prompt('Sao chép sang ngày (YYYY-MM-DD)',addD(S.date,1));if(isD(v))return Promise.all(list(S.date).map(({id,...r})=>F.addDoc(col('tasks'),{...r,date:v,done:false,createdAt:F.serverTimestamp()}))).then(()=>toast('Đã sao chép'))},
 sel:id=>{S.sel=id;upd()},
 ds:(s,b,e)=>{const d=S.sel;if(!d)return;if(d>today()&&s!='clear')return toast('Chưa tới ngày này');if(s=='completed')burst(e);return s=='clear'?F.deleteDoc(dref('days',d)):F.setDoc(dref('days',d),{status:s})},
 tab:id=>{S.tab=id;go('media')},
 med:id=>{const m=md(id),n=prompt('Tiêu đề',m.name);if(n===null)return;const o=prompt('Ghi chú',m.note);return F.updateDoc(dref('media',id),{name:n,note:o??m.note})},
 mdel:async id=>{if(!confirm('Xóa file này khỏi Storage và Firestore?'))return;await deleteObject(ref(storage,md(id).path)).catch(e=>{if(e.code!='storage/object-not-found')throw e});await F.deleteDoc(dref('media',id))},
 sn:()=>F.setDoc(cfgRef(),{name:$('#nm').value.trim()},{merge:true}).then(()=>toast('Đã lưu')),
 ri:()=>intro(true),sd2:()=>{const o=localStorage.getItem('lu_snd')=='1';localStorage.setItem('lu_snd',o?'0':'1');toast('Âm thanh intro: '+(o?'tắt':'bật'))},lo:()=>signOut(auth)};
$('#view').onclick=e=>{const b=e.target.closest('[data-a]');if(b)Promise.resolve().then(()=>ACT[b.dataset.a](b.dataset.id,b,e)).catch(x=>toast('Lỗi: '+(x.code||x.message)))};
intro(false);
