import test from 'node:test';
import assert from 'node:assert/strict';
import {commonFinalized} from '../worker/pol-ilo-finality.mjs';
import {nodes} from '../worker/polygon-batch.mjs';
import worker from '../worker/access.mjs';

test('use the common finalized block only, reject inconsistent RPC replies',async()=>{
  for(const mode of ['ok','chain','hash','height','time','stale','empty','failure','sameForkConflict']){
    const calls=[];
    const query=async(node,jobs)=>{
      const tag=jobs[1][1][0];
      calls.push(tag);
      assert.deepEqual(jobs,[['eth_chainId',[]],['eth_getBlockByNumber',[tag,false]]]);
      const high=node===nodes[1];
      if(high && mode==='failure')throw Error();
      const block={number:high && mode!=='sameForkConflict' && (tag==='finalized'||mode==='height')?'0x12':'0x11',
        timestamp:mode==='stale'?'0x1':high && mode==='time'?'0x99':'0x98',
        hash:'0x'+(high && ['hash','sameForkConflict'].includes(mode)?'b':'a').repeat(64),transactions:[]};
      return new Map([[1,{result:high && mode==='chain'?'0x1':'0x89'}],[2,{result:mode==='empty'?null:block}]]);
    };
    const task=commonFinalized(query,()=>200);
    if(mode==='ok'){
      const block=await task;
      assert.deepEqual(Object.keys(block),['number','hash','timestamp']);
      assert.equal(block.number,'0x11');assert.deepEqual(calls,['finalized','finalized','0x11']);
    }else await assert.rejects(task);
  }
});
test('finality route requires a same-origin authenticated member and accepts no RPC input',async()=>{
  const origin='https://aegora-defi.com',url=origin+'/api/polygon/ilo-finalized';
  for(const [method,source,body,status] of [['GET',origin,null,403],['POST','https://example.org',null,403],
    ['POST',origin,'{}',403],['POST',origin,null,401]]){
    const response=await worker.fetch(new Request(url,{method,headers:{origin:source},body}),{});
    assert.equal(response.status,status);assert.match(response.headers.get('cache-control'),/no-store/);
  }
});

test('Workers empty POST stream reaches membership check, data and broken streams do not',async()=>{
  const origin='https://aegora-defi.com';
  for(const [chunks,status] of [[[],401],[[0],401],[[0,1],403],[[1],403],[null,403]]){
    const body=new ReadableStream({start(controller){
      if(!chunks)return controller.error(Error('failed'));
      for(const n of chunks)controller.enqueue(new Uint8Array(n));
      controller.close();
    }});
    const req=new Request(origin+'/api/polygon/ilo-finalized',{method:'POST',headers:{origin},body,duplex:'half'});
    assert.equal((await worker.fetch(req,{})).status,status);
  }
});

test('only a transient node failure is retried once, same node and same finalized tag',async()=>{
  for(const reason of ['timeout','invalid','rate_limit','transport']){
    let attempts=0;
    const run=commonFinalized(async(node,calls)=>{
      assert.deepEqual(calls[1],['eth_getBlockByNumber',['finalized',false]]);
      if(node===nodes[0] && (++attempts===1 || reason==='transport'))throw Object.assign(Error(reason),{retry:true});
      return new Map([[1,{result:'0x89'}],[2,{result:{number:'0x10',timestamp:'0x100',hash:'0x'+'1'.repeat(64)}}]]);
    },()=>256);
    if(reason==='timeout')assert.equal((await run).number,'0x10');
    else await assert.rejects(run);
    assert.equal(attempts,['timeout','transport'].includes(reason)?2:1);
  }
});
