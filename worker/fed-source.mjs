const dayMs = 86400000;
export const dateLabel = day => new Date(day * dayMs).toISOString().slice(0,10);
export const todayUTC = () => Math.floor(Date.now()/dayMs);

export async function fedObservations(first,last,read = fetch) {
  const start = dateLabel(first), end = dateLabel(last);
  const url = new URL('https://fred.stlouisfed.org/graph/fredgraph.csv');
  url.search = new URLSearchParams({id:'DFEDTARU',cosd:start,coed:end}).toString();
  const response = await read(url,{signal:AbortSignal.timeout(12000),cf:{cacheEverything:true,cacheTtl:900}});
  if (!response.ok) throw Error('FRED unavailable');
  const [heading,...lines] = (await response.text()).trim().split(/\r?\n/);
  if (heading !== 'observation_date,DFEDTARU') throw Error('Unexpected FRED series');
  const values = new Map();
  for (const line of lines) {
    const [date,rate,...rest] = line.split(',');
    if (rest.length || !/^\d{4}-\d\d-\d\d$/.test(date)) throw Error('Invalid observation date');
    if (rate === '.' || rate === '') continue;
    if (!/^-?\d{1,3}(\.\d{1,2})?$/.test(rate)) throw Error('Invalid observation rate');
    const day = Date.parse(date+'T00:00:00Z')/dayMs;
    const bps = Math.round(Number(rate)*100);
    if (!Number.isInteger(day) || dateLabel(day)!==date || Math.abs(bps)>10000 || values.has(day)) throw Error('Invalid observation');
    if (day>=first && day<=last) values.set(day,bps);
  }
  return values;
}

export async function latestFedRate(request) {
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const today = todayUTC();
  try {
    const observations = await fedObservations(today-15,today);
    const day = Math.max(...observations.keys());
    if (!Number.isFinite(day)) throw Error('No observation');
    const upperBps = observations.get(day);
    const body = {series:'DFEDTARU',date:dateLabel(day),upperBps,baseBps:Math.max(0,upperBps-200)};
    return new Response(request.method==='HEAD'?null:JSON.stringify(body),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=300'}});
  } catch {
    return new Response(request.method==='HEAD'?null:JSON.stringify({error:'rate_unavailable'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  }
}
