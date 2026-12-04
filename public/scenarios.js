'use strict';
const Scenarios = (() => {
  const {apply,fresh,U,EPOCH,DAY,format}=Simulator;
  const val=n=>format(n)+' AGR', token=n=>format(n)+' sAGR';
  const open=()=>fresh(Date.UTC(2026,10,24),false);
  function blocked(s,op){
    const before=JSON.stringify(s);
    try{apply(s,op);return '허용됨'}catch(error){
      return JSON.stringify(s)===before?'거부 · 상태 보존':'거부 · 상태 변경';
    }
  }
  const deposited=()=>apply(open(),{kind:'deposit',amount:1000*U});
  const earned=()=>apply(deposited(),{kind:'advance',ms:EPOCH});
  const reserved=()=>apply(earned(),{kind:'claim',amount:U/5,days:10});
  const cases=[
    {name:'01 · 예치',detail:'계정 A에서 1,000 AGR를 예치합니다.',expected:'1,500 AGR / 1,000 sAGR',run(){const a=deposited().wallets.A;return val(a.agr)+' / '+token(a.principal)}},
    {name:'02 · 에포크 경계',detail:'정각 1초 전, 정각, 같은 시각 재정산의 누적 보상을 비교합니다.',expected:'0 → 0.3 → 0.3 AGR',run(){const pre=apply(deposited(),{kind:'advance',ms:EPOCH-1000});const at=apply(pre,{kind:'advance',ms:1000});const again=apply(at,{kind:'advance',ms:0});return [pre,at,again].map(s=>format(s.wallets.A.reward)).join(' → ')+' AGR'}},
    {name:'03 · 3회 복리',detail:'예치 원금 1,000 AGR를 24시간 동안 세 번 정산합니다.',expected:'1,000.900270027 sAGR',run(){const a=apply(deposited(),{kind:'advance',ms:3*EPOCH}).wallets.A;return token(a.principal+a.reward)}},
    {name:'04 · 계정 간 전송',detail:'보상이 쌓인 뒤 원금 400을 B로 보내고 양 계정의 원금과 기존 보상을 비교합니다.',expected:'A 600 + 0.3 / B 400 + 0',run(){const {A,B}=apply(earned(),{kind:'transfer',to:'B',amount:400*U}).wallets;return 'A '+format(A.principal)+' + '+format(A.reward)+' / B '+format(B.principal)+' + '+format(B.reward)}},
    {name:'05 · 원금 초과 거부',detail:'원금 1,000에 보상 0.3이 쌓였을 때 1,001 전송을 시도합니다.',expected:'거부 · 상태 보존',run(){return blocked(earned(),{kind:'transfer',to:'B',amount:1001*U})}},
    {name:'06 · 5% 원금 출금',detail:'A가 4,000 원금을 출금한 뒤 수령액, 금고 수수료, 잔여 원금을 확인합니다.',expected:'3,800 / 200 / 6,000 AGR',run(){const start=fresh(0);const s=apply(start,{kind:'exit',amount:4000*U});return [s.wallets.A.agr-start.wallets.A.agr,s.vault,s.wallets.A.principal].map(format).join(' / ')+' AGR'}},
    {name:'07 · 즉시 보상 청구',detail:'정적 보상 0.2 AGR를 즉시 청구해 20% 소각과 잔여 원금을 확인합니다.',expected:'0.16 수령 / 0.04 소각 / 1,000 원금',run(){const start=earned(),s=apply(start,{kind:'claim',amount:U/5,days:0});return format(s.wallets.A.agr-start.wallets.A.agr)+' 수령 / '+format(s.burned)+' 소각 / '+format(s.wallets.A.principal)+' 원금'}},
    {name:'08 · 기간별 상환',detail:'보상 10 AGR의 즉시·10·20·30·60일 순수령액을 각각 계산합니다.',expected:'8 / 8.5 / 9 / 9.5 / 10 AGR',run(){const start=apply(fresh(0),{kind:'advance',ms:EPOCH});return [0,10,20,30,60].map(days=>{const a=apply(start,{kind:'claim',days,amount:10*U}).wallets.A;return format(days?a.queue[0].amount:a.agr-start.wallets.A.agr)}).join(' / ')+' AGR'}},
    {name:'09 · 만기 경계와 이중 청구',detail:'만기 1초 전 거부, 정각 지급, 지급 후 재청구 거부를 검사합니다.',expected:'거부 · 상태 보존 / 0.17 AGR / 거부 · 상태 보존',run(){const early=apply(reserved(),{kind:'advance',ms:10*DAY-1000}),op={kind:'collect',id:1};const at=apply(early,{kind:'advance',ms:1000}),paid=apply(at,op);return blocked(early,op)+' / '+val(paid.wallets.A.agr-at.wallets.A.agr)+' / '+blocked(paid,op)}},
    {name:'10 · 수신 계정 보상',detail:'전송된 400 원금에 대해 다음 에포크에서 B가 받는 보상을 검사합니다.',expected:'0.12 AGR',run(){const moved=apply(earned(),{kind:'transfer',amount:400*U,to:'B'});return val(apply(moved,{kind:'advance',ms:EPOCH}).wallets.B.reward)}},
    {name:'11 · USDC·AGR 스왑 왕복',detail:'200 USDC를 AGR로 교환한 뒤 되돌려 두 잔액을 비교합니다.',expected:'2,500 AGR / 5,000 USDC',run(){const buy=apply(open(),{kind:'buy',amount:200*U});const a=apply(buy,{kind:'sell',amount:100*U}).wallets.A;return val(a.agr)+' / '+format(a.usdc)+' USDC'}},
    {name:'12 · 예산 투표',detail:'A의 중복 투표를 거부하고 B의 독립 투표를 기록합니다.',expected:'찬성 / 반대 / 거부 · 상태 보존',run(){const a=apply(open(),{kind:'vote',choice:'찬성'}),b=apply(a,{kind:'vote',from:'B',choice:'반대'});return b.wallets.A.vote+' / '+b.wallets.B.vote+' / '+blocked(b,{kind:'vote',from:'A',choice:'기권'})}},
    {name:'13 · 타인 청구 거부',detail:'A가 예약한 보상을 만기 후 B가 수령할 수 있는지 검사합니다.',expected:'거부 · 상태 보존',run(){const ready=apply(reserved(),{kind:'advance',ms:10*DAY});return blocked(ready,{kind:'collect',from:'B',id:1})}},
    {name:'14 · 원금 전액 출금',detail:'누적 보상과 만기 예약을 남긴 채 원금을 전액 상환합니다.',expected:'0 원금 / 0.1 보상 / 0.17 예약',run(){const a=apply(reserved(),{kind:'exit',amount:1000*U}).wallets.A;return format(a.principal)+' 원금 / '+format(a.reward)+' 보상 / '+format(a.queue[0].amount)+' 예약'}}
  ];
  function run(i){const c=cases[i];let actual;try{actual=c.run()}catch(e){actual='오류 · '+e.message}return {name:c.name,expected:c.expected,actual,passed:actual===c.expected}}
  return {cases,run};
})();
