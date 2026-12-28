const URL_='https://koouymfadpsukmjzyjwm.supabase.co/rest/v1/rpc/',KEY='sb_publishable_rbs8adlCKmdzB39L-CpzhA_btQzlUD5';
const $=s=>document.querySelector(s),app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DOW=['อา','จ','อ','พ','พฤ','ศ','ส'],TYPE={PH:'วันหยุดนักขัตฤกษ์',LEAVE:'ลากิจ',OFF:'ย้ายวันหยุดประจำสัปดาห์',SICK:'ลาป่วย'},STAT={pending:'รออนุมัติ',approved:'อนุมัติ',rejected:'ไม่อนุมัติ'};
async function rpc(fn,args={}){
 const r=await fetch(URL_+fn,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||d?.error){const e=d?.error||d?.message||'เชื่อมต่อไม่สำเร็จ';if(d?.auth){sessionStorage.removeItem('t');route()}alert(e);throw new Error(e)}
 return d;
}
const nextMonth=t=>{const[y,m]=t.split('-').map(Number);return new Date(Date.UTC(y,m,1)).toISOString().slice(0,7)};
const bal=(s,date,hol,used)=>date<'2027-01-01'?0:E.balance(s,date,hol,used);
const th=(month,cal)=>E.dates(month).map(d=>`<th class="${E.weekend(d)||cal.some(c=>c.date===d)?'we':''}">${DOW[E.dow(d)]}<br>${+d.slice(8)}</th>`).join('');
const opts=(list,val)=>list.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val??'')?'selected':''}>${esc(l)}</option>`).join('');

/* ---------- month grid: every store in one table, so it all scrolls together ---------- */
const NAMEC={'คิว':'#ffd965','เอิร์น':'#ed7d31','แตม':'#ff0075','อาร์ท':'#f682d2','ฟ้า':'#92d050','ก็อตจิ':'#ff00ff','โตโต้':'#ffff00','ตอง':'#00ff00'};
const SHOW={X:'หยุด',PH:'นักขัต',LEAVE:'ลา'};
const legend=()=>`<div class="legend">${[['A','กะ A'],['B','กะ B'],['C','กะ C'],['D','กะ D'],['F','กะ F ควง'],['X','หยุด'],['PH','หยุดนักขัตฤกษ์'],['LEAVE','ลา']].map(([c,l])=>`<span><i class="c-${c}"></i>${l}</span>`).join('')}</div>`;
function grid({month,staff,depts,cells,cal,edit,meId}){
 const days=E.dates(month),n=days.length,off=days.map(d=>E.weekend(d)||cal.some(c=>c.date===d));
 const bar=(cls,label)=>`<tr class="${cls}"><th class="band" colspan="${n+1}"><span>${esc(label)}</span></th></tr>`;
 const cols=`<colgroup><col class="n">${'<col>'.repeat(n)}</colgroup>`;
 const cell=(s,d,i)=>{const c=cells[s.id]?.[i]||'',t=d.times[c],sub=t?t[0]:SHOW[c]||'';
  return`<td class="c-${c||'none'}${off[i]?' wk':''}">${edit?`<select data-s="${s.id}" data-i="${i}" aria-label="${esc(s.name)} ${days[i]}">${opts([...new Set(['',...Object.keys(d.times),'X','PH','LEAVE',c])].map(x=>[x,x]),c)}</select>`:`<b>${c==='LEAVE'?'L':c}</b>`}<small>${sub}</small></td>`};
 const stores=[['THE GREAT',depts.filter(d=>d.id==='great'),'great'],['WE ARE YOUNG',depts.filter(d=>d.id!=='great'),'way']];
 const body=stores.map(([store,ds,key])=>{
  const groups=ds.map(d=>[d,staff.filter(s=>s.dept===d.id&&cells[s.id])]).filter(g=>g[1].length);if(!groups.length)return'';
  const count=want=>days.map((_,i)=>groups.reduce((t,[d,p])=>t+p.filter(s=>{const g=E.group(d,cells[s.id][i]);return g&&(!want||g===want||g==='F')}).length,0));
  const sumRow=(label,v,cls='')=>`<tr class="total ${cls}"><th class="name">${label}</th>${v.map((x,i)=>`<td class="${x?'':'zero'}${off[i]?' wk':''}">${x}</td>`).join('')}</tr>`;
  return`<tbody class="store ${key}">${bar('store-h',store)}${groups.map(([d,p])=>(ds.length>1?bar('dept-h',d.name.replace(/ WAY$/,'')):'')+p.map(s=>`<tr class="${s.id===meId?'me':''}"><th class="name" style="--who:${NAMEC[s.name]||'#ccc'}">${esc(s.name)}</th>${days.map((_,i)=>cell(s,d,i)).join('')}</tr>`).join('')).join('')}${sumRow('คนทำงาน',count(),'all')}${sumRow('รอบเช้า',count('E'))}${sumRow('รอบบ่าย',count('L'))}</tbody>`}).join('');
 return`${legend()}<div class="gridwrap" style="--w:${100+44*n}px"><div class="gridhead"><table>${cols}<thead><tr><th class="name">ชื่อ</th>${days.map((d,i)=>`<th class="${off[i]?'wk':''}">${DOW[E.dow(d)]}<br>${+d.slice(8)}</th>`).join('')}</tr></thead></table></div><div class="grid"><table>${cols}${body}</table></div></div>
 <p class="mut">ตัวเลขใต้รหัสกะคือเวลาเข้างาน · กะ F (และกะ C ของ The Great) นับทั้งรอบเช้าและรอบบ่าย</p>
 <details class="times"><summary class="mut">เวลาของแต่ละกะ</summary>${depts.map(d=>`<div class="mut"><b>${esc(d.name)}</b> ${Object.entries(d.times).map(([c,t])=>c+' '+t.join('–')).join(' · ')}</div>`).join('')}</details>`;
}
addEventListener('scroll',e=>{const g=e.target;if(g.classList?.contains('grid'))g.previousElementSibling.scrollLeft=g.scrollLeft},true);
const keepScroll=fn=>{const py=scrollY;const g=$('.grid'),x=g?.scrollLeft,y=g?.scrollTop;fn();const n=$('.grid');if(g&&n){n.scrollLeft=x;n.scrollTop=y}scrollTo(scrollX,py)};

const thaiDay=d=>`${DOW[E.dow(d)]}. ${+d.slice(8)}/${+d.slice(5,7)}`;
/* using this week's regular day off on another date: which day becomes a work day, and is it allowed */
function moveOff(s,day,requests){
 const orig=E.weeklyOff(s,day),streak=6+Math.abs(Date.parse(day)-Date.parse(orig))/864e5;
 const error=orig===day?'วันนี้เป็นวันหยุดประจำของคุณอยู่แล้ว':orig.slice(0,7)!==day.slice(0,7)?'วันหยุดประจำของสัปดาห์นั้นอยู่คนละเดือน ย้ายไม่ได้':requests.some(r=>r.type==='OFF'&&r.day!==day&&['pending','approved'].includes(r.status)&&E.weekStart(r.day)===E.weekStart(day))?'สัปดาห์นี้มีคำขอย้ายวันหยุดอยู่แล้ว':'';
 return{orig,streak,error};
}
const today=()=>new Date(Date.now()+7*36e5).toISOString().slice(0,10);
/* length of service in years, months, days */
function tenure(start,end,now){
 const to=end&&end<now?end:now;if(!start)return'ยังไม่ได้ใส่วันเริ่มงาน';if(start>to)return'ยังไม่เริ่มงาน';
 const[y,m,d]=start.split('-').map(Number),at=n=>{const last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();return Date.UTC(y,m-1+n,Math.min(d,last))},t=Date.parse(to);
 let n=(+to.slice(0,4)-y)*12+(+to.slice(5,7)-m);if(at(n)>t)n--;
 return`${Math.floor(n/12)} ปี ${n%12} เดือน ${Math.round((t-at(n))/864e5)} วัน`;
}
/* salary is kept as a history [{from, amount}] so a raise only affects dates from then on */
const salaryAt=(s,date)=>(s.salary||[]).filter(x=>x.from<=date).sort((a,b)=>b.from.localeCompare(a.from))[0]?.amount;
const hourly=(s,date,divisor)=>{const pay=salaryAt(s,date);return pay?pay/(divisor==='30'?30:E.dates(date.slice(0,7)).length)/8:null};
const baht=n=>n.toLocaleString('th-TH',{maximumFractionDigits:2});
/* why a day needs the admin's special consent ('' = normal day) */
const restricted=(d,cal,black)=>{const c=cal.find(x=>x.date===d),b=black.find(x=>x.date===d);return[b&&'วันห้ามหยุด'+(b.name?' '+b.name:''),c&&'วันนักขัตฤกษ์'+(c.name?' '+c.name:''),E.weekend(d)&&'วัน'+(E.dow(d)?'เสาร์':'อาทิตย์')].filter(Boolean).join(' · ')};
const tag=(r,cal,black)=>{const w=r.type!=='SICK'&&restricted(r.day,cal,black);return w?` <span class="tag">คำขอพิเศษ: ${esc(w)}</span>`:''};

/* ---------- staff (public) ---------- */
let pub,me=null,cred=null;
async function staffView(){
 pub=pub||await rpc('public_info');
 if(!me){
  app.innerHTML=`<div class="card narrow"><h2>ขอวันหยุด / ลา / ดูตาราง</h2><form id="f"><label>ชื่อของคุณ</label><select name="id" required><option value="">เลือกชื่อ</option>${pub.staff.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(pub.cfg.depts.find(d=>d.id===s.dept)?.name)}</option>`).join('')}</select>
  <label>PIN 4 หลัก (ขอจากแอดมิน)</label><input name="pin" type="password" inputmode="numeric" maxlength="6" required><p><button style="width:100%">เข้าดู</button></p></form></div>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);cred={p_staff:f.get('id'),p_pin:f.get('pin')};me=await rpc('staff_call',{...cred,p_action:'load'});staffView()};
  return;
 }
 const s=me.me,t=pub.today,nm=nextMonth(t),dl=pub.cfg.deadline,open=+t.slice(8)<=dl;
 const used=[...E.usedPH(s.id,me.requests,me.schedules),...me.requests.filter(r=>r.type==='PH'&&r.status==='pending').map(r=>r.day)];
 const left=bal(s,t,me.holidays,used.filter(d=>d<=t)),booked=used.filter(d=>d>t).length;
 const months=Object.keys(me.schedules).filter(m=>me.schedules[m].published&&m>=t.slice(0,7)).sort();
 app.innerHTML=`<div class="card narrow"><div class="row" style="justify-content:space-between"><h2>สวัสดี ${esc(s.name)}</h2><button class="sec sm" id="out">ออก</button></div>
 <div>วันหยุดนักขัตฤกษ์คงเหลือ <b>${left}</b> วัน${booked?` <span class="mut">· จองใช้ล่วงหน้าไว้ ${booked} วัน</span>`:''}</div><div>อายุงาน <b>${tenure(s.start,s.end,t)}</b></div><div class="mut">ฟอร์มเดือน ${nm} ${open?'ส่งได้ถึงวันที่ '+dl:'ปิดรับแล้ว'} · แจ้งป่วยได้ตลอด</div>
 <form id="f"><label>ประเภท</label><select name="type">${opts(Object.entries(TYPE).filter(([k])=>open||k==='SICK'),left<1?'LEAVE':'PH')}</select><label>วันที่</label><input name="day" type="date" required><div id="w"></div><label id="nl">หมายเหตุ</label><input name="note" maxlength="200"><p><button id="send" style="width:100%">ส่งคำขอ</button></p></form>
 ${open?`<details><summary class="mut">วันห้ามหยุดของเดือน ${nm} (ส่งเป็นคำขอพิเศษได้)</summary>${E.dates(nm).filter(d=>restricted(d,me.calendar,me.blackout)).map(d=>`<div class="mut">${d} · ${esc(restricted(d,me.calendar,me.blackout))}</div>`).join('')}</details>`:''}</div>
 <div class="card narrow"><h2>คำขอของฉัน</h2>${me.requests.map(r=>`<div class="row">${r.day} · ${TYPE[r.type]} · <b>${STAT[r.status]}</b>${tag(r,me.calendar,me.blackout)}${r.status==='pending'?`<button class="sec sm" data-c="${r.id}">ยกเลิก</button>`:''}</div>`).join('')||'<span class="mut">ยังไม่มี</span>'}</div>
 ${months.map(m=>`<div class="card"><h2>ตาราง ${m}</h2>${grid({month:m,staff:pub.staff,depts:pub.cfg.depts,cells:me.schedules[m].cells,cal:me.calendar,meId:s.id})}</div>`).join('')}`;
 const f=$('#f'),check=()=>{const d=f.day.value,ty=f.type.value,w=[],why=d&&ty!=='SICK'?restricted(d,me.calendar,me.blackout):'';
  if(why)w.push(`<b>คำขอพิเศษ</b> วันนี้เป็น${esc(why)} ซึ่งปกติห้ามหยุด ส่งได้ แต่ต้องรอแอดมินยินยอม กรุณาใส่เหตุผล`);
  if(d&&ty==='OFF'){const m=moveOff(s,d,me.requests);w.push(m.error||`ย้ายวันหยุดของสัปดาห์นี้จาก <b>${thaiDay(m.orig)}</b> มาเป็น <b>${thaiDay(d)}</b> (${thaiDay(m.orig)} ต้องมาทำงาน) และจะมีช่วงทำงานติดกันได้ถึง ${m.streak} วัน`)}
  if(d&&ty==='PH'&&bal(s,d,me.holidays,used)<1)w.push('สิทธิ์ไม่พอสำหรับวันนี้ (ใช้ได้หลังวันหยุดผ่านไปแล้ว)');
  $('#w').innerHTML=w.map(x=>`<div class="warn">${x}</div>`).join('');
  f.note.required=!!why;$('#nl').textContent=why?'เหตุผล (จำเป็น)':'หมายเหตุ';$('#send').textContent=why?'ส่งคำขอพิเศษ':'ส่งคำขอ'};
 f.oninput=check;
 f.onsubmit=async e=>{e.preventDefault();const p=Object.fromEntries(new FormData(f));if(p.type==='OFF'){const m=moveOff(s,p.day,me.requests);if(m.error)return alert(m.error)}if(f.note.required&&!p.note.trim())return alert('วันห้ามหยุดต้องใส่เหตุผล');if(p.type==='PH'&&bal(s,p.day,me.holidays,used)<1)return alert('สิทธิ์วันหยุดนักขัตฤกษ์ไม่พอ');me=await rpc('staff_call',{...cred,p_action:'submit',p});staffView();alert('ส่งคำขอแล้ว')};
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{me=await rpc('staff_call',{...cred,p_action:'cancel',p:{id:b.dataset.c}});staffView()});
 $('#out').onclick=()=>{me=cred=null;staffView()};
}

/* ---------- admin ---------- */
const shownPins={};
let A,tab='sched',month,draft,dirty=false;
const call=async(a,p={})=>rpc('admin_call',{p_token:sessionStorage.getItem('t'),p_action:a,p});
const load=async(a='load',p)=>{A=await call(a,p);A.cfg=A.kv.cfg;A.sch={};for(const k in A.kv)if(k.startsWith('sched:'))A.sch[k.slice(6)]=A.kv[k]};
const setKv=(k,v)=>load('set_kv',{k,v});
const dept=id=>A.cfg.depts.find(d=>d.id===id);
const can=p=>A.me.perms.includes(p);
/* days on which nobody should get a day off unless there is no other way */
const noLeave=()=>Object.fromEntries(['holidays','calendar','blackout'].flatMap(k=>(A.kv[k]||[]).map(x=>[x.date,x.name||'วันห้ามหยุด'])));
const used=(id,skip)=>E.usedPH(id,A.requests.filter(r=>r.id!==skip),A.sch);
const inMonth=m=>A.staff.filter(s=>E.dates(m).some(d=>E.employed(s,d)));
async function saveSched(){await setKv('sched:'+month,draft);dirty=false;draft=structuredClone(A.sch[month])}
function login(){
 app.innerHTML=`<div class="card narrow"><h2>เข้าสู่ระบบแอดมิน</h2><form id="f"><label>ชื่อผู้ใช้ (เจ้าของร้านเว้นว่าง)</label><input name="user" autocapitalize="none" autocomplete="username"><label>รหัสผ่าน</label><input name="pw" type="password" required autocomplete="current-password"><p><button>เข้าสู่ระบบ</button></p></form>
 <details><summary class="mut">ใช้ครั้งแรก: ตั้งรหัสผ่าน</summary><form id="g"><label>รหัสตั้งค่า</label><input name="code" required><label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label><input name="pw" type="password" minlength="8" required><p><button>ตั้งรหัสผ่าน</button></p></form></details></div>`;
 const go=setup=>async e=>{e.preventDefault();const f=new FormData(e.target),d=await rpc('admin_auth',{p_password:f.get('pw'),p_setup:setup?f.get('code').trim():null,p_user:setup?null:f.get('user')});sessionStorage.setItem('t',d.token);A=null;adminView()};
 $('#f').onsubmit=go(false);$('#g').onsubmit=go(true);
}
async function adminView(){
 if(!sessionStorage.getItem('t'))return login();
 if(!A){await load();month=month||nextMonth(new Date(Date.now()+7*36e5).toISOString().slice(0,10))}
 const pend=A.requests.filter(r=>r.status==='pending').length;
 const tabs=[['sched','ตาราง',true],['req','คำขอ'+(pend?` (${pend})`:''),can('req')],['staff','ข้อมูลพนักงาน',can('staff')||can('salary')||can('pin')],['days','วันหยุด',can('days')],['sum','สรุป / OT',true],['set','ตั้งค่า',can('set')],['users','ผู้ใช้และสิทธิ์',A.me.owner],['account','รหัสผ่าน',true]].filter(x=>x[2]);
 if(!tabs.some(x=>x[0]===tab))tab='sched';
 app.innerHTML=`<nav>${tabs.map(([k,l])=>`<button class="${k===tab?'':'sec'}" data-t="${k}">${l}</button>`).join('')}<button class="sec" id="out">ออกจากระบบ${A.me.owner?'':' ('+esc(A.me.username)+')'}</button></nav><div id="v"></div>`;
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;adminView()});
 $('#out').onclick=async()=>{for(const k in shownPins)delete shownPins[k];await call('logout');sessionStorage.removeItem('t');A=null;login()};
 ({sched,req,staff:staffTab,days:daysTab,sum,set:setTab,users:usersTab,account:accountTab})[tab]($('#v'));
}
const monthPick=()=>`<input type="month" id="m" value="${month}">`;
const bindMonth=()=>$('#m').onchange=e=>{if(dirty&&!confirm('มีการแก้ไขที่ยังไม่บันทึก ทิ้งหรือไม่?'))return adminView();month=e.target.value||month;draft=null;dirty=false;adminView()};
function sched(v){
 if(!dirty)draft=A.sch[month]?structuredClone(A.sch[month]):null;
 const list=inMonth(month),cal=A.kv.calendar||[],pend=A.requests.filter(r=>r.status==='pending'&&r.day.startsWith(month)).length;
 const warns=draft?E.check({month,staff:list,depts:A.cfg.depts,cells:draft.cells,schedules:A.sch,requests:A.requests,restrict:noLeave()}):[],edit=can('sched');
 v.innerHTML=`<div class="card"><div class="row noprint">${monthPick()}${edit?'<button id="gen">จัดตารางอัตโนมัติ</button>':''}${draft&&edit?`<button class="sec" id="save">บันทึกร่าง</button><button id="pub">${draft.published?'บันทึกและเผยแพร่อยู่':'เผยแพร่ให้พนักงาน'}</button><button class="sec" id="csv">ดาวน์โหลด CSV</button>`:''}${draft&&!edit?'<button class="sec" id="csv">ดาวน์โหลด CSV</button>':''}</div>
 ${pend?`<div class="warn">มีคำขอรออนุมัติ ${pend} รายการในเดือนนี้ ควรพิจารณาก่อนจัดตาราง</div>`:''}
 <p class="mut">${draft?(dirty?'● ยังไม่บันทึก':draft.published?'เผยแพร่แล้ว':'ร่าง')+' · เปลี่ยนช่องเป็น X / PH / LEAVE แล้วระบบจัดกะของคนที่เหลือในแผนกวันนั้นให้ใหม่':'ยังไม่มีตารางเดือนนี้'}</p>
 ${draft?grid({month,staff:list,depts:A.cfg.depts,cells:{...Object.fromEntries(list.map(s=>[s.id,[]])),...draft.cells},cal,edit}):''}
 </div>${draft?`<div class="card"><h2>จุดที่ต้องตรวจ (${warns.length})</h2><div class="mut">แดง = ต้องแก้หรือตัดสินใจ · เหลือง = ควรดู · น้ำเงิน = ระบบย้ายวันหยุดให้แล้ว</div>${warns.map(w=>`<div class="${w.level}">วันที่ ${w.day} · ${esc(w.text)}</div>`).join('')||'ผ่านทุกกฎ'}</div>`:''}`;
 bindMonth();
 if(edit)$('#gen').onclick=()=>{if(draft&&!confirm('จัดใหม่จะทับตารางเดือนนี้ รวมถึงช่องที่แก้มือ'))return;draft={published:false,ack:{},cells:E.generate({month,staff:list,depts:A.cfg.depts,requests:A.requests,schedules:A.sch,restrict:noLeave()})};dirty=true;adminView();
  const forced=E.check({month,staff:list,depts:A.cfg.depts,cells:draft.cells,schedules:A.sch,requests:A.requests,restrict:noLeave()}).filter(w=>w.text.includes('หยุดตรงกับวันห้ามหยุด'));if(forced.length)alert('มีวันหยุดที่จำเป็นต้องลงในวันห้ามหยุด:\n'+forced.map(w=>'วันที่ '+w.day+' · '+w.text).join('\n'))};
 if(!draft)return;
 if(edit)$('#save').onclick=async()=>{await saveSched();adminView()};
 if(edit)$('#pub').onclick=async()=>{const red=warns.filter(w=>w.level==='red').length;if(red&&!confirm(`ยังมีคำเตือนสีแดง ${red} รายการ เผยแพร่เลยหรือไม่?`))return;draft.published=true;await saveSched();adminView()};
 $('#csv').onclick=()=>{const rows=[['ชื่อ',...E.dates(month)],...list.map(s=>[s.name,...(draft.cells[s.id]||[])])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));a.download=`way-${month}.csv`;a.click()};
 v.querySelectorAll('[data-s]').forEach(el=>el.onchange=()=>{const{s,i}=el.dataset;draft.cells[s]=draft.cells[s]||Array(E.dates(month).length).fill('');draft.cells[s][+i]=el.value;
  if(E.isOff(el.value))E.redoDay(month,+i,dept(A.staff.find(x=>x.id===s).dept),list,draft.cells,A.sch);dirty=true;keepScroll(adminView)});
}
/* put an approved leave into an existing schedule and re-plan that department for the day */
async function applyLeave(r){
 const m=r.day.slice(0,7),sc=structuredClone(A.sch[m]),s=A.staff.find(x=>x.id===r.staff_id);if(!sc?.cells[s.id])return;
 const i=+r.day.slice(8)-1,d=dept(s.dept),list=inMonth(m);let back='';
 sc.cells[s.id][i]=r.type==='PH'?'PH':r.type==='OFF'?'X':'LEAVE';
 if(r.type==='OFF'){const o=E.weeklyOff(s,r.day),j=+o.slice(8)-1;if(o.slice(0,7)===m&&sc.cells[s.id][j]==='X'){sc.cells[s.id][j]='?';E.redoDay(m,j,d,list,sc.cells,A.sch);back=`\nและ ${s.name} มาทำงาน ${thaiDay(o)} กะ ${sc.cells[s.id][j]}`}}
 const n=E.redoDay(m,i,d,list,sc.cells,A.sch);await setKv('sched:'+m,sc);draft=null;dirty=false;
 const who=list.filter(x=>x.dept===d.id&&!E.isOff(sc.cells[x.id]?.[i])).map(x=>`${x.name} กะ ${sc.cells[x.id][i]}`).join(', ');
 alert((n?`ปรับตารางแล้ว กรุณาแจ้ง: ${who}`:`เตือน: ${d.name} ไม่มีคนทำงานวันที่ ${r.day} ต้องเรียกคนมาแทน`)+back);
}
function req(v){
 const name=id=>A.staff.find(s=>s.id===id)?.name;
 const row=r=>`<tr><td>${r.day}</td><td>${esc(name(r.staff_id))}</td><td>${TYPE[r.type]}${tag(r,A.kv.calendar||[],A.kv.blackout||[])}</td><td>${esc(r.note)}</td><td>${STAT[r.status]}</td><td>${r.status==='pending'?`<button class="sm" data-ok="${r.id}">อนุมัติ</button> <button class="sm sec" data-no="${r.id}">ไม่อนุมัติ</button>`:`<button class="sm sec" data-no="${r.id}">ยกเลิก</button>`}</td></tr>`;
 v.innerHTML=`<div class="card"><h2>บันทึกลา / ป่วยแทนพนักงาน (อนุมัติทันที)</h2><form id="f" class="row"><select name="staff_id">${opts(A.staff.map(s=>[s.id,s.name]))}</select><select name="type">${opts([['SICK','ลาป่วย'],['LEAVE','ลากิจ'],['PH','วันหยุดนักขัตฤกษ์'],['OFF','ย้ายวันหยุดประจำสัปดาห์']])}</select><input type="date" name="day" required><input name="note" placeholder="หมายเหตุ"><button>บันทึก</button></form></div>
 <div class="card"><h2>คำขอ</h2><div class="scroll"><table><tr><th>วันที่</th><th>ชื่อ</th><th>ประเภท</th><th>หมายเหตุ</th><th>สถานะ</th><th></th></tr>${[...A.requests].sort((a,b)=>(b.status==='pending')-(a.status==='pending')||b.day.localeCompare(a.day)).map(row).join('')}</table></div></div>`;
 const warn=(r,skip)=>{const s=A.staff.find(x=>x.id===r.staff_id),w=[];
  const why=r.type!=='SICK'&&restricted(r.day,A.kv.calendar||[],A.kv.blackout||[]);if(why)w.push('คำขอพิเศษ ตรงกับ'+why+(r.note?'\nเหตุผล: '+r.note:''));
  if(r.type==='PH'&&bal(s,r.day,A.kv.holidays,used(s.id,skip))<1)w.push('สิทธิ์วันนักขัตฤกษ์ไม่พอ');
  if(r.type==='OFF'){const m=moveOff(s,r.day,A.requests.filter(q=>q.staff_id===s.id&&q.id!==skip));if(m.error){alert(m.error);return false}w.push(`ย้ายวันหยุดประจำจาก ${thaiDay(m.orig)} มา ${thaiDay(r.day)} จะมีช่วงทำงานติดกันได้ถึง ${m.streak} วัน (กฎหมายแรงงานให้ไม่เกิน 6 วัน)`)}
  const other=A.staff.filter(x=>x.dept===s.dept&&x.id!==s.id);
  const off=other.filter(x=>A.requests.some(q=>q.staff_id===x.id&&q.day===r.day&&q.status==='approved')||E.isOff(A.sch[r.day.slice(0,7)]?.cells[x.id]?.[+r.day.slice(8)-1]||'F')||String(x.off)===String(E.dow(r.day)));
  if(off.length)w.push('คนในแผนกที่หยุดวันเดียวกัน: '+off.map(x=>x.name).join(', '));
  if(other.length===1)w.push(off.length?'ไม่มีคนทำงานในแผนก':other[0].name+' ต้องเข้ากะ F');
  return!w.length||confirm(w.join('\n')+'\n\nยินยอมให้หยุดหรือไม่?')};
 $('#f').onsubmit=async e=>{e.preventDefault();const p=Object.fromEntries(new FormData(e.target));if(!warn(p))return;await load('add_request',p);await applyLeave(p);adminView()};
 v.querySelectorAll('[data-ok]').forEach(b=>b.onclick=async()=>{const r=A.requests.find(x=>x.id==b.dataset.ok);if(!warn(r,r.id))return;await load('decide',{id:r.id,status:'approved'});await applyLeave(r);adminView()});
 v.querySelectorAll('[data-no]').forEach(b=>b.onclick=async()=>{const r=A.requests.find(x=>x.id==b.dataset.no);if(r.status==='approved'&&!confirm('ยกเลิกคำขอนี้? ถ้ามีตารางแล้ว ต้องแก้ช่องในตารางเอง'))return;await load('decide',{id:r.id,status:'rejected'});adminView()});
}
function staffTab(v){
 const t=today(),edit=can('staff'),pay=can('salary'),divisor=A.kv.pay?.divisor||'actual',dis=edit?'':'disabled';
 const field=(label,html)=>`<label>${label}${html}</label>`;
 const salaryBox=s=>{if(!pay)return'';const hist=[...(s.salary||[])].sort((a,b)=>b.from.localeCompare(a.from)),now=salaryAt(s,t),h=hourly(s,t,divisor);
  return`<div class="salary">${s.id?`<div>เงินเดือนปัจจุบัน <b>${now?baht(now)+' บาท':hist.length?'ยังไม่ถึงวันที่มีผล':'ยังไม่ได้ใส่'}</b></div>${h?`<div class="mut">ค่าจ้าง/ชม. เดือนนี้ ${baht(h)} บาท · OT ×1.5 = ${baht(h*1.5)} บาท</div>`:''}`:''}
  <div class="two">${field(s.id?'เงินเดือนใหม่ (บาท)':'เงินเดือน (บาท)','<input type="number" min="0" data-f="amount">')}${field('มีผลตั้งแต่',`<input type="date" data-f="from" value="${t.slice(0,8)}01">`)}</div>
  ${hist.length?`<details><summary class="mut">ประวัติเงินเดือน (${hist.length})</summary>${hist.map(x=>`<div class="row mut">ตั้งแต่ ${x.from}: ${baht(x.amount)} บาท <button class="sm sec" data-drop="${x.from}">ลบ</button></div>`).join('')}</details>`:''}</div>`};
 const card=s=>`<div class="emp" data-id="${s.id||''}">${s.id?`<div class="mut">อายุงาน <b>${tenure(s.start,s.end,t)}</b> · นักขัตฤกษ์คงเหลือ ${bal(s,t,A.kv.holidays,used(s.id).filter(d=>d<=t))} วัน${used(s.id).some(d=>d>t)?` · จองล่วงหน้า ${used(s.id).filter(d=>d>t).length} วัน`:''}</div>`:'<b>เพิ่มพนักงานใหม่</b>'}
  <div class="two">${field('ชื่อ',`<input data-f="name" value="${esc(s.name)}" ${dis}>`)}${field('แผนก',`<select data-f="dept" ${dis}>${opts(A.cfg.depts.map(d=>[d.id,d.name]),s.dept)}</select>`)}
  ${field('วันหยุดประจำสัปดาห์',`<select data-f="off" ${dis}>${opts(DOW.map((d,i)=>[i,d]),s.off??1)}</select>`)}
  ${field('วันเริ่มงาน',`<input type="date" data-f="start" value="${esc(s.start)}" ${dis}>`)}${field('วันทำงานสุดท้าย (ลาออก)',`<input type="date" data-f="end" value="${esc(s.end)}" ${dis}>`)}</div>
  ${salaryBox(s)}
  <div class="row">${edit||pay?'<button class="sm" data-save>บันทึก</button>':''}${s.id&&can('pin')?`<input data-pinv inputmode="numeric" maxlength="4" size="5" placeholder="PIN" aria-label="PIN ใหม่"><button class="sm sec" data-pin>${s.has_pin?'เปลี่ยน PIN':'ตั้ง PIN'}</button>`:''}</div>${shownPins[s.id]&&can('pin')?`<div class="warn">PIN ที่เพิ่งตั้ง: <b>${esc(shownPins[s.id])}</b></div>`:''}</div>`;
 v.innerHTML=`<div class="card"><h2>ข้อมูลพนักงาน</h2>${pay?`<label>ค่าจ้างรายชั่วโมง = เงินเดือน ÷ จำนวนวัน ÷ 8 ชม.</label><select id="divisor">${opts([['actual','หารจำนวนวันจริงของเดือน (28–31 วัน)'],['30','หาร 30 วันทุกเดือน (ตามกฎหมายแรงงาน)']],divisor)}</select>`:''}
 <div class="emps">${A.staff.map(card).join('')}${edit?card({}):''}</div></div>`;
 if(pay)$('#divisor').onchange=async e=>{await setKv('pay',{divisor:e.target.value});adminView()};
 v.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{const tr=b.closest('.emp'),id=tr.dataset.id||null,old=A.staff.find(s=>s.id===id)||{},g=k=>tr.querySelector(`[data-f=${k}]`)?.value;
  if(!g('name').trim())return alert('ใส่ชื่อก่อน');
  const data={name:g('name').trim(),dept:g('dept'),off:+g('off'),start:g('start'),end:g('end'),adj:old.adj||{}};
  if(pay){data.salary=old.salary||[];if(g('amount')){if(!(+g('amount')>0)||!g('from'))return alert('ใส่เงินเดือนและวันที่มีผลให้ครบ');data.salary=[...data.salary.filter(x=>x.from!==g('from')),{from:g('from'),amount:+g('amount')}]}}
  if(edit&&String(data.off)!==String(old.off)){
   if(data.off%6===0&&!confirm('เลือกหยุดประจำเป็นเสาร์/อาทิตย์ ยืนยันหรือไม่?'))return;
   if(A.staff.some(s=>s.id!==id&&s.dept===data.dept&&+s.off===data.off&&!s.end)&&!confirm('มีคนในแผนกหยุดวันเดียวกัน ยืนยันหรือไม่?'))return}
  await load('save_staff',{id,data});adminView();alert('บันทึกแล้ว')});
 v.querySelectorAll('[data-drop]').forEach(b=>b.onclick=async()=>{const id=b.closest('.emp').dataset.id,s=A.staff.find(x=>x.id===id);if(!confirm('ลบประวัติเงินเดือนรายการนี้?'))return;const{id:_,has_pin,...data}=s;data.salary=s.salary.filter(x=>x.from!==b.dataset.drop);await load('save_staff',{id,data});adminView()});
 v.querySelectorAll('[data-pin]').forEach(b=>b.onclick=async()=>{const tr=b.closest('.emp'),id=tr.dataset.id,s=A.staff.find(x=>x.id===id),val=tr.querySelector('[data-pinv]').value.trim();
  if(val&&!/^\d{4}$/.test(val))return alert('PIN ต้องเป็นตัวเลข 4 หลัก');
  if(!val&&!confirm('ไม่ได้พิมพ์ PIN ให้ระบบสุ่มให้หรือไม่?'))return;
  if(s.has_pin&&!confirm('PIN เดิมจะใช้ไม่ได้ ยืนยันหรือไม่?'))return;
  const{pin}=await call('set_pin',{id,pin:val||null});shownPins[id]=pin;alert(`PIN ของ ${s.name} คือ ${pin}`);await load();adminView()});
}
const PERMS=[['sched','จัดตาราง แก้ไข และเผยแพร่'],['req','อนุมัติคำขอหยุด/ลา'],['staff','แก้ข้อมูลพนักงาน (แผนก วันหยุดประจำ วันเริ่มงาน)'],['pin','ตั้ง PIN พนักงาน'],['days','ตั้งวันหยุดบริษัทและวันห้ามหยุด'],['set','ตั้งค่าเวลากะ'],['salary','เห็นและแก้เงินเดือน / เงิน OT']];
function usersTab(v){
 const box=u=>`<div class="emp" data-id="${u.id||''}">${u.id?`<b>${esc(u.username)}</b>`:'<b>เพิ่มบัญชีใหม่</b><label>ชื่อผู้ใช้ (อังกฤษ/ตัวเลข)<input data-f="username" autocapitalize="none" autocomplete="off"></label>'}
  <label>${u.id?'รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)':'รหัสผ่าน (อย่างน้อย 8 ตัว)'}<input type="password" data-f="password" autocomplete="new-password"></label>
  ${PERMS.map(([k,l])=>`<label class="check"><input type="checkbox" value="${k}" ${(u.perms||['sched','req','staff','pin','days']).includes(k)?'checked':''}> ${l}</label>`).join('')}
  <div class="row"><button class="sm" data-save>บันทึก</button>${u.id?'<button class="sm sec" data-del>ลบบัญชี</button>':''}</div></div>`;
 v.innerHTML=`<div class="card"><h2>ผู้ใช้และสิทธิ์</h2><p class="mut">บัญชีเจ้าของ (เข้าโดยเว้นชื่อผู้ใช้) เห็นและทำได้ทุกอย่าง บัญชีด้านล่างทำได้เฉพาะสิทธิ์ที่ติ๊ก การติ๊กสิทธิ์ใหม่มีผลทันที</p><div class="emps">${A.users.map(box).join('')}${box({})}</div></div>`;
 v.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{const c=b.closest('.emp'),id=c.dataset.id||null,perms=[...c.querySelectorAll('[type=checkbox]:checked')].map(x=>x.value);
  if(perms.includes('salary')&&!confirm('บัญชีนี้จะเห็นเงินเดือนพนักงานทุกคน ยืนยันหรือไม่?'))return;
  await load('save_user',{id,username:c.querySelector('[data-f=username]')?.value,password:c.querySelector('[data-f=password]').value,perms});adminView();alert('บันทึกแล้ว')});
 v.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('ลบบัญชีนี้?'))return;await load('delete_user',{id:b.closest('.emp').dataset.id});adminView()});
}
function accountTab(v){
 v.innerHTML=`<div class="card narrow"><h2>เปลี่ยนรหัสผ่านของฉัน</h2><form id="f"><label>รหัสผ่านเดิม</label><input name="old" type="password" required autocomplete="current-password"><label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label><input name="new" type="password" minlength="8" required autocomplete="new-password"><p><button>เปลี่ยนรหัสผ่าน</button></p></form></div>`;
 $('#f').onsubmit=async e=>{e.preventDefault();await call('password',Object.fromEntries(new FormData(e.target)));e.target.reset();alert('เปลี่ยนรหัสผ่านแล้ว')};
}
function daysTab(v){
 const kinds=[['holidays','วันหยุดบริษัท (ใช้คิดสิทธิ์ PH)','ใส่ตามประกาศแต่ละปี (กฎหมายกำหนดอย่างน้อย 13 วัน)'],['calendar','วันนักขัตฤกษ์ตามปฏิทินไทย','ขอหยุดได้ แต่ต้องยินยอมพิเศษ ควรตรวจกับประกาศราชการ'],['blackout','วันห้ามหยุดพิเศษ','พนักงานส่งได้เป็นคำขอพิเศษ ต้องให้แอดมินยินยอม']];
 v.innerHTML=kinds.map(([k,title,help])=>{const l=A.kv[k]||[],yr={};l.forEach(x=>yr[x.date.slice(0,4)]=(yr[x.date.slice(0,4)]||0)+1);return`<div class="card"><h2>${title}</h2><div class="mut">${help} · บรรทัดละ 1 วัน เช่น 2027-04-13 สงกรานต์ ${Object.entries(yr).map(([y,n])=>`· ปี ${y}: ${n} วัน`).join(' ')}</div><textarea id="${k}">${esc(l.map(x=>x.date+' '+(x.name||'')).join('\n'))}</textarea><button data-k="${k}">บันทึก</button></div>`}).join('');
 v.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{const out=[];for(const line of $('#'+b.dataset.k).value.split('\n').map(x=>x.trim()).filter(Boolean)){const m=line.match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/);if(!m||isNaN(Date.parse(m[1])))return alert('รูปแบบไม่ถูก: '+line);out.push({date:m[1],name:m[2]})}await setKv(b.dataset.k,out.sort((a,b)=>a.date.localeCompare(b.date)));adminView();alert('บันทึกแล้ว')});
}
function sum(v){
 const sc=A.sch[month],list=inMonth(month),f=[],pay=can('salary'),divisor=A.kv.pay?.divisor||'actual';
 const rows=sc?list.map(s=>{const d=dept(s.dept),c=sc.cells[s.id]||[],n={E:0,L:0,F:0};let we=0,ot=0,money=0,unpaid=false;
  c.forEach((x,i)=>{const g=E.group(d,x),date=E.dates(month)[i];if(g)n[g]++;if(['X','PH','LEAVE'].includes(x)&&E.weekend(date))we++;const o=E.ot(d,x);if(o){ot+=o;f.push({s,date,o});if(pay){const h=hourly(s,date,divisor);if(h)money+=o*h*1.5;else unpaid=true}}});
  return`<tr><td class="name">${esc(s.name)}</td><td>${n.E}</td><td>${n.L}</td><td>${n.F}</td><td>${we}</td><td>${ot}</td>${pay?`<td>${unpaid?'ยังไม่ได้ใส่เงินเดือน':baht(money)}</td>`:''}</tr>`}).join(''):'';
 v.innerHTML=`<div class="card">${monthPick()}${sc?`<div class="scroll"><table><tr><th>ชื่อ</th><th>เช้า</th><th>บ่าย</th><th>ควง F</th><th>หยุดเสาร์อาทิตย์</th><th>OT (ชม.)</th>${pay?'<th>เงิน OT ×1.5 (บาท)</th>':''}</tr>${rows}</table></div><p class="mut">คิดจากตารางที่บันทึกแล้ว หักพัก 1 ชม. ส่วนที่เกิน 8 ชม. เป็น OT${pay?` · ค่าจ้าง/ชม. = เงินเดือน ÷ ${divisor==='30'?30:E.dates(month).length} วัน ÷ 8`:''}</p>`:'<p>ยังไม่มีตารางที่บันทึกของเดือนนี้</p>'}</div>
 ${f.length?`<div class="card"><h2>ความยินยอมทำ OT</h2>${f.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>`<div><label style="display:inline"><input type="checkbox" ${can('sched')?'':'disabled'} data-a="${x.s.id}|${x.date}" ${sc.ack?.[x.s.id+'|'+x.date]?'checked':''}> ${x.date} · ${esc(x.s.name)} · ${x.o} ชม. · พนักงานรับทราบและยินยอม</label></div>`).join('')}</div>`:''}`;
 bindMonth();
 v.querySelectorAll('[data-a]').forEach(c=>c.onchange=async()=>{const n=structuredClone(A.sch[month]);n.ack={...n.ack,[c.dataset.a]:c.checked};await setKv('sched:'+month,n);adminView()});
}
function setTab(v){
 v.innerHTML=`<div class="card"><h2>ตั้งค่า</h2><label>ปิดรับฟอร์มเดือนถัดไปวันที่</label><input type="number" id="dl" min="1" max="31" value="${A.cfg.deadline}"><p class="mut">แนะนำวันที่ 20 เพื่อให้มีเวลาจัดตาราง โดยเฉพาะเดือนกุมภาพันธ์</p>
 ${A.cfg.depts.map((d,i)=>`<h2>${esc(d.name)}</h2><div class="row">${Object.entries(d.times).map(([c,t])=>`<label>${c} <input type="time" data-d="${i}" data-c="${c}" data-x="0" value="${t[0]}">–<input type="time" data-d="${i}" data-c="${c}" data-x="1" value="${t[1]}"></label>`).join('')}</div>${d.swapOn!=null?`<label>แผนก 2 คน สลับเช้า/บ่ายพร้อมกันทุกวัน</label><select data-sw="${i}">${opts(DOW.map((x,n)=>[n,x]),d.swapOn)}</select>`:''}${d.weekendShift?`<p class="mut">เสาร์อาทิตย์เข้ากะ ${d.weekendShift} · วันธรรมดาเข้ากะ ${d.late}</p>`:''}${d.oneMorning?`<p class="mut">มีคนเข้ากะ ${d.morning} วันละ 1 คน ที่เหลือกะ ${d.late}</p>`:''}`).join('')}<p><button id="sv">บันทึก</button></p></div>${A.me.owner?`<div class="card"><h2>สำรองข้อมูล</h2><p class="mut">ดาวน์โหลดข้อมูลพนักงาน เงินเดือน คำขอ วันหยุด การตั้งค่า ตารางทุกเดือน และรายชื่อบัญชีผู้ช่วย เป็นไฟล์เดียว (ไม่รวม PIN และรหัสผ่าน) ไฟล์นี้มีเงินเดือน เก็บในที่ที่คุณเปิดได้คนเดียว</p><button id="bk">สำรองข้อมูลทั้งหมด</button></div>`:''}`;
 if($('#bk'))$('#bk').onclick=backup;
 $('#sv').onclick=async()=>{const c=structuredClone(A.cfg);c.deadline=Math.min(31,Math.max(1,+$('#dl').value||28));v.querySelectorAll('[data-c]').forEach(e=>{if(e.value)c.depts[e.dataset.d].times[e.dataset.c][+e.dataset.x]=e.value});v.querySelectorAll('[data-sw]').forEach(e=>c.depts[e.dataset.sw].swapOn=+e.value);await setKv('cfg',c);alert('บันทึกแล้ว');adminView()};
}
async function backup(){
 const d=await rpc('admin_backup',{p_token:sessionStorage.getItem('t')});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));
 a.download='way-backup-'+new Date(Date.now()+7*36e5).toISOString().slice(0,16).replace('T','-').replace(':','')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function route(){const ad=location.hash==='#admin';$('#switch').textContent=ad?'หน้าพนักงาน':'แอดมิน';$('#switch').href=ad?'#':'#admin';(ad?adminView():staffView()).catch?.(e=>console.error(e))}
/* every password / PIN box gets a show-hide button */
function addEyes(){document.querySelectorAll('input[type=password]:not([data-eye])').forEach(i=>{i.dataset.eye=1;const w=document.createElement('span'),b=document.createElement('button');w.className='pw';b.type='button';b.className='sec sm';b.textContent='แสดง';
 b.onclick=()=>{const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'ซ่อน':'แสดง'};i.replaceWith(w);w.append(i,b)})}
new MutationObserver(addEyes).observe(app,{childList:true,subtree:true});
addEventListener('hashchange',route);route();
