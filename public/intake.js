'use strict';
globalThis.AegoraIntake = (() => {
  const abi = new ethers.Interface([
    'function balanceOf(address) view returns (uint256)', 'function decimals() view returns (uint8)'
  ]);
  function recipient(chain, value) {
    const raw = value.trim();
    const valid = chain.gasType ? /^0x[\da-f]{64}$/i.test(raw) : /^0x[\da-fA-F]{40}$/.test(raw) && ethers.isAddress(raw);
    if (!valid || /^0x0+$/i.test(raw)) throw Error('이 체인의 공개 수취 주소를 확인해 주세요.');
    const address = chain.gasType ? raw.toLowerCase() : ethers.getAddress(raw);
    if (chain.assets.some(a => (a.address || a.type.split('::')[0]) === address))
      throw Error('토큰 식별자 대신 자산을 받을 지갑 주소를 입력해 주세요.');
    return address;
  }
  async function post(url, body, signal) {
    const response = await fetch(url, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal
    });
    if (!response.ok) throw Error('네트워크 응답 오류');
    return response.json();
  }
  function format(raw, decimals) {
    return ethers.formatUnits(BigInt(raw), decimals).replace(/\.0$/, '');
  }
  function evmRpc(request) {
    let id = 0;
    return async (method, params) => {
      const expected = ++id;
      const reply = await request({jsonrpc:'2.0', id:expected, method, params});
      if (reply.id !== expected || reply.error || !Object.hasOwn(reply, 'result')) throw Error('RPC 응답 오류');
      return reply.result;
    };
  }
  async function evmBalances(chain, owner, request) {
    const rpc = evmRpc(request);
    const [network, block] = await Promise.all([rpc('eth_chainId', []), rpc('eth_blockNumber', [])]);
    if (BigInt(network) !== chain.id || !/^0x[\da-f]+$/i.test(block)) throw Error('메인넷과 블록을 확인할 수 없습니다.');
    async function read(asset, method, args) {
      const data = abi.encodeFunctionData(method, args);
      const bytes = await rpc('eth_call', [{to: asset.address, data}, block]);
      return abi.decodeFunctionResult(method, bytes)[0];
    }
    const results = await Promise.allSettled([
      ...chain.assets.map(async asset => {
        const [digits, raw] = await Promise.all([read(asset, 'decimals', []), read(asset, 'balanceOf', [owner])]);
        if (Number(digits) !== asset.decimals) throw Error('토큰 소수점 불일치');
        return format(raw, asset.decimals);
      }),
      rpc('eth_getBalance', [owner, block]).then(raw => format(raw, 18))
    ]);
    return results.map(r => r.status === 'fulfilled' ? r.value : null);
  }
  async function suiBalances(chain, owner, request) {
    const assets = [...chain.assets, {type: chain.gasType, decimals: 9}];
    const fields = assets.map((asset, i) =>
      'b' + i + ': balance(coinType: ' + JSON.stringify(asset.type) + ') { totalBalance }');
    const result = await request({query: '{ chainIdentifier address(address: ' + JSON.stringify(owner) + ') { ' + fields.join(' ') + ' } }'});
    if (result.data?.chainIdentifier !== chain.genesis || !result.data.address) throw Error('Sui 메인넷 응답을 확인할 수 없습니다.');
    return assets.map((asset, i) => {
      const amount = result.data.address['b' + i]?.totalBalance;
      return typeof amount === 'string' && /^\d+$/.test(amount) ? format(amount, asset.decimals) : null;
    });
  }
  async function balances(chain, value, transport = post) {
    const owner = recipient(chain, value);
    return withNetwork(chain, transport, request => (chain.gasType ? suiBalances : evmBalances)(chain, owner, request));
  }
  async function withNetwork(chain, transport, run) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 14000);
    try { return await run(payload => transport(chain.rpc, payload, stop.signal)); }
    finally { clearTimeout(timer); }
  }
  const transfer = new ethers.Interface(['event Transfer(address indexed from,address indexed to,uint256 value)']);
  async function evmReceipt(chain, owner, hash, request) {
    if (!ethers.isHexString(hash, 32)) throw Error('거래 해시는 0x로 시작하는 64자리입니다.');
    const rpc = evmRpc(request);
    const [network, receipt] = await Promise.all([rpc('eth_chainId', []), rpc('eth_getTransactionReceipt', [hash])]);
    if (BigInt(network) !== chain.id) throw Error('다른 체인의 응답입니다.');
    if (!receipt || receipt.transactionHash?.toLowerCase() !== hash.toLowerCase()) throw Error('이 체인에서 영수증을 찾지 못했습니다.');
    if (receipt.status !== '0x1') throw Error('성공한 거래의 영수증이 필요합니다.');
    const block = await rpc('eth_getBlockByNumber', [receipt.blockNumber, false]);
    if (!block?.hash || block.hash.toLowerCase() !== receipt.blockHash?.toLowerCase()) throw Error('현재 체인의 블록에 포함되지 않은 거래입니다.');
    const sums = chain.assets.map(() => 0n);
    for (const log of receipt.logs) {
      const i = chain.assets.findIndex(asset => asset.address.toLowerCase() === log.address.toLowerCase());
      if (i < 0 || log.removed || log.topics[0] !== transfer.getEvent('Transfer').topicHash) continue;
      const {from, to, value} = transfer.decodeEventLog('Transfer', log.data, log.topics);
      if (to === owner) sums[i] += value;
      if (from === owner) sums[i] -= value;
    }
    return sums;
  }
  async function suiReceipt(chain, owner, digest, request) {
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(digest)) throw Error('Sui 거래 다이제스트를 확인해 주세요.');
    const sums = chain.assets.map(() => 0n);
    const seen = new Set();
    let cursor = null;
    do {
      const body = await request({query:
        'query Inflow($digest:String!, $cursor:String){ chainIdentifier transaction(digest:$digest){ digest effects { status ' +
        'balanceChanges(first:50,after:$cursor){nodes{owner{address} coinType{repr} amount} pageInfo{hasNextPage endCursor}} } } }',
        variables:{digest, cursor}});
      if (body.errors?.length || body.data?.chainIdentifier !== chain.genesis) throw Error('Sui 거래 조회에 실패했습니다.');
      const tx = body.data?.transaction;
      if (!tx || tx.digest !== digest) throw Error('Sui 메인넷에서 이 거래를 찾지 못했습니다.');
      if (tx.effects?.status !== 'SUCCESS') throw Error('성공한 거래가 아닙니다.');
      const page = tx.effects.balanceChanges;
      if (!Array.isArray(page?.nodes) || typeof page.pageInfo?.hasNextPage !== 'boolean') throw Error('잔액 변동 내역을 확인할 수 없습니다.');
      for (const change of page.nodes) {
        const i = chain.assets.findIndex(asset => asset.type === change.coinType?.repr);
        if (i >= 0 && change.owner?.address?.toLowerCase() === owner) {
          if (typeof change.amount !== 'string' || !/^-?\d+$/.test(change.amount)) throw Error('거래 수량이 올바르지 않습니다.');
          sums[i] += BigInt(change.amount);
        }
      }
      if (!page.pageInfo.hasNextPage) break;
      cursor = page.pageInfo.endCursor;
      if (!cursor || seen.has(cursor)) throw Error('다음 거래 내역을 불러올 수 없습니다.');
      seen.add(cursor);
    } while (true);
    return sums;
  }
  async function inflow(chain, value, hash, transport = post) {
    const owner = recipient(chain, value);
    const sums = await withNetwork(chain, transport, request =>
      (chain.gasType ? suiReceipt : evmReceipt)(chain, owner, hash.trim(), request));
    return chain.assets.flatMap((asset, i) => sums[i] > 0n ? [{name:asset.name, amount:format(sums[i], asset.decimals)}] : []);
  }
  return {recipient, balances, inflow};
})();
