// Runs the real handler with fake Auth, database and push transports. No network or real notifications.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const fixture = {
  user: { id: '33333333-3333-4333-8333-333333333333' }, role: 'parent', language: 'en',
  result: { status: 'saved', ids: ['request'] }, sent: [], queries: [], rpc: [], vapid: true, failPush: false,
};
globalThis.__accessTest = fixture;
let handler;
globalThis.Deno = {
  env: { get(key) { return key === 'VAPID_PRIVATE_KEY' ? fixture.vapid ? 'test-key' : undefined : ({ SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' })[key]; } },
  serve(fn) { handler = fn; },
};
const supabaseMock = `
const f=globalThis.__accessTest;
class Query {
  constructor(table){this.table=table;this.filters=[];f.queries.push(this);}
  select(fields){this.fields=fields;return this;}
  eq(key,value){this.filters.push([key,value]);return this;}
  in(key,value){this.filters.push([key,value]);return this;}
  order(){return this;} limit(){return this;} update(value){this.updated=value;return this;} upsert(value){this.upserted=value;return this;}
  maybeSingle(){this.single=true;return this;}
  then(resolve,reject){
    let data=[];
    if(this.table==='profiles') data=this.single ? this.fields==='role' ? {role:f.role} : {first_name:'Alex'} : [{id:f.user.id,first_name:'Alex'}];
    if(this.table==='parent_child_links') data=[{child_id:f.user.id}];
    if(this.table==='child_access_requests') data=this.updated ? [{id:'request'}] : [{id:'request',parent_id:'parent',child_id:f.user.id,section:'math',last_requested_at:new Date().toISOString()}];
    if(this.table==='access_request_preferences') data=[{user_id:'parent',language:f.language}];
    if(this.table==='push_subscriptions') data=[{user_id:'parent',endpoint:'https://example.invalid/push',p256dh:'key',auth:'auth'}];
    return Promise.resolve({data,error:null}).then(resolve,reject);
  }
}
export function createClient(url,key){return key==='anon' ? {auth:{getUser:async()=>({data:{user:f.user},error:null})}} : {from:table=>new Query(table),rpc:async(name,args)=>{f.rpc.push({name,args});return {data:f.result,error:null};}};}
`;
const pushMock = `export default {setVapidDetails(){},async sendNotification(subscription,payload){const f=globalThis.__accessTest;if(f.failPush)throw Error('fake delivery failure');f.sent.push(JSON.parse(payload));}};`;
const result = await build({ entryPoints: ['supabase/functions/child-access-request/index.ts'], bundle: true, write: false, platform: 'node', format: 'esm', plugins: [{ name: 'fake-transports', setup(api) {
  api.onResolve({ filter: /^https:\/\/esm.sh\/@supabase/ }, () => ({path:'supabase',namespace:'fixture'}));
  api.onResolve({ filter: /^npm:web-push/ }, () => ({path:'push',namespace:'fixture'}));
  api.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:args.path==='supabase'?supabaseMock:pushMock,loader:'js'}));
} }] });
await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const call = async body => {
  const response = await handler(new Request('https://example.invalid/function',{method:'POST',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify(body)}));
  return {status:response.status,data:await response.json()};
};
const childId=fixture.user.id;
fixture.user=null;
assert.equal((await call({action:'list'})).status,401);
fixture.user={id:childId};fixture.role='child';
assert.equal((await call({action:'list'})).status,403);
assert.equal((await call({action:'dismiss',id:'request'})).status,403);
assert.equal((await call({action:'request',childId,section:'unknown'})).status,400);
let response=await call({action:'request',childId,section:'math',language:'ru',parentId:'stranger'});
assert.equal(response.data.status,'saved');assert.equal(response.data.push_sent,1);
assert.equal(fixture.rpc.at(-1).args.p_actor,childId);
assert.match(fixture.sent.at(-1).body,/Alex wants to try: Math/);
fixture.language='ru';
await call({action:'request',childId,section:'math',language:'en'});
assert.match(fixture.sent.at(-1).body,/хочет попробовать: Математика/);
fixture.result={status:'already_requested',ids:[]};
const count=fixture.sent.length;
assert.equal((await call({action:'request',childId,section:'math'})).data.status,'already_requested');
assert.equal(fixture.sent.length,count);
fixture.result={status:'saved',ids:['request']};fixture.failPush=true;
assert.deepEqual((await call({action:'request',childId,section:'math'})).data,{status:'saved',push_sent:0});
fixture.failPush=false;fixture.vapid=false;
assert.equal((await call({action:'request',childId,section:'math'})).data.status,'saved');
fixture.role='parent';
assert.equal((await call({action:'dismiss',id:'request'})).status,200);
const update=fixture.queries.findLast(query=>query.updated);
assert.ok(update.filters.some(([key,value])=>key==='parent_id'&&value===childId));
assert.ok(update.filters.some(([key])=>key==='child_id'));
console.log('PASS: authentication, parent-only actions, trusted actor, parent-language push, deduplication, durable save without push and scoped dismissal');
