'use strict';
const reportKey='aegora.demo.test-results.v2';
let results={};
try{const saved=JSON.parse(localStorage.getItem(reportKey));if(saved && !Array.isArray(saved))results=saved}catch{}
const money=n=>Simulator.format(n)+' AGR';
function esc(s){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function datetime(ms){return new Intl.DateTimeFormat(document.documentElement.lang,{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(ms)}
function currentResults(){return Scenarios.cases.map((c,i)=>results[i]&&results[i].name===c.name?results[i]:null)}
function lab(){
  const rn=currentResults(),ran=rn.filter(Boolean).length,passed=rn.filter(r=>r?.passed).length;
  const other=ledger.active==='A'?'B':'A',pendingClaim=state.queue.find(q=>q.unlock>ledger.time);
  const accounts=['A','B'].map(k=>{
    const w=ledger.wallets[k];return '<tr><th scope="row">계정 '+k+(k===ledger.active?' <span class="smalltag">선택</span>':'')+'</th><td>'+qty(w.principal)+'</td><td>'+qty(w.reward)+'</td><td>'+qty(w.agr)+'</td></tr>';
  }).join('');
  const checks=Scenarios.cases.map((c,i)=>{
    const r=rn[i];return '<details class="testcase"><summary><b>'+esc(c.name)+'</b><span class="teststatus '+(r?(r.passed?'pass':'fail'):'')+'">'+(r?(r.passed?'통과':'실패'):'대기')+'</span></summary><div><p>'+esc(c.detail)+'</p>'+sums([['기대값',esc(c.expected)],['실제값',r?esc(r.actual):'실행 전']])+ '<button class="secondary" data-case="'+i+'">이 검사 실행</button></div></details>';
  }).join('');
  const claims=state.queue.map(q=>'<li><b>'+qty(q.amount)+' AGR</b><span>'+datetime(q.unlock)+' 만기</span>'+(ledger.time>=q.unlock?'<button class="soft" data-collect="'+q.id+'">만기 수령</button>':'<span class="pill">대기</span>')+'</li>').join('');
  return '<div class="labhero"><img class="labart" src="treasury.webp" alt=""><div><div class="lablabel">'+icon('sliders')+'Aegora 테스트 계정</div><h2>거래를 실행하고<br>잔액 변화를 확인하세요.</h2><p>손으로 시뮬레이션하거나, 14개 검사를 한 번에 실행하세요.</p><button class="prime labrun" data-action="run-all">전체 테스트 실행</button> <a href="contract.html" style="color:white;text-underline-offset:4px">실제 계약 테스트 열기</a></div></div>'+
  '<section class="card labcard"><div class="titleline"><h2>계정 비교</h2><button class="soft" data-switch="'+other+'">계정 '+other+'로 전환</button></div><div class="tablescroll"><table class="assets"><thead><tr><th>계정</th><th>전송 가능 원금 <small>sAGR</small></th><th>누적 보상 <small>sAGR</small></th><th>사용 가능 <small>AGR</small></th></tr></thead><tbody>'+accounts+'</tbody></table></div><div class="labfacts"><span>보상 금고 <b>'+money(ledger.vault)+'</b></span><span>누적 소각 <b>'+money(ledger.burned)+'</b></span></div></section>'+
  '<div class="labgrid"><section class="card"><h2>직접 거래 · 계정 '+ledger.active+'</h2><p class="detailp">각 항목에서 연습 계정의 거래 방식을 확인할 수 있습니다.</p><div class="labcontrols">'+button('100 AGR 예치','lab-deposit','secondary')+button(other+'로 원금 100 전송','lab-transfer','secondary')+button('원금 4,000 출금','lab-exit','secondary')+button('보상 10 즉시 청구','lab-instant','secondary')+button('보상 10 · 10일 예약','lab-reserve','secondary')+'</div><div aria-live="polite" class="lablast">'+esc(lastAction||'두 계정의 시작 잔액을 위 표에서 확인하세요.')+'</div>'+(claims?'<ul class="labqueue">'+claims+'</ul>':'')+'</section>'+
  '<section class="card"><h2>가상 시계</h2><p class="simdate">'+datetime(ledger.time)+' <small>방콕</small></p><p class="note">에포크 #'+ledger.epoch+' · 다음 정산까지 '+((ledger.nextEpoch-ledger.time)/3600000).toLocaleString(document.documentElement.lang,{maximumFractionDigits:3})+'시간</p><div class="labcontrols">'+button('+8시간 정산','skip-epoch','secondary')+button('+1일','skip-day','secondary')+(pendingClaim?button('다음 만기로 이동','skip-maturity','secondary'):'')+'</div><p class="note">시간 이동 시 8시간마다 활성 잔액에 테스트 이율 0.27%를 적용합니다.</p></section></div>'+
  '<section class="card labcard" id="test-results"><div class="titleline"><h2>자동 검사 결과</h2><span class="smalltag">'+passed+' / 14 통과</span></div><p class="detailp">각 검사는 별도 초기 계정에서 실행합니다. 항목을 열면 기대값과 실제값을 비교할 수 있습니다.</p><div class="labcontrols">'+button('14개 전체 실행','run-all','primary')+(ran?button('결과 JSON 저장','export-results','secondary'):'')+'</div><div class="caselist">'+checks+'</div></section>'+
  '<div class="labfoot"><p class="note">원금 출금과 보상 청구는 Aegora 설계 기준의 시뮬레이션입니다.</p>'+button('연습 계정 초기화','reset','textbutton')+'</div>';
}
let lastAction='';
function applyOp(op,message){
  try{ledger=Simulator.apply(ledger,op);state=ledger.wallets[ledger.active];save();lastAction=message;render();notify(message);return true}
  catch(error){lastAction=error.message;render();notify(error.message);return false}
}
function runChecks(indices){
  const stamp=new Date().toISOString();
  for(const i of indices)results[i]={...Scenarios.run(i),executedAt:stamp};
  try{localStorage.setItem(reportKey,JSON.stringify(results))}catch{}
  render();const r=currentResults().filter(Boolean),ok=r.filter(x=>x.passed).length;
  notify('테스트 결과 · '+ok+'개 통과 / '+(r.length-ok)+'개 실패');
  document.querySelector('#test-results')?.scrollIntoView({block:'start'});
  if(indices.length===1)document.querySelectorAll('.testcase')[indices[0]].open=true;
}
function downloadResults(){
  const data={simulator:'Aegora · 설계 동작 시뮬레이터 v2',exportedAt:new Date().toISOString(),results:currentResults().filter(Boolean)};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Aegora-Test-Results-'+data.exportedAt.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function labAction(action){
  const {U,EPOCH,DAY}=Simulator,other=ledger.active==='A'?'B':'A';
  switch(action){
    case 'run-all':runChecks(Scenarios.cases.map((_,i)=>i));break;
    case 'export-results':downloadResults();break;
    case 'lab-deposit':applyOp({kind:'deposit',amount:100*U},'100 AGR를 예치했습니다.');break;
    case 'lab-transfer':applyOp({kind:'transfer',to:other,amount:100*U},'원금 100 sAGR를 계정 '+other+'로 옮겼습니다.');break;
    case 'lab-exit':applyOp({kind:'exit',amount:4000*U},'계정에 3,800 AGR, 보상 금고에 200 AGR를 반영했습니다.');break;
    case 'lab-instant':applyOp({kind:'claim',amount:10*U,days:0},'정적 보상 10 AGR 중 2 AGR를 소각하고 8 AGR를 지급했습니다.');break;
    case 'lab-reserve':applyOp({kind:'claim',amount:10*U,days:10},'1.5 AGR를 소각하고 8.5 AGR를 10일 후 수령하도록 예약했습니다.');break;
    case 'skip-epoch':applyOp({kind:'advance',ms:EPOCH},'가상 시계를 8시간 앞당겼습니다.');break;
    case 'skip-day':applyOp({kind:'advance',ms:DAY},'가상 시계를 하루 앞당겼습니다.');break;
    case 'skip-maturity':{
      const next=Math.min(...state.queue.filter(q=>q.unlock>ledger.time).map(q=>q.unlock));
      if(Number.isFinite(next))applyOp({kind:'advance',ms:next-ledger.time},'만기에 도달했습니다. 예약한 보상을 수령할 수 있습니다.');break;
    }
    default:return false;
  }
  return true;
}
