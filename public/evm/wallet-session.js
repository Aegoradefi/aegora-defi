'use strict';

// An address proof for this browser tab. Wallet prompts are bound to the signed account and chain.
globalThis.AegoraWalletSession = class {
  static duration = 30 * 60 * 1000;

  constructor(raw, onInvalidate = () => {}) {
    this.raw = raw;
    this.onInvalidate = onInvalidate;
    this.generation = 0;
    this.expected = null;
    this.proof = null;
    this.handlers = {
      accountsChanged: list => {
        if (this.expected && list?.[0]?.toLowerCase() !== this.expected.address.toLowerCase()) {
          this.invalidate(Array.isArray(list) && !list.length ? 'WALLET_NOT_READY' : undefined);
        }
      },
      chainChanged: id => {
        if (this.expected && BigInt(id).toString() !== this.expected.chainId) this.invalidate();
      },
      disconnect: () => this.invalidate()
    };
    for (const [name, fn] of Object.entries(this.handlers)) raw.on?.(name, fn);
    this.transport = {request: request => this.request(request)};
  }

  invalidate(reason) {
    this.generation++;
    this.proof = this.expected = null;
    clearTimeout(this.timer);
    this.onInvalidate(reason);
  }

  dispose() {
    for (const [name, fn] of Object.entries(this.handlers)) this.raw.removeListener?.(name, fn);
    this.invalidate();
  }

  static async wait(request, ms=12000) {
    let timer;
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Object.assign(Error('Wallet timeout'),{code:'WALLET_TIMEOUT'})),ms);
    });
    try { return await Promise.race([request,timeout]); }
    finally { clearTimeout(timer); }
  }

  async identity() {
    const [accounts, chain] = await AegoraWalletSession.wait(Promise.all([
      this.raw.request({method:'eth_accounts'}), this.raw.request({method:'eth_chainId'})
    ]));
    if (!accounts?.[0]) throw Object.assign(this.invalid(),{code:'WALLET_NOT_READY'});
    return {address:ethers.getAddress(accounts[0]),chainId:BigInt(chain).toString()};
  }

  invalid() { return Object.assign(Error('서명이 만료되었거나 계정이 변경됐습니다. 다시 연결해 주세요.'),{code:'INVALID_WALLET_PROOF'}); }

  message(p) {
    const origin = new URL(location.href);
    return origin.host+' wants you to sign in with your Ethereum account:\n'+p.address+
      '\n\nConfirm this account connection to Aegora.'+(p.oneTouchRef?' One-touch signup referrer: '+p.oneTouchRef+'. No asset transfer.':'')+'\n\nURI: '+origin.origin+
      '\nVersion: 1\nChain ID: '+p.chainId+'\nNonce: '+p.nonce+
      '\nIssued At: '+new Date(p.issued).toISOString()+
      '\nExpiration Time: '+new Date(p.issued+AegoraWalletSession.duration).toISOString();
  }

  validTime(p) {
    const age = Date.now() - p.issued;
    return Number.isSafeInteger(p.issued) && age >= -90000 && age < AegoraWalletSession.duration;
  }

  async confirm(p, tag) {
    const current = await this.identity();
    if (tag !== this.generation || current.address !== p.address || current.chainId !== p.chainId ||
        p.origin !== new URL(location.href).origin || !this.validTime(p)) throw this.invalid();
  }

  async verify(p, tag) {
    if (!p || !/^[0-9a-f]{32}$/.test(p.nonce) || !ethers.isHexString(p.signature) ||
        !this.validTime(p)) throw this.invalid();
    await this.confirm(p,tag);
    await this.verifySigner(p,this.message(p));
    await this.confirm(p,tag);
  }

  async verifySigner(p,text) {
    const code = await AegoraWalletSession.wait(this.raw.request({method:'eth_getCode',params:[p.address,'latest']}));
    let ownerSignature = false;
    if (code === '0x' || /^0xef0100[0-9a-f]{40}$/i.test(code)) {
      try { ownerSignature = ethers.verifyMessage(text,p.signature) === p.address; } catch { /* A delegate can use ERC-1271. */ }
    }
    if (!ownerSignature) {
      if (code === '0x') throw this.invalid();
      const abi = new ethers.Interface(['function isValidSignature(bytes32,bytes) view returns (bytes4)']);
      const data = abi.encodeFunctionData('isValidSignature',[ethers.hashMessage(text),p.signature]);
      const answer = await AegoraWalletSession.wait(this.raw.request({method:'eth_call',params:[{to:p.address,data},'latest']}));
      if (answer.toLowerCase() !== abi.encodeFunctionResult('isValidSignature',['0x1626ba7e'])) throw this.invalid();
    }
  }

  activate(p, tag) {
    if (tag !== this.generation || !this.validTime(p)) throw this.invalid();
    this.proof = this.expected = Object.freeze({...p});
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.invalidate(),p.issued + AegoraWalletSession.duration - Date.now());
    return this.proof;
  }

  async sign(issueChallenge, targetChain) {
    this.invalidate();
    const tag = this.generation;
    const granted = await AegoraWalletSession.wait(this.raw.request({method:'eth_requestAccounts'}),45000);
    if (!granted?.[0]) throw Object.assign(this.invalid(),{code:'WALLET_NOT_READY'});
    const address=ethers.getAddress(granted[0]);
    // Mobile wallets can acknowledge a selection before eth_accounts and eth_chainId catch up.
    let identity;
    for(const delay of [0,150,350,700,1200]){
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      if(tag!==this.generation)throw this.invalid();
      try { identity=await this.identity(); }
      catch(error) {
        if(error.code!=='WALLET_NOT_READY')throw error;
        identity=null;
      }
      if(identity?.address===address && (targetChain==null || identity.chainId===String(targetChain)))break;
    }
    if(tag!==this.generation || identity?.address!==address ||
        (targetChain!=null && identity.chainId!==String(targetChain)))
      throw Object.assign(this.invalid(),{code:'WALLET_NOT_READY'});
    const p = issueChallenge ? await issueChallenge(identity) : {...identity,origin:new URL(location.href).origin,issued:Date.now(),
      nonce:ethers.hexlify(crypto.getRandomValues(new Uint8Array(16))).slice(2)};
    if (tag !== this.generation || p.address !== identity.address || p.chainId !== identity.chainId ||
        p.origin !== new URL(location.href).origin || !this.validTime(p) || !/^[0-9a-f]{32}$/.test(p.nonce)) throw this.invalid();
    this.expected = p;
    await this.confirm(p,tag);
    const result = await AegoraWalletSession.wait(this.raw.request({method:'personal_sign',params:[
      ethers.hexlify(ethers.toUtf8Bytes(this.message(p))),p.address
    ]}),90000);
    await this.verify({...p,signature:result},tag);
    return this.activate({...p,signature:result},tag);
  }

  async restore(p) {
    const tag = ++this.generation;
    if (!p || !ethers.isAddress(p.address) || typeof p.chainId !== 'string') throw this.invalid();
    this.expected = p;
    await this.verify(p,tag);
    return this.activate(p,tag);
  }

  async check({passive=false}={}) {
    const p = this.proof, tag = this.generation;
    if (!p) throw this.invalid();
    try { await this.verify(p,tag); }
    catch (err) {
      if (tag === this.generation) this.invalidate(passive ? err?.code : undefined);
      throw err;
    }
    if (this.proof !== p) throw this.invalid();
    return p;
  }

  async request(request) {
    if (request.method === 'eth_sendTransaction') {
      const p = await this.check();
      const tx = request.params?.[0];
      if (this.proof !== p || !this.validTime(p) || !tx?.from || ethers.getAddress(tx.from) !== p.address ||
          (tx.chainId != null && BigInt(tx.chainId).toString() !== p.chainId)) throw this.invalid();
      const bound = {...tx,chainId:ethers.toQuantity(BigInt(p.chainId))};
      return this.raw.request({method:'eth_sendTransaction',params:[bound]});
    }
    if (request.method === 'wallet_getCapabilities' || request.method === 'wallet_getCallsStatus') {
      const p=this.proof;
      if (!p || !this.validTime(p) || !['56','137'].includes(p.chainId)) throw this.invalid();
      const chainId=ethers.toQuantity(BigInt(p.chainId));
      if (request.method==='wallet_getCapabilities') {
        const [account,chains]=request.params||[];
        if (account!==p.address || !Array.isArray(chains) || chains.length!==1 || chains[0]!==chainId) throw this.invalid();
        return this.raw.request({method:request.method,params:[account,[chainId]]});
      }
      const id=request.params?.[0];
      if (!ethers.isHexString(id,32)) throw this.invalid();
      return this.raw.request({method:request.method,params:[id]});
    }
    if (request.method === 'wallet_sendCalls') {
      const p=await this.check();
      const tx=request.params?.[0];
      if (this.proof!==p || !this.validTime(p) || !['56','137'].includes(p.chainId) ||
          tx?.version!=='2.0.0' || tx.atomicRequired!==true || !ethers.isHexString(tx.id,32) ||
          tx.from!==p.address || tx.chainId!==ethers.toQuantity(BigInt(p.chainId)) ||
          !Array.isArray(tx.calls) || tx.calls.length!==2) throw this.invalid();
      const calls=tx.calls.map(({to,data,value})=>{
        if (!ethers.isAddress(to) || !ethers.isHexString(data,true) || !ethers.isHexString(value)) throw this.invalid();
        return {to,data,value};
      });
      if (BigInt(calls[0].value)!==0n || BigInt(calls[1].value)<=0n ||
          calls[1].data.slice(0,10)!==ethers.id('charge(bytes32,uint80,uint256,uint256)').slice(0,10)) throw this.invalid();
      return this.raw.request({method:'wallet_sendCalls',params:[{version:'2.0.0',id:tx.id,from:p.address,
        chainId:tx.chainId,atomicRequired:true,calls}]});
    }
    // Other wallet prompts, including delegation, remain unavailable.
    if (/^eth_get/.test(request.method) || ['eth_accounts','eth_chainId','eth_call','eth_estimateGas',
      'eth_blockNumber','eth_gasPrice','eth_feeHistory','eth_maxPriorityFeePerGas','eth_newFilter',
      'eth_newBlockFilter','eth_uninstallFilter','net_version'].includes(request.method)) return this.raw.request(request);
    throw this.invalid();
  }
};
