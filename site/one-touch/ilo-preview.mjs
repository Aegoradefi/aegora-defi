// Read-only illustration of PolygonCustodyILO. No contract, account, order or approval.
export function iloPreview(value){
  if(typeof value!=='string' || !/^[1-9][0-9]{2,4}$/.test(value))throw Error('amount');
  const paid=BigInt(value)*1000000n;
  if(paid>50000000000n)throw Error('amount');
  const reserve=paid/10n;
  return {paid,usdr:paid-reserve,agr:paid*20000000000n/120000000n,reserve};
}

// Whole payment tokens. Existing contracts and ordinary deposits keep their own limits.
export const iloLimits=Object.freeze({
  677:Object.freeze({cap:60000,wallet:15000}),
  56:Object.freeze({cap:60000,wallet:15000}),
  137:Object.freeze({cap:80000,wallet:20000})
});

// Only the payment and reserve use the underlying token's precision.
// The receipt tokens always have 6 (USDR) and 9 (AGR) decimal places.
const assets=new Map([
  [137,{symbol:'USDC',decimals:6}],
  [677,{symbol:'USDT',decimals:6}],
  [56,{symbol:'USDT',decimals:18}]
]);
export function chainPreview(id,value){
  const asset=assets.get(id);
  if(!asset)throw Error('network');
  const {paid,usdr,agr,reserve}=iloPreview(value);
  if(paid>BigInt(iloLimits[id].wallet)*1000000n)throw Error('amount');
  const scale=10n**BigInt(asset.decimals-6);
  return {paid:paid*scale,usdr,agr,reserve:reserve*scale};
}

function units(n,decimals=6){
  const base=10n**BigInt(decimals);
  const part=String(n%base).padStart(decimals,'0').replace(/0+$/,'');
  return (n/base).toLocaleString('en-US')+(part?'.'+part:'');
}

export function bindIloPreview(box){
  const field=key=>box.querySelector('[data-ilo="'+key+'"]');
  const input=field('paid'),figures=field('figures'),error=field('error');
  const network=field('network'),symbol=field('symbol'),range=field('range');
  const fields=['usdr','agr','reserve','daily'];
  function draw(){
    let amount;
    // Retain the original Polygon-only behavior for cached markup.
    const id=network?Number(network.value):137;
    const asset=assets.get(id);
    if(symbol)symbol.textContent=asset?.symbol||'';
    const max=asset?iloLimits[id].wallet.toLocaleString('en-US'):'';
    if(range)range.textContent=asset?'100~'+max+' '+asset.symbol+' · 정수만 입력':'';
    try{amount=chainPreview(id,input.value);}catch{
      error.textContent=asset?'100~'+max+' '+asset.symbol+' 사이의 정수를 쉼표 없이 입력하세요.':'계산할 네트워크를 선택하세요.';
      figures.hidden=true;
      for(const key of fields)field(key).textContent='';
      input.setAttribute('aria-invalid','true');
      error.hidden=false;
      return;
    }
    input.setAttribute('aria-invalid','false');
    error.hidden=true;
    error.textContent='';
    field('usdr').textContent=units(amount.usdr)+' USDR';
    field('agr').textContent=units(amount.agr,9)+' AGR';
    field('reserve').textContent=units(amount.reserve,asset.decimals)+' '+asset.symbol;
    field('daily').textContent=units(amount.usdr/100n)+' USDR';
    figures.hidden=false;
  }
  input.oninput=input.onchange=draw;
  if(network){
    network.onchange=draw;
    network.disabled=false;
  }
  return visible=>{
    box.hidden=!visible;
    if(!visible){
      input.value='120';
      if(network)network.value='137';
    }
    draw();
  };
}
