// Read-only illustration of PolygonCustodyILO. No contract, account, order or approval.
export function iloPreview(value){
  if(typeof value!=='string' || !/^[1-9][0-9]{2,4}$/.test(value))throw Error('amount');
  const paid=BigInt(value)*1000000n;
  if(paid>50000000000n)throw Error('amount');
  const reserve=paid/10n;
  return {paid,usdr:paid-reserve,agr:paid*20000000000n/120000000n,reserve};
}

function units(n,decimals=6){
  const base=10n**BigInt(decimals);
  const part=String(n%base).padStart(decimals,'0').replace(/0+$/,'');
  return (n/base).toLocaleString('en-US')+(part?'.'+part:'');
}

export function bindIloPreview(box){
  const field=key=>box.querySelector('[data-ilo="'+key+'"]');
  const input=field('paid'),figures=field('figures'),error=field('error');
  const fields=['usdr','agr','reserve','daily'];
  function draw(){
    let amount;
    try{amount=iloPreview(input.value);}catch{
      figures.hidden=true;
      for(const key of fields)field(key).textContent='';
      input.setAttribute('aria-invalid','true');
      error.hidden=false;
      return;
    }
    input.setAttribute('aria-invalid','false');
    error.hidden=true;
    field('usdr').textContent=units(amount.usdr)+' USDR';
    field('agr').textContent=units(amount.agr,9)+' AGR';
    field('reserve').textContent=units(amount.reserve)+' USDC';
    field('daily').textContent=units(amount.usdr/100n)+' USDR';
    figures.hidden=false;
  }
  input.oninput=input.onchange=draw;
  return visible=>{
    box.hidden=!visible;
    if(!visible)input.value='120';
    draw();
  };
}
