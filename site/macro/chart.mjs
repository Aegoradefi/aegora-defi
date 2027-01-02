import {plot} from './plot.mjs';
const labels = {
  ko: ["거시경제 모니터링","7개 시장의 월말 종가를 동일 비중으로 반영합니다. 기준월 100점, 비교 기간 24개월입니다.","기준월","관측월","관측 자료","시장별 종가와 등락률","시장","기준 종가","관측 종가","등락률","실제 관측일","최근 월 자료 갱신 대기","시장 자료를 불러올 수 없습니다.","과거 시장 가격 지수입니다. 아고라 지급액 산정에는 사용하지 않습니다.","자료를 불러오는 중","비트코인|금 ETF|이더리움|미국 부동산 ETF|WTI 선물|나스닥 종합|코스피"],
  en: ["Macroeconomic monitor","Seven equally weighted month-end closing prices. Base month = 100, window = 24 months.","Base month","Observation month","Data coverage","Market closes and changes","Market","Base close","Selected close","Change","Trading date","Latest month pending","Market data unavailable.","Historical market prices. Aegora payouts are calculated separately.","Loading market data","Bitcoin|Gold ETF|Ethereum|US real estate ETF|WTI futures|Nasdaq Composite|KOSPI"],
  fr: ["Indicateurs macroéconomiques","Sept marchés équipondérés, cours de clôture mensuels. Base 100 sur 24 mois.","Mois de base","Mois observé","Données","Cours et variations","Marché","Cours de base","Cours observé","Variation","Date du cours","Dernier mois en attente","Données indisponibles.","Indice historique. Les versements Aegora sont calculés séparément.","Chargement","Bitcoin|ETF or|Ethereum|ETF immobilier américain|Contrats WTI|Nasdaq Composite|KOSPI"],
  ja: ["マクロ経済モニター","7市場の月末終値を均等配分。基準月を100として24か月間を比較します。","基準月","観測月","収録期間","市場別の終値と騰落率","市場","基準終値","観測終値","騰落率","取引日","最新月の更新待ち","データを取得できません。","過去の市場価格です。Aegoraの分配額は別途算定します。","読み込み中","ビットコイン|金ETF|イーサリアム|米国不動産ETF|WTI先物|ナスダック総合|韓国総合株価指数"],
  zh: ["宏观经济监测","七个市场等权重，采用月末收盘价。基期为100，比较期为24个月。","基准月","观测月","数据范围","各市场收盘价及涨跌幅","市场","基准收盘价","观测收盘价","涨跌幅","交易日","最新月份待更新","市场数据暂不可用。","历史市场价格指数。Aegora 的分配金额另行计算。","正在加载","比特币|黄金ETF|以太坊|美国房地产ETF|WTI期货|纳斯达克综合指数|韩国综合股价指数"],
  ru: ["Макроэкономические показатели","Семь рынков с равными весами. Цены закрытия на конец месяца, база 100, период 24 месяца.","Базовый месяц","Месяц наблюдения","Период данных","Цены и изменения по рынкам","Рынок","Базовая цена","Цена закрытия","Изменение","Дата торгов","Ожидаются данные за последний месяц","Данные недоступны.","Исторический индекс цен. Выплаты Aegora рассчитываются отдельно.","Загрузка данных","Биткоин|Золотой ETF|Эфириум|ETF недвижимости США|Фьючерсы WTI|Nasdaq Composite|KOSPI"]
};
const symbols = ['BTC-USD','GLD','ETH-USD','VNQ','CL=F','^IXIC','^KS11'];
let pending;
function monthNumber(key) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return NaN;
  return Number(key.slice(0,4))*12+Number(key.slice(5));
}
function validDate(date,key) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !date.startsWith(key+'-')) return false;
  const time = Date.parse(date+'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===date;
}
function validateArchive(archive) {
  if (!Array.isArray(archive?.symbols) || archive.symbols.length!==symbols.length ||
      !symbols.every((symbol,i)=>archive.symbols[i]===symbol) ||
      !archive.months || typeof archive.months!=='object' || Array.isArray(archive.months)) return null;
  const keys=Object.keys(archive.months).sort();
  if (keys.length<25) return null;
  for (const [i,key] of keys.entries()) {
    const month=monthNumber(key), row=archive.months[key];
    // The chart promises seven equally weighted markets and 24 consecutive months.
    if (!Number.isFinite(month) || (i>0 && month!==monthNumber(keys[i-1])+1) ||
        !Array.isArray(row?.closeE8) || row.closeE8.length!==symbols.length ||
        !Array.isArray(row.asOf) || row.asOf.length!==symbols.length ||
        !row.closeE8.every(price=>typeof price==='string' && /^[1-9]\d*$/.test(price) && Number.isSafeInteger(Number(price))) ||
        !row.asOf.every(date=>validDate(date,key))) return null;
  }
  return {months:archive.months,keys};
}
export async function requestArchive(request=fetch) {
  for (const url of ['/api/macro-index','/macro/months.json']) {
    try {
      const response = await request(url);
      if (!response.ok) continue;
      const archive = validateArchive(await response.json());
      if (archive) return archive;
    } catch { /* Static previews use the bundled observations. */ }
  }
  throw Error('Missing market archive');
}
function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
const ratio = (start,end) => BigInt(end) * 10000n / BigInt(start);
export function indexValue(base,row) {
  return Number(row.closeE8.reduce((sum,price,i) => sum + ratio(base.closeE8[i],price),0n) / 7n) / 100;
}
class MacroChart extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); }
  async connectedCallback() {
    const root = this.shadowRoot;
    const lang = document.documentElement.lang.split('-')[0] || 'ko', t = labels[lang] || labels.en;
    const fmt = (value,places=2) => value.toLocaleString(lang,{maximumFractionDigits:places});
    root.innerHTML = '<link rel="stylesheet" href="/macro/chart.css"><section><h2>'+t[0]+'</h2><p>'+t[1]+'</p><small role="status">'+t[14]+'</small><div hidden><div class="controls"><label>'+t[2]+'<select></select></label><strong></strong></div><canvas role="img"></canvas><label class="range">'+t[3]+' <output></output><input type="range" min="0" max="24" value="24"></label><details><summary>'+t[5]+'</summary><div class="scroll"><table><thead><tr></tr></thead><tbody></tbody></table></div></details><p><small>'+t[13]+' · Yahoo Finance</small></p></div></section>';
    const get = selector => root.querySelector(selector), status = get('[role=status]'), panel = get('[hidden]');
    try {
      pending ??= requestArchive().catch(error => {pending=null; throw error;});
      const {months,keys} = await pending;
      if (!this.isConnected) return;
      const start = get('select'), focus = get('input'), canvas = get('canvas'), names = t[15].split('|');
      const last = keys.at(-1), now = new Date(), expected = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),0)).toISOString().slice(0,7);
      status.textContent = t[4]+' '+keys[0]+' – '+last+(last < expected ? ' · '+t[11] : '');
      keys.slice(0,-24).reverse().forEach(key => start.add(new Option(key,key)));
      [6,7,8,9,10].forEach(i => get('thead tr').append(node('th',t[i])));
      panel.hidden = false;
      let draw;
      function render() {
        const i = keys.indexOf(start.value), windowKeys = keys.slice(i,i+25), j = Number(focus.value);
        const base = months[start.value], row = months[windowKeys[j]], values = windowKeys.map(key => indexValue(base,months[key]));
        const value = values[j], change = Number((value-100).toFixed(2));
        get('strong').textContent = fmt(value)+' ('+(change>0?'+':'')+fmt(change)+'%)';
        get('output').textContent = windowKeys[j];
        focus.setAttribute('aria-valuetext',windowKeys[j]);
        canvas.setAttribute('aria-label',t[0]+' '+windowKeys[j]+' '+fmt(value));
        const body = get('tbody');
        body.replaceChildren();
        symbols.forEach((symbol,k) => {
          const tr = document.createElement('tr'), th = document.createElement('th'), link = node('a',names[k]+' ('+symbol+')');
          link.href = 'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol)+'/history/';
          th.scope = 'row'; th.append(link);
          const rate = Number(ratio(base.closeE8[k],row.closeE8[k])-10000n)/100;
          tr.append(th,node('td',fmt(Number(base.closeE8[k])/1e8)),node('td',fmt(Number(row.closeE8[k])/1e8)),node('td',fmt(rate)+'%'),node('td',row.asOf[k]));
          body.append(tr);
        });
        draw = () => plot(canvas,windowKeys,values,j,fmt);
        draw();
      }
      start.addEventListener('change',render);
      focus.addEventListener('input',render);
      render();
      this.observer = new ResizeObserver(() => draw());
      this.observer.observe(canvas);
    } catch { panel.hidden=true; status.textContent=t[12]; }
  }
  disconnectedCallback() { this.observer?.disconnect(); }
}
customElements.define('aegora-macro',MacroChart);
