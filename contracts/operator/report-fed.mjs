// Run once for a preview, or --publish --watch on the configured reporter host.
import {ethers} from 'ethers';
import {fedObservations,dateLabel,todayUTC} from '../../worker/fed-source.mjs';
import {setTimeout as delay} from 'node:timers/promises';

const publish = process.argv.includes('--publish');
const provider = new ethers.JsonRpcProvider(process.env.BOT_RPC);
if (!process.env.BOT_RPC || !ethers.isAddress(process.env.FED_RATE_BOOK)) throw Error('Set BOT_RPC and FED_RATE_BOOK');
const signer = publish ? new ethers.Wallet(process.env.FED_REPORTER_KEY,provider) : provider;
const book = new ethers.Contract(process.env.FED_RATE_BOOK,[
  'function nextDay() view returns(uint256)','function reporter() view returns(address)','function report(uint256,int16[])'
],signer);

async function sync() {
  if ((await provider.getNetwork()).chainId!==677n) throw Error('Expected BOT chain 677');
  if (publish && (await book.reporter())!==signer.address) throw Error('Incorrect reporter');
  for (;;) {
    const first = Number(await book.nextDay()), end = Math.min(first+31,todayUTC());
    if (first>end) return;
    const data = await fedObservations(first,end);
    const rates = [];
    for (let day=first; day<=end && data.has(day); ++day) rates.push(data.get(day));
    console.log(dateLabel(first),rates);
    if (!rates.length || !publish) return;
    const tx = await book.report(first,rates,{chainId:677});
    await tx.wait();
    if (rates.length<32) return;
  }
}

try {
  if (process.argv.includes('--watch')) {
    for (;;) {
      try { await sync(); } catch (error) { console.error(error.shortMessage || error.message); }
      await delay(15*60*1000);
    }
  } else await sync();
} finally { provider.destroy(); }
