'use strict';
const Simulator = (() => {
  const U = 1e9, HOUR = 3600000, EPOCH = 8 * HOUR, DAY = 24 * HOUR;
  const fees = {0:20, 10:15, 20:10, 30:5, 60:0};
  const keys = ['A','B'];
  const amounts = ['agr','usdc','principal','reward'];
  const digits = new Intl.NumberFormat('en-US', {maximumFractionDigits:9});
  const format = value => digits.format(value / U);
  const fraction = (value, num, den) => Number(BigInt(value)*BigInt(num)/BigInt(den));
  const initialRebaseBps = 3;
  const epochReward = balance => fraction(balance,initialRebaseBps,10000);
  function projectedBalances(principal, epochs) {
    const balances = [principal];
    for (let i=0; i<epochs; i++) {
      const previous = balances[i];
      balances.push(previous + epochReward(previous));
    }
    return balances;
  }
  const charge = (value, rate) => fraction(value,rate,100);
  function requireTrue(test, message){ if (!test) throw new Error(message); }
  function assertMoney(value){requireTrue(Number.isSafeInteger(value)&&value>=0,'입력 수량의 정밀도 범위를 초과했습니다.');}
  function wallet(agr=0,usdc=0){return {agr,usdc,principal:0,reward:0,vote:null,queue:[],logs:[]};}
  function record(w,type,name,value,time){w.logs.unshift({type,name,value,time});}
  function fresh(start=Date.now(), populated=true){
    const a=wallet(2500*U,5000*U), b=wallet(500*U,1000*U);
    if(populated){
      a.principal=10000*U;
      const balances=projectedBalances(a.principal,3);
      a.reward=balances[3]-a.principal;
      const deltas=balances.slice(1).map((balance,i)=>balance-balances[i]);
      record(a,'stake','AGR 예치','10,000 AGR',start-3*EPOCH);
      deltas.forEach((v,i)=>record(a,'reward','에포크 리베이스','+'+format(v)+' sAGR',start-(2-i)*EPOCH));
    }
    return {version:2,active:'A',time:start,nextEpoch:start+EPOCH,epoch:populated?3:0,vault:0,burned:0,requestId:1,wallets:{A:a,B:b}};
  }
  function validate(s){
    requireTrue(s.version===2 && keys.includes(s.active),'계정 상태를 읽을 수 없습니다.');
    for (const k of keys) {
      const w=s.wallets[k];
      for(const field of amounts)assertMoney(w[field]);
      assertMoney(w.principal+w.reward);
      requireTrue(Array.isArray(w.queue)&&Array.isArray(w.logs),'잘못된 거래 기록입니다.');
      for(const q of w.queue){assertMoney(q.amount);requireTrue(Number.isSafeInteger(q.unlock)&&Number.isSafeInteger(q.id),'청구 정보 오류');}
    }
    assertMoney(s.vault);assertMoney(s.burned);
    requireTrue(Number.isSafeInteger(s.time)&&Number.isSafeInteger(s.nextEpoch)&&s.time<s.nextEpoch,'가상 시계 오류');
    return s;
  }
  function apply(original,op){
    const s=JSON.parse(JSON.stringify(original));
    const from=op.from??s.active;
    requireTrue(keys.includes(from),'연습 계정을 선택하세요.');
    const w=s.wallets[from],v=op.amount, day=op.days;
    if(['deposit','exit','transfer','claim','buy','sell'].includes(op.kind)){
      assertMoney(v);requireTrue(v>0,'수량은 0보다 커야 합니다.');
    }
    function spend(field,n){
      requireTrue(w[field]>=n,field==='principal'?'전송·출금 가능 원금을 초과했습니다.':'사용 가능 잔액을 초과했습니다.');
      w[field]-=n;
    }
    const log=(type,title,amount,unit)=>record(w,type,title,format(amount)+' '+unit,s.time);
    switch(op.kind) {
      case 'select':requireTrue(keys.includes(op.to),'연습 계정을 선택하세요.');s.active=op.to;break;
      case 'deposit':spend('agr',v);w.principal+=v;log('stake','AGR 예치',v,'AGR');break;
      case 'transfer':{
        requireTrue(keys.includes(op.to)&&op.to!==from,'서로 다른 연습 계정을 선택하세요.');
        spend('principal',v);const dest=s.wallets[op.to];dest.principal+=v;
        log('stake','계정 '+op.to+'로 원금 전송',v,'sAGR');
        record(dest,'stake','계정 '+from+'에서 원금 수신',format(v)+' sAGR',s.time);break;
      }
      case 'exit':{
        spend('principal',v);const fee=charge(v,5);s.vault+=fee;w.agr+=v-fee;
        log('stake','원금 출금 · 실수령',v-fee,'AGR');break;
      }
      case 'claim':{
        requireTrue(Number.isInteger(day)&&Object.hasOwn(fees,day),'지원하지 않는 대기 기간입니다.');
        spend('reward',v);const burn=charge(v,fees[day]);const net=v-burn;s.burned+=burn;
        if(day)w.queue.push({id:s.requestId++,amount:net,unlock:s.time+day*DAY});
        else w.agr+=net;
        log('reward',day?'정적 보상 상환 예약':'정적 보상 즉시 수령',net,'AGR');break;
      }
      case 'collect':{
        const i=w.queue.findIndex(q=>q.id===op.id);requireTrue(i>=0,'수령 가능한 청구가 없습니다.');
        const q=w.queue[i];requireTrue(s.time>=q.unlock,'청구 만기 전입니다.');
        w.agr+=q.amount;w.queue.splice(i,1);log('reward','만기 보상 수령',q.amount,'AGR');break;
      }
      case 'advance':{
        const ms=op.ms;requireTrue(Number.isSafeInteger(ms)&&ms>=0&&ms<=60*DAY,'한 번에 최대 60일까지 이동할 수 있습니다.');
        const target=s.time+ms, delta={A:0,B:0}, previous=s.epoch;
        while(s.nextEpoch<=target){
          for (const k of keys){const a=s.wallets[k], gain=epochReward(a.principal+a.reward);a.reward+=gain;assertMoney(a.principal+a.reward);delta[k]+=gain;}
          s.epoch++;s.nextEpoch+=EPOCH;
        }
        s.time=target;
        for(const k of keys)if(s.epoch>previous&&delta[k])record(s.wallets[k],'reward','리베이스 · '+(s.epoch-previous)+'회','+'+format(delta[k])+' sAGR',s.time);
        break;
      }
      case 'buy':{
        const out=Math.floor(v/2);requireTrue(out>0,'수령액이 최소 단위 미만입니다.');spend('usdc',v);w.agr+=out;log('swap','USDC → AGR',out,'AGR');break;
      }
      case 'sell':spend('agr',v);w.usdc+=v*2;log('swap','AGR → USDC',v*2,'USDC');break;
      case 'vote':requireTrue(w.vote===null,'이미 이 제안에 투표했습니다.');requireTrue(['찬성','반대','기권'].includes(op.choice),'선택을 확인하세요.');w.vote=op.choice;record(w,'gov','예산 제안 투표',op.choice,s.time);break;
      default:throw new Error('지원하지 않는 모의 거래입니다.');
    }
    return validate(s);
  }
  return {fresh,validate,apply,projectedBalances,U,EPOCH,DAY,fees,charge,format};
})();
