const assert=require('assert'),fs=require('fs'),vm=require('vm');
const {webcrypto}=require('crypto');
(async()=>{
  let handler, authed=true, banned=false, rpcCalls=[], result={ok:true,expiresInSeconds:1800};
  const src=fs.readFileSync('supabase/functions/short-code/index.ts','utf8').replace(/^import .*;\s*$/m,'');
  const fakeCreate=(_url,key)=>key==='anon' ? {auth:{getUser:async()=>({data:{user:authed ? {id:'test-uid'} : null}})}} : {
    from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{banned},error:null})})})}),
    rpc:async(name,args)=>{rpcCalls.push({name,args}); return {data:result,error:null};}
  };
  const ctx={createClient:fakeCreate,Response,Request,TextDecoder,crypto:webcrypto,console,Deno:{env:{get:k=>({SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service'})[k]},serve:f=>{handler=f}}};
  vm.runInNewContext(src,ctx);
  const call=body=>handler(new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer auth','content-type':'application/json'},body:JSON.stringify(body)}));
  let r=await call({action:'create',kind:'friend',payload:'QUJD'}), j=await r.json(); assert.equal(r.status,200); assert(/^\d{6}$/.test(j.code)); assert.equal(rpcCalls[0].args.p_uid,'test-uid');
  authed=false; r=await call({action:'resolve',kind:'backup',code:'123456'}); assert.equal(r.status,401); assert.equal(rpcCalls.length,1);
  authed=true; r=await call({action:'resolve',kind:'backup',code:'123456',uid:'someone-else'}); assert.equal(r.status,400); assert.equal(rpcCalls.length,1);
  r=await call({action:'resolve',kind:'friend',code:'not-digits'}); assert.equal(r.status,400);
  r=await call({action:'create',kind:'backup',payload:'secret save'}); assert.equal(r.status,400);
  r=await call({action:'create',kind:'friend',payload:'A'.repeat(9000)}); assert.equal(r.status,400);
  result={error:'not_found'}; r=await call({action:'resolve',kind:'backup',code:'123456'}); assert.equal(r.status,404); assert.equal(rpcCalls.at(-1).args.p_uid,'test-uid');
  result={error:'rate_limited'}; r=await call({action:'resolve',kind:'friend',code:'123456'}); assert.equal(r.status,429);
  banned=true; const before=rpcCalls.length; r=await call({action:'resolve',kind:'friend',code:'123456'}); assert.equal(r.status,403); assert.equal(rpcCalls.length,before); banned=false;
  result={error:'collision'}; r=await call({action:'create',kind:'friend',payload:'QUJD'}); assert.equal(r.status,503); assert.equal(rpcCalls.length,before+8);
  result={ok:true}; r=await handler(new Request('https://example.invalid',{method:'OPTIONS'})); assert.equal(r.status,200);
  assert.equal(r.headers.get('cache-control'),'no-store');
  console.log('11 passed, 0 failed');
})().catch(e=>{console.error('FAIL short-code edge:',e.message);process.exitCode=1});
