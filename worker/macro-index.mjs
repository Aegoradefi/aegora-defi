import seed from '../site/macro/months.json' with {type:'json'};

const monthOf = date => date.toISOString().slice(0,7);
function nextMonth(month) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()+1);
  return monthOf(date);
}
async function market(symbol, from, until, request) {
  const url = new URL('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(symbol));
  url.search = new URLSearchParams({period1:String(Date.parse(from+'-01T00:00Z')/1000-86400),
    period2:String(Date.parse(until+'-01T00:00Z')/1000+86400), interval:'1d'});
  const response = await request(url, {signal:AbortSignal.timeout(7000), cf:{cacheEverything:true,cacheTtl:3600}});
  if (!response.ok) throw Error('Market source unavailable');
  const result = (await response.json()).chart.result[0];
  if (result.meta.symbol !== symbol) throw Error('Unexpected market symbol');
  const fmt = new Intl.DateTimeFormat('sv-SE',{timeZone:result.meta.exchangeTimezoneName,year:'numeric',month:'2-digit',day:'2-digit'});
  const latest = new Map();
  const closes = result.indicators.quote[0].close;
  if (closes.length !== result.timestamp.length) throw Error('Incomplete market series');
  result.timestamp.forEach((ts,i) => {
    const price = closes[i];
    if (!Number.isFinite(price) || price <= 0) return;
    const day = fmt.format(ts*1000), key = day.slice(0,7);
    if (key < from || key >= until || (latest.has(key) && latest.get(key).day >= day)) return;
    const e8 = Math.round(price*1e8);
    if (Number.isSafeInteger(e8) && e8>0) latest.set(key,{day,price:String(e8)});
  });
  return latest;
}
export async function extendArchive(archive, now=new Date(), request=fetch) {
  const current = monthOf(now), first = nextMonth(Object.keys(archive.months).sort().at(-1));
  if (first >= current) return archive;
  const feeds = await Promise.all(archive.symbols.map(symbol => market(symbol,first,current,request)));
  const months = {...archive.months};
  for (let key=first; key<current; key=nextMonth(key)) {
    const rows = feeds.map(feed => feed.get(key));
    const end = Date.parse(nextMonth(key)+'-01T00:00Z')-86400000;
    if (rows.some((row,i) => !row || end-Date.parse(row.day+'T00:00Z') > ([0,2].includes(i)?0:7)*86400000)) break;
    months[key] = {asOf:rows.map(row => row.day),closeE8:rows.map(row => row.price)};
  }
  return {symbols:archive.symbols,months};
}
export async function macroIndex(req) {
  if (!['GET','HEAD'].includes(req.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const cache = globalThis.caches?.default;
  const cacheKey = new Request(new URL('/api/macro-index?month='+monthOf(new Date()),req.url));
  let result = await cache?.match(cacheKey);
  if (!result) {
    let archive = seed;
    try { archive = await extendArchive(seed); } catch { /* Serve archived closes during provider outages. */ }
    const end = nextMonth(Object.keys(archive.months).sort().at(-1));
    const ttl = end<monthOf(new Date())?900:21600;
    result = Response.json(archive,{headers:{'Cache-Control':'public, max-age='+ttl}});
    if (cache) await cache.put(cacheKey,result.clone()).catch(()=>{});
  }
  return req.method==='HEAD'?new Response(null,{headers:result.headers}):result;
}
