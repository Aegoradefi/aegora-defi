import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import {athGrossValue} from '../closed-beta/sale.mjs';
import ethers from '../public/evm/ethers.umd.min.js';

test('a Polygon participant signs only a funded order for the selected asset, payer and active offering',async()=>{
  const code=await readFile(new URL('../dist/l/ko/polygon-order.mjs',import.meta.url),'utf8');
  const addr=i=>ethers.getAddress(ethers.toBeHex(i,20));
  const [source,gateway,settlement,sale,usdc,ath,payer,beneficiary,lp]=Array.from({length:9},(_,i)=>addr(170+i));
  const setup={source:source.toLowerCase(),gateway:gateway.toLowerCase(),settlement:settlement.toLowerCase(),ath};
  const bscUsdt=addr(181);
  const config={'pol-usdc':{intake:setup},'bnb-usdt':{intake:{source,gateway,settlement}},'bot-usdt':{sale:sale.toLowerCase()}};
  const id=ethers.id('order'),nodes=new Map(),sent=[];
  const el=id=>{
    if (!nodes.has(id)) nodes.set(id,{querySelector:()=>el(id+'-small')});
    return nodes.get(id);
  };
  const order={payer,beneficiary,provider:lp,asset:usdc,amount:'120000000',ilo:true,depositBy:1200,settleBy:1800,nonce:ethers.id('nonce')};
  const reservation={valid:true};
  let allowance=0n, reserved=true, regular=false;
  const wallet={address:payer,chainId:137n,provider:{}};
  const spend=kind=>Object.assign(async(...args)=>{
    sent.push([kind,...args]);
    if(kind==='approve') allowance=args[1];
    return {hash:id,wait:async()=>{}};
  },{staticCall:async()=>{}});
  const contracts={
    [source]:{sourceChainId:()=>137n,peer:()=>gateway,ath:()=>ath,orderId:()=>id,deposit:spend('deposit'),
      verifyReservation:(_order,proof)=>{assert.equal(proof.valid,true);}},
    [gateway]:{sourceChainId:()=>137n,peer:()=>source,settlement:()=>settlement,orderId:()=>id,status:()=>reserved?1n:2n,grossValue:()=>120000000n},
    [settlement]:{bnbGateway:()=>gateway,polygonGateway:()=>gateway,sale:()=>sale},[usdc]:{allowance:()=>allowance,decimals:()=>6n,approve:spend('approve')},
    [sale]:{regularOpen:()=>regular,finalized:()=>false,startsAt:()=>1n,endsAt:()=>2000n,isMember:()=>true,
      MIN_PER_CALL:()=>100000000n,MAX_PER_ADDRESS:()=>50000000000n,HARD_CAP:()=>200000000000n,contributed:()=>0n,totalRaised:()=>0n}
  };
  class Contract {constructor(address){this.target=address;Object.assign(this,contracts[ethers.getAddress(address)]);}}
  class JsonRpcProvider {
    constructor(id){this.id=id;} getNetwork(){return {chainId:this.id};} getBlock(){return {timestamp:900};} destroy(){}
  }
  class BrowserProvider {
    getSigner(){return wallet;} send(method){return method==='eth_chainId'?ethers.toQuantity(wallet.chainId):[wallet.address];}
  }
  const window={AegoraAccount:wallet};
  vm.runInNewContext(code.replace(/^import [^;]+;/,''),{window,athGrossValue,document:{getElementById:el},ethers:{...ethers,Contract,JsonRpcProvider,BrowserProvider},
    AegoraChains:{bnb:{id:56n,rpc:56n,name:'BNB',assets:[{symbol:'USDT',address:bscUsdt}]},polygon:{id:137n,rpc:137n,name:'Polygon',assets:[{symbol:'USDC',address:usdc}],explorer:'https://example.invalid'},bot:{rpc:677n}}});
  const select=window.AegoraPolygonOrder.select,button=el('polygon-submit'),file=el('polygon-package');
  async function load(o=order,proof=reservation){
    file.files=[{size:300,text:async()=>JSON.stringify({order:o,reservation:proof})}];await file.onchange();
  }
  select('pol-usdc',null);await load();assert.equal(el('polygon-order').hidden,true);assert.equal(button.disabled,true);
  contracts[ath]={...contracts[usdc],decimals:()=>9n};
  const athOrder={...order,asset:ath,amount:'12000000000'};
  select('pol-ath',config);await load(athOrder);assert.equal(button.disabled,true);
  contracts[gateway].grossValue=()=>216600000n;await load(athOrder);
  assert.equal(button.disabled,false);assert.match(el('polygon-details').textContent,/194\.94 USDR \+ 36\.1 AGR/);
  contracts[gateway].grossValue=()=>120000000n;
  select('pol-usdc',config);await load({...order,asset:ath});assert.equal(button.disabled,true);
  await load(order,{valid:false});assert.equal(button.disabled,true);
  await load();assert.equal(button.disabled,false);assert.match(el('polygon-details').textContent,/108\.0 USDR \+ 20\.0 AGR/);
  wallet.address=beneficiary;await button.onclick();assert.equal(sent.length,0);wallet.address=payer;
  reserved=false;await button.onclick();assert.equal(sent.length,0);reserved=true;
  regular=true;await button.onclick();assert.equal(sent.length,0);regular=false;
  await button.onclick();assert.equal(sent.length,1);assert.equal(sent[0][0],'approve');assert.equal(sent[0][2],120000000n);
  await button.onclick();assert.equal(sent[1][0],'deposit');assert.equal(sent[1][1].beneficiary,beneficiary);assert.equal(button.disabled,true);
  const bnbOrder={...order,asset:bscUsdt,amount:ethers.parseUnits('120',18).toString()};
  contracts[bscUsdt]={...contracts[usdc],decimals:()=>18n};
  contracts[source].ath=()=>ethers.ZeroAddress;
  contracts[source].sourceChainId=()=>56n;contracts[gateway].sourceChainId=()=>56n;
  wallet.chainId=56n;allowance=0n;
  select('bnb-usdt',config);
  await load({...bnbOrder,asset:usdc});assert.equal(button.disabled,true);
  await load({...bnbOrder,amount:(BigInt(bnbOrder.amount)+1n).toString()});assert.equal(button.disabled,true);
  await load(bnbOrder);assert.equal(button.disabled,false);
  assert.match(el('polygon-details').textContent,/120.0 USDT/);
  await button.onclick();assert.equal(sent.at(-1)[2],BigInt(bnbOrder.amount));
  await button.onclick();assert.equal(sent.at(-1)[0],'deposit');assert.equal(sent.at(-1).at(-1).chainId,56n);
});
