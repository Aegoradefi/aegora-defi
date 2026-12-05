import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import worker from '../worker/access.mjs';

const root=new URL('../dist/',import.meta.url);
const artifact='aegora-ai-beta-v0.2.1.apk';
const path='/downloads/'+artifact;
const domain='https://aegora.test';
const sha='a5253ba454af11b9035c3b3b86c0afc1b9a8c9b9be3bd3db93c781028c547b86';

test('production homepage menu ends in the versioned beta download', async()=>{
 const page=await readFile(new URL('index.html',root),'utf8');
 const menu=page.match(/<details class="mobile-menu">([\s\S]*?)<\/details>/)[1];
 assert.match(menu,/download="aegora-ai-beta-v0\.2\.1\.apk"[^]*<\/a><\/nav>\s*$/);
 const dash=await readFile(new URL('app.js',root),'utf8');
 assert(dash.includes('app-apk-link')&&dash.includes(path));
 assert(dash.indexOf('app-apk-link')>dash.indexOf('railfoot'));
});
test('APK bytes match the verified beta, download is allowed without a session',async()=>{
 const bytes=await readFile(new URL(path.slice(1),root));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
 const methods=[];
 const env={ASSETS:{async fetch(req){methods.push(req.method);return new Response(req.method==='HEAD'?null:bytes);}}};
 const res=await worker.fetch(new Request(domain+path),env);
 assert.equal(res.status,200);
 assert.equal(res.headers.get('Content-Type'),'application/vnd.android.package-archive');
 assert.equal(res.headers.get('Content-Disposition'),'attachment; filename="'+artifact+'"');
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes);
 assert.equal((await worker.fetch(new Request(domain+path,{method:'HEAD'}),env)).status,200);
 assert.equal((await worker.fetch(new Request(domain+path,{method:'POST'}),env)).status,405);
 assert.deepEqual(methods,['GET','HEAD']);
});

test('the original beta keeps its URL and unpublished filenames are denied',async()=>{
 const env={ASSETS:{async fetch(){return new Response(null);}}};
 const old=await worker.fetch(new Request(domain+'/downloads/aegora-ai-beta-v0.1.0.apk',{method:'HEAD'}),env);
 assert.equal(old.status,200);
 assert.match(old.headers.get('Content-Disposition'),/v0\.1\.0\.apk/);
 assert.equal((await worker.fetch(new Request(domain+'/downloads/aegora-ai-beta-v0.9.0.apk'),env)).status,404);
});
