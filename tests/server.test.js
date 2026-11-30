'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('../server');

let server, base;
test.before(async()=>{
  delete process.env.GEMINI_API_KEY;
  process.env.ALLOWED_ORIGINS='https://app.example.test';
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.after(async()=>{await new Promise(resolve=>server.close(resolve));});

test('health endpoint reports server status without exposing secrets',async()=>{
  const r=await fetch(base+'/health',{headers:{Origin:'https://app.example.test'}});
  assert.equal(r.status,200);
  assert.equal(r.headers.get('access-control-allow-origin'),'https://app.example.test');
  const body=await r.json();
  assert.equal(body.ok,true);
  assert.equal(body.providers.gemini,false);
  assert.equal(JSON.stringify(body).includes('GEMINI_API_KEY'),false);
});
test('CORS rejects unapproved browser origins',async()=>{
  const r=await fetch(base+'/api/models',{headers:{Origin:'https://evil.example'}});
  assert.equal(r.status,403);
  assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('models endpoint reports no configured provider safely',async()=>{
  const r=await fetch(base+'/api/models',{headers:{Origin:'https://app.example.test'}});
  assert.equal(r.status,200);
  const body=await r.json();
  assert.deepEqual(body.models,[]);
});
test('chat endpoint refuses requests when server key is absent',async()=>{
  const r=await fetch(base+'/',{method:'POST',headers:{Origin:'https://app.example.test','Content-Type':'application/json'},body:JSON.stringify({prompt:'नमस्ते'})});
  assert.equal(r.status,503);
});
test('static app shell is served from Node',async()=>{
  const r=await fetch(base+'/');
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/text\/html/);
  assert.match(await r.text(),/Gopal Tiwari Nohar AI/);
});
test('private server files are never exposed as static assets',async()=>{
  const r=await fetch(base+'/server.js');
  assert.equal(r.status,404);
});
test('unknown API paths do not fall through to the app shell',async()=>{
  const r=await fetch(base+'/api/unknown');
  assert.equal(r.status,404);
});
