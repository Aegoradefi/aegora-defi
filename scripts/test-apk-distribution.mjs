import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import worker from '../worker/access.mjs';

const root=new URL('../dist/',import.meta.url);
const artifact='aegora-ai-beta-v0.1.0.apk';
const path='/downloads/'+artifact;
const domain='https://aegora.test';
const sha='a70955e4ee608387f910e64f10a29bdc960c3542d8d741fac0b5dcc20c96ad0f';

test('production homepage menu ends in the versioned beta download', async()=>{
 const page=await readFile(new URL('index.html',root),'utf8');
 const menu=page.match(/<details class="mobile-menu">([\s\S]*?)<\/details>/)[1];
 assert.match(menu,/download="aegora-ai-beta-v0\.1\.0\.apk"[^]*<\/a><\/nav>\s*$/);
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
