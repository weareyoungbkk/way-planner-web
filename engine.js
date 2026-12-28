(function(g){
const OFF=['X','PH','LEAVE',''];
const isOff=c=>OFF.includes(c||'');
const ymd=d=>d.toISOString().slice(0,10);
const dates=m=>{const[y,mm]=m.split('-').map(Number);return Array.from({length:new Date(Date.UTC(y,mm,0)).getUTCDate()},(_,i)=>ymd(new Date(Date.UTC(y,mm-1,i+1))))};
const dow=d=>new Date(d+'T00:00:00Z').getUTCDay();
const weekend=d=>dow(d)%6===0;
const prevMonth=m=>{const[y,mm]=m.split('-').map(Number);return ymd(new Date(Date.UTC(y,mm-2,1))).slice(0,7)};
const employed=(s,d)=>(!s.start||d>=s.start)&&(!s.end||d<=s.end);
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
function hours(dept,code){const t=dept.times[code];return t?(mins(t[1])-mins(t[0]))/60-1:0}
const ot=(dept,code)=>Math.max(0,hours(dept,code)-8);
const group=(dept,c)=>c===dept.full||c==='F'?'F':c===dept.late?'L':(c===dept.morning||c===dept.extra)?'E':null;
/* PH usable on `date`: company holidays already passed this year (+31 Dec of last year) minus used */
function balance(s,date,holidays,usedDates){
 const y=date.slice(0,4), carry=(y-1)+'-12-31';
 const earned=holidays.filter(h=>(h.date.startsWith(y)||h.date===carry)&&h.date<date&&employed(s,h.date)).length;
 const used=[...new Set(usedDates)].filter(d=>d.startsWith(y)).length;
 return earned+Number((s.adj||{})[y]||0)-used;
}
function usedPH(id,requests,schedules){
 const u=requests.filter(r=>(!r.staff_id||r.staff_id===id)&&r.type==='PH'&&r.status==='approved').map(r=>r.day);
 for(const[m,sc]of Object.entries(schedules||{}))(sc.cells?.[id]||[]).forEach((c,i)=>{if(c==='PH')u.push(dates(m)[i])});
 return [...new Set(u)];
}
/* Shift rule: a person keeps the same shift (A or D, B or C) until their next day off, then switches.
   The extra weekend shift (B at the bar) may be slotted in without counting as a switch. */
const fresh=()=>({base:null,due:false,offPrev:false,prev:'',E:0,L:0,F:0,B:0});
function step(dept,p,code){
 const q={...p};
 if(isOff(code)){q.offPrev=true;q.due=true;q.prev=code;return q}
 const g=group(dept,code);if(g)q[g]++;
 if(code===dept.extra)q.B++;
 if(code===dept.morning||code===dept.late){if(q.base!==code){q.due=false;q.base=code}}
 if(code!==dept.extra)q.offPrev=false;q.prev=code;return q;
}
function price(dept,p,code){
 let c=0;
 if(code===dept.morning||code===dept.late){
  if(p.base&&p.base!==code)c+=!p.due?100:p.offPrev?0:25;
  else if(p.base&&p.due)c+=8;
 }
 const g=group(dept,code),prev=group(dept,p.prev);
 if(g==='E'&&(prev==='L'||prev==='F'))c+=4;
 if(code===dept.extra)c+=(p.base===dept.late?1:0)+p.B*1.5;
 const diff=(p.E+(g==='E'?1:0))-(p.L+(g==='L'?1:0));
 return c+(g==='F'?0:dept.oneMorning?Math.abs((p.E+(g==='E'?1:0))*2-(p.L+(g==='L'?1:0)))*.3:Math.abs(diff)*.3);
}
/* every valid set of codes for n people working the same day */
function options(dept,n,date){
 if(!n)return[[]];
 const both=[dept.morning,dept.late];
 if(dept.weekendShift)return[Array(n).fill(weekend(date)?dept.weekendShift:dept.late)];
 if(dept.rotate)return Array.from({length:n},()=>both).reduce((r,set)=>r.flatMap(x=>set.map(c=>[...x,c])),[[]]);
 if(n===1)return[[dept.full||dept.morning]];
 if(dept.oneMorning)return Array.from({length:n},(_,i)=>Array.from({length:n},(_,k)=>k===i?dept.morning:dept.late));
 const extraDay=dept.extra&&weekend(date)&&n>=3;
 const codes=extraDay?[...both,dept.extra]:both;
 let out=[[]];
 for(let i=0;i<n;i++)out=out.flatMap(x=>codes.map(c=>[...x,c]));
 return out.filter(x=>x.includes(dept.morning)&&x.includes(dept.late)&&(!extraDay||x.filter(c=>c===dept.extra).length===1));
}
/* one more afternoon person is preferred over one more morning person */
const shape=(dept,set)=>dept.rotate||set.length<3?0:set.filter(c=>c===dept.morning).length>set.filter(c=>c===dept.late).length?1.5:0;
/* plan a whole month for one department: keep the cheapest few hundred partial schedules */
function planDept(dept,ids,start,dayCount,ds,cells){
 let beam=[{cost:0,st:ids.map(id=>start[id]),path:null}];
 for(let i=0;i<dayCount;i++){
  const work=ids.map((id,k)=>isOff(cells[id][i])?-1:k).filter(k=>k>=0);
  const opts_=options(dept,work.length,ds[i]),next=new Map();
  for(const node of beam)for(const set of opts_){
   let cost=node.cost+shape(dept,set);const st=node.st.slice();
   ids.forEach((id,k)=>{const w=work.indexOf(k),code=w<0?cells[id][i]:set[w];if(w>=0)cost+=price(dept,node.st[k],code);st[k]=step(dept,node.st[k],code)});
   const key=st.map(q=>[q.base,q.due,q.offPrev,q.prev,q.E-q.L,q.B].join()).join('|'),old=next.get(key);
   if(!old||cost<old.cost)next.set(key,{cost,st,path:{set,work,up:node.path}});
  }
  beam=[...next.values()].sort((a,b)=>a.cost-b.cost).slice(0,600);
 }
 let path=beam[0].path;
 for(let i=dayCount-1;i>=0;i--){path.work.forEach((k,w)=>cells[ids[k]][i]=path.set[w]);path=path.up}
}
/* two-person departments with `swapOn`: both change shift together every week on that weekday,
   continuing from whatever the last schedule had */
function pairShifts(dept,people,date,past){
 const block=d=>Math.floor((Date.parse(d)/864e5+4-dept.swapOn)/7),ids=people.map(s=>s.id).sort();
 let ref=null;
 for(const[d,row]of past){
  for(const[k,id]of ids.entries()){const c=row[id];if(c===dept.morning||c===dept.late)ref={d,early:c===dept.morning?k:1-k}}
  if(d>=date)break;
 }
 const early=ref?(ref.early+block(date)-block(ref.d)+1000)%2:0;
 return Object.fromEntries(ids.map((id,k)=>[id,k===early?dept.morning:dept.late]));
}
const history=(month,people,schedules,cells,upTo)=>{
 const rows=[],pm=prevMonth(month);
 dates(pm).forEach((d,i)=>rows.push([d,Object.fromEntries(people.map(s=>[s.id,schedules?.[pm]?.cells?.[s.id]?.[i]]))]));
 if(cells)dates(month).slice(0,upTo).forEach((d,i)=>rows.push([d,Object.fromEntries(people.map(s=>[s.id,cells[s.id]?.[i]]))]));
 return rows;
};
const weekStart=d=>ymd(new Date(Date.parse(d)-((dow(d)+6)%7)*864e5));
/* the regular weekly day off that falls in the same Monday-Sunday week as `date` */
const weeklyOff=(s,date)=>ymd(new Date(Date.parse(weekStart(date))+((Number(s.off)+6)%7)*864e5));
const addDays=(d,n)=>ymd(new Date(Date.parse(d)+n*864e5));
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
/* Days off: exactly one weekly day off per Monday-Sunday week, counted across month boundaries.
   It moves away from no-leave days (`restrict`: date -> reason) to the least disruptive day of that week. */
function planOffs(month,people,requests,schedules,restrict){
 const ds=dates(month),first=ds[0],last=ds[ds.length-1],prev=prevMonth(month),before=dates(prev),off={},code={},mine={};
 for(const s of people){
  off[s.id]=new Set();code[s.id]={};
  (schedules?.[prev]?.cells?.[s.id]||[]).forEach((c,i)=>{code[s.id][before[i]]=c;if(isOff(c))off[s.id].add(before[i])});
  mine[s.id]=requests.filter(r=>r.staff_id===s.id&&r.status==='approved');
  for(const d of ds){
   const r=mine[s.id].find(r=>r.day===d);
   const c=!employed(s,d)?'':r?(r.type==='PH'?'PH':r.type==='OFF'?'X':'LEAVE'):null;
   if(c!==null){code[s.id][d]=c;off[s.id].add(d)}
  }
 }
 for(let w=weekStart(first);w<=last;w=addDays(w,7)){
  const week=[0,1,2,3,4,5,6].map(n=>addDays(w,n)),days=week.filter(d=>d>=first&&d<=last);
  const due=people.filter(s=>{
   if(mine[s.id].some(r=>r.type==='OFF'&&weekStart(r.day)===w))return false;
   if(week.some(d=>d<first&&code[s.id][d]==='X'))return false;
   return weeklyOff(s,w)<=last&&days.some(d=>employed(s,d));
  });
  /* choose this week's days for the whole department together (every combination; departments are small) */
  const choices=due.map(s=>{
   const pref=weeklyOff(s,w),next=addDays(pref,7);
   const list=days.filter(d=>!off[s.id].has(d)&&employed(s,d)).map(d=>{
    let run=0;for(let x=addDays(d,-1);run<14&&(x>=first||x in code[s.id])&&!off[s.id].has(x);x=addDays(x,-1))run++;
    return{d,cost:(restrict[d]?1000:0)+20*Math.max(0,run-6)+20*Math.max(0,gap(d,next)-7)+(d!==pref&&weekend(d)?30:0)+Math.abs(gap(pref,d))};
   }).sort((a,b)=>a.cost-b.cost);
   return{s,list:due.length>4?list.slice(0,3):list};
  }).filter(c=>c.list.length);
  const crowd=d=>{const there=people.filter(s=>employed(s,d)),away=there.filter(s=>off[s.id].has(d)).length,left=there.length-away;
   return !away?0:!left?(there.length>1?500:0):left===1&&there.length>2?150:0};
  let best=[],low=1e9;
  const pick=(k,cost,chosen)=>{
   if(cost>=low)return;
   if(k===choices.length){const total=cost+days.reduce((t,d)=>t+crowd(d),0);if(total<low){low=total;best=chosen}return}
   const{s,list}=choices[k];
   for(const c of list){off[s.id].add(c.d);pick(k+1,cost+c.cost,[...chosen,c.d]);off[s.id].delete(c.d)}
  };
  pick(0,0,[]);
  best.forEach((d,k)=>{const s=choices[k].s;off[s.id].add(d);code[s.id][d]='X'});
 }
 return code;
}
function generate({month,staff,depts,requests,schedules,restrict={}}){
 const ds=dates(month),cells={},start={};
 const hist=[prevMonth(prevMonth(prevMonth(month))),prevMonth(prevMonth(month)),prevMonth(month)];
 for(const dept of depts){
  const people=staff.filter(s=>s.dept===dept.id);
  for(const s of people){
   let q=fresh();for(const m of hist)for(const c of (schedules?.[m]?.cells?.[s.id]||[]))if(c)q=step(dept,q,c);
   start[s.id]={...q,E:0,L:0,F:0,B:q.B};
  }
  /* 1) who is off each day */
  const code=planOffs(month,people,requests,schedules,restrict);
  for(const s of people)cells[s.id]=ds.map(d=>d in code[s.id]?code[s.id][d]:'?');
  /* 2) which shift each working person takes */
  if(dept.swapOn!=null&&people.length===2){
   const past=history(month,people,schedules);
   ds.forEach((date,i)=>{const a=pairShifts(dept,people,date,past),work=people.filter(s=>!isOff(cells[s.id][i]));
    work.forEach(s=>cells[s.id][i]=work.length===1?dept.full||a[s.id]:a[s.id])});
  }else if(people.length)planDept(dept,people.map(s=>s.id),start,ds.length,ds,cells);
 }
 return cells;
}
/* after a sick call, leave or manual change: re-plan one department for one day, moving people as little as possible */
function redoDay(month,i,dept,staff,cells,schedules){
 const people=staff.filter(s=>s.dept===dept.id),work=people.filter(s=>!isOff(cells[s.id]?.[i]));
 const st=work.map(s=>{let q=fresh();for(const c of [...(schedules?.[prevMonth(month)]?.cells?.[s.id]||[]),...(cells[s.id]||[]).slice(0,i)])if(c&&c!=='?')q=step(dept,q,c);return q});
 if(dept.swapOn!=null&&people.length===2){
  const a=pairShifts(dept,people,dates(month)[i],history(month,people,schedules,cells,i));
  work.forEach(s=>cells[s.id][i]=work.length===1?dept.full||a[s.id]:a[s.id]);return work.length;
 }
 let best,low=1e9;
 for(const set of options(dept,work.length,dates(month)[i])){
  let cost=shape(dept,set);
  set.forEach((code,k)=>{const now=cells[work[k].id][i],next=cells[work[k].id][i+1];cost+=price(dept,st[k],code)+(now&&now!=='?'&&now!==code?30:0)+((next===dept.morning||next===dept.late)&&(code===dept.morning||code===dept.late)&&next!==code?20:0)});
  if(cost<low){low=cost;best=set}
 }
 work.forEach((s,k)=>cells[s.id][i]=best[k]);
 return work.length;
}
function check({month,staff,depts,cells,schedules,requests=[],restrict={}}){
 const ds=dates(month),out=[],prev=schedules?.[prevMonth(month)]?.cells||{};
 for(const dept of depts){
  const ppl=staff.filter(s=>s.dept===dept.id&&ds.some(d=>employed(s,d)));
  if(!ppl.length)continue;
  ds.forEach((date,i)=>{
   const codes=ppl.map(s=>cells[s.id]?.[i]).filter(c=>!isOff(c)),gs=codes.map(c=>group(dept,c)),n=i+1;
   if(!codes.length)out.push({level:'red',day:n,text:`${dept.name}: ไม่มีคนทำงาน เรียกคนหยุดหรือคนแผนกอื่นมาแทน`});
   else if(!dept.rotate&&!gs.includes('F')&&!(gs.includes('E')&&gs.includes('L')))out.push({level:'red',day:n,text:`${dept.name}: กะเช้าหรือบ่ายไม่ครบ`});
   else if(dept.extra&&weekend(date)&&codes.length<3)out.push({level:'amber',day:n,text:`${dept.name}: เสาร์อาทิตย์มีไม่ถึง 3 คน`});
  });
  for(const s of ppl){
   const pm=prevMonth(month),old={};dates(pm).forEach((d,i)=>old[d]=prev[s.id]?.[i]);
   const at=d=>d in old?old[d]:cells[s.id]?.[ds.indexOf(d)],thai=d=>`${['อา','จ','อ','พ','พฤ','ศ','ส'][dow(d)]}. ${+d.slice(8)}/${+d.slice(5,7)}`;
   ds.forEach((d,i)=>{
    if(cells[s.id]?.[i]!=='X')return;
    const w=weekStart(d),same=[0,1,2,3,4,5,6].map(n=>addDays(w,n)).filter(x=>x<d&&at(x)==='X'),usual=weeklyOff(s,d);
    const asked=requests.some(r=>r.staff_id===s.id&&r.type==='OFF'&&r.status==='approved'&&r.day===d);
    if(same.length)out.push({level:'red',day:i+1,text:`${s.name}: หยุดประจำ 2 วันในสัปดาห์เดียว (${same.map(thai).join(', ')} และ ${thai(d)})`});
    if(restrict[d])out.push({level:'red',day:i+1,text:`${s.name}: หยุดตรงกับวันห้ามหยุด (${restrict[d]}) ${asked?'ตามคำขอที่อนุมัติ':'เพราะลงวันอื่นในสัปดาห์ไม่ได้ ควรตรวจสอบ'}`});
    else if(d!==usual&&!asked)out.push({level:'info',day:i+1,text:`${s.name}: ย้ายวันหยุดจาก ${thai(usual)} เป็น ${thai(d)}${restrict[usual]?' เพื่อเลี่ยง '+restrict[usual]:''}`});
   });
   let run=0,last='';
   for(const c of (prev[s.id]||[])){run=isOff(c)?0:run+1;last=c}
   (cells[s.id]||[]).forEach((c,i)=>{
    run=isOff(c)?0:run+1;
    if(run===7)out.push({level:'red',day:i+1,text:`${s.name}: ทำงานติดกันเกิน 6 วัน`});
    if(group(dept,c)==='E'&&['L','F'].includes(group(dept,last)))out.push({level:'amber',day:i+1,text:`${s.name}: เลิกดึกแล้วเข้าเช้าวันถัดไป`});
    last=c;
   });
  }
 }
 return out.sort((a,b)=>a.day-b.day);
}
const E={addDays,weekStart,weeklyOff,dates,dow,weekend,isOff,hours,ot,group,balance,usedPH,generate,redoDay,check,employed,prevMonth};
if(typeof module!=='undefined')module.exports=E;else g.E=E;
})(this);
