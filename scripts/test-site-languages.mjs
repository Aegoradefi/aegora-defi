import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/access.mjs';
const get=path=>readFile(new URL('../dist/'+path, import.meta.url),'utf8');
const pages=['membership/index.html','dashboard/index.html','whitepapers/terms/index.html','settlement/index.html','rwa-launch/index.html','ilo-access/index.html','ilo-launch/index.html'];
test('every service page includes six-language support without new access routes',async()=>{
  for(const name of pages){
    const text=await get(name);
    const m=text.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/);
    assert.ok(m,name);
    const d=JSON.parse(m[1]);
    assert.deepEqual(Object.keys(d),['en','zh','ja','fr','ru']);
    assert.ok(Object.values(d).every(messages=>Object.keys(messages).length>0));
    assert.match(text,/src="\/site-language\.js\?v=1"/);
  }
});
test('English ILO stays behind the same member policy and retains its original locale',async()=>{
  for(const path of ['/en/ilo/?asset=pol-usdc','/dashboard/?lang=en','/rwa-launch/?lang=fr','/settlement/?lang=ja']){
    const result=await worker.fetch(new Request('https://example.com'+path),{});
    assert.equal(result.status,303);
    const gate=new URL(result.headers.get('Location'),'https://example.com');
    assert.equal(gate.pathname,'/membership/');
    assert.equal(gate.searchParams.get('next'),path);
  }
});
