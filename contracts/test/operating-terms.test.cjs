const {test} = require('node:test');
const assert = require('node:assert/strict');
const {ethers} = require('ethers');
const ganache = require('ganache');
const {compile} = require('../operator/compile.cjs');

test('operating receipts, exit dates, dividend generations and turbine matching', async t => {
  const rpc = ganache.provider({logging:{quiet:true}});
  const provider = new ethers.BrowserProvider(rpc);
  t.after(async () => { provider.destroy(); await rpc.disconnect(); });
  const {abi, bytecode} = compile(false, true).OperatingTerms;
  const terms = await new ethers.ContractFactory(abi, bytecode, await provider.getSigner()).deploy();
  await terms.waitForDeployment();
  const u = n => ethers.parseUnits(String(n), 6);
  const day = 86400;
  assert.deepEqual([...(await terms.splitReceipt(u(1000)))], [u(100),u(630),u(270)]);
  assert.deepEqual([...(await terms.splitReceipt(11))], [1n,7n,3n]);
  assert.equal(await terms.monthlyOperatingTarget(u(630)),u('17.01'));
  for (let d=0; d<=21; d++) {
    assert.equal(await terms.exitFeeBps(d*day),BigInt(Math.max(0,500-25*d)));
  }
  assert.deepEqual([...(await terms.principalExit(u(900),0))],[u(45),u(855)]);
  const start = 21 * day;
  const epoch = 8 * 3600;
  assert.equal(await terms.STATIC_EPOCH(), BigInt(epoch));
  assert.equal(await terms.STATIC_EPOCH_BPS(), 3n);
  assert.equal(await terms.eligibleTarget(u(630),0,start),0n);
  assert.equal(await terms.eligibleTarget(u(630),0,start + epoch - 1),0n);
  assert.equal(await terms.eligibleTarget(u(630),0,start + epoch),u('0.189'));
  assert.equal(await terms.eligibleTarget(u(630),start + epoch,start + 2*epoch - 1),0n);
  assert.equal(await terms.eligibleTarget(u(630),0,22*day),u('0.567'));
  assert.equal(await terms.eligibleTarget(u(630),0,30*day),u('5.103'));
  assert.equal(await terms.eligibleTarget(u(630),0,51*day),u('17.01'));
  assert.equal(await terms.eligibleTarget(u(630),30*day,51*day),u('11.907'));
  assert.equal(await terms.eligibleTarget(u(630),0,360*day),u('192.213'));
  const split = start + epoch + 1;
  assert.equal(await terms.eligibleTarget(1700n,0,split),0n);
  assert.equal(await terms.eligibleTarget(1700n,split,start + 2*epoch),1n);
  assert.equal(await terms.eligibleTarget(1700n,0,start + 2*epoch),1n);
  await assert.rejects(terms.eligibleTarget(1n,split,split-1));
  const shares = [...await terms.generationQuotes(u(30))];
  assert.deepEqual(shares, [4.8,3,2.4,2.1,1.8,1.8,1.8,1.8,1.5,1.5,1.5,1.5,1.5,1.5,1.5].map(u));
  assert.equal(shares.reduce((a,b)=>a+b),u(30));
  assert.equal((await terms.generationQuotes(1)).reduce((a,b)=>a+b),0n);
  const quote = async (profit, interest, dynamic, match) =>
    [...await terms.fundingQuote(...[profit,interest,dynamic,match].map(u))];
  assert.deepEqual(await quote(30,30,30,30),[90,60,30,0].map(u));
  assert.deepEqual(await quote(30,30,30,5),[40,35,5,25].map(u));
  assert.deepEqual(await quote(30,30,30,0),[30,30,0,30].map(u));
  assert.deepEqual(await quote(75.60,17.01,17.01,17.01),[51.03,92.61,0,0].map(u));
  assert.deepEqual(await quote(0,17.01,17.01,17.01),[51.03,17.01,34.02,0].map(u));
  await assert.rejects(quote(30,30,5,6));
  const bnb = await terms.BNB_USDT(), polygon = await terms.POLYGON_USDC();
  for (const [chain,token,unit] of [[56,bnb,10n**18n],[137,polygon,10n**6n]]) {
    assert.deepEqual([...await terms.turbineQuote(chain,token,unit,u(30),u(12))],[u(1),u(1),83333333n]);
    assert.deepEqual([...await terms.turbineQuote(chain,token,unit*30n,u(30),u(12))],[u(30),u(30),2500000000n]);
    await assert.rejects(terms.turbineQuote(chain,token,unit,0,u(12)));
    await assert.rejects(terms.turbineQuote(chain,token,unit,u(1),0));
  }
  await assert.rejects(terms.turbineQuote(56,polygon,1,u(30),u(12)));
  await assert.rejects(terms.turbineQuote(56,bnb,10n**18n+1n,u(30),u(12)));
  for (const [wait,pct] of [[0,20],[10,15],[20,10],[30,5],[60,0]]) {
    assert.deepEqual([...await terms.staticRelease(u(100),wait)],[u(pct),u(100-pct)]);
  }
  await assert.rejects(terms.staticRelease(u(100),21));
});
