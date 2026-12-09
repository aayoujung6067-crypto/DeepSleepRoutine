(()=>{
'use strict';
const $=id=>document.getElementById(id);
const minutes=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const clock=n=>{n=((n%1440)+1440)%1440;return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`};
const durationText=n=>`${Math.floor(n/60)}시간 ${n%60}분`;
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{$('notice').textContent='브라우저 저장을 사용할 수 없습니다.';return false}}
let mode='wake', records=load('deepsleep.sleep.records',[]);if(!Array.isArray(records))records=[];
for(let n=240;n<=720;n+=30){const o=new Option(durationText(n),n);$('duration').add(o)}$('duration').value='450';
function calculate(){const t=minutes($('target').value),d=Number($('duration').value),l=Number($('latency').value);if(!Number.isFinite(t))return;const raw=t+(mode==='wake'?-1:1)*(d+l);$('resultTime').textContent=clock(raw);$('resultLabel').textContent=mode==='wake'?'권장 취침 시간':'예상 기상 시간';$('resultNote').textContent=`${raw<0?'전날':raw>=1440?'다음 날':'당일'} · 목표 수면 ${durationText(d)}${l?` · 입면 ${l}분 반영`:''}`}
function setMode(next){mode=next;$('wakeMode').setAttribute('aria-pressed',String(mode==='wake'));$('bedMode').setAttribute('aria-pressed',String(mode==='bed'));$('timeLabel').textContent=mode==='wake'?'일어날 시간':'자고 싶은 시간';$('target').value=mode==='wake'?'07:00':'23:30';calculate()}
$('wakeMode').onclick=()=>setMode('wake');$('bedMode').onclick=()=>setMode('bed');$('calc').onsubmit=e=>{e.preventDefault();calculate()};
$('date').value=dateKey(new Date());$('date').max=dateKey(new Date());$('toggleRecord').onclick=()=>{const f=$('recordForm');f.hidden=!f.hidden;$('toggleRecord').setAttribute('aria-expanded',String(!f.hidden))};
function render(){const tbody=$('records');tbody.replaceChildren();const cutoff=new Date();cutoff.setDate(cutoff.getDate()-6);const recent=records.filter(r=>r.date>=dateKey(cutoff)&&r.date<=dateKey(new Date()));$('count').textContent=recent.length+'일';$('average').textContent=recent.length?durationText(Math.round(recent.reduce((s,r)=>s+r.total,0)/recent.length)):'—';if(!records.length){const td=tbody.insertRow().insertCell();td.colSpan=4;td.textContent='아직 수면 기록이 없습니다.';return}for(const r of [...records].sort((a,b)=>b.date.localeCompare(a.date))){const tr=tbody.insertRow();for(const v of [r.date,`${r.bed} ~ ${r.wake}`,durationText(r.total)])tr.insertCell().textContent=v;const b=document.createElement('button');b.textContent='삭제';b.setAttribute('aria-label',r.date+' 기록 삭제');b.onclick=()=>{if(confirm('이 수면 기록을 삭제할까요?')){records=records.filter(x=>x.date!==r.date);save('deepsleep.sleep.records',records);render()}};tr.insertCell().append(b)}}
$('recordForm').onsubmit=e=>{e.preventDefault();const date=$('date').value,bed=$('bed').value,wake=$('wake').value,total=(minutes(wake)-minutes(bed)+1440)%1440;if(!total){$('notice').textContent='취침 시간과 기상 시간을 다르게 입력해 주세요.';return}if(records.some(r=>r.date===date)&&!confirm('해당 날짜 기록을 수정할까요?'))return;records=records.filter(r=>r.date!==date);records.push({date,bed,wake,total});$('notice').textContent='';if(save('deepsleep.sleep.records',records))$('notice').textContent='수면 기록을 저장했습니다.';render();$('recordForm').hidden=true;$('toggleRecord').setAttribute('aria-expanded','false')};calculate();render();
})();
