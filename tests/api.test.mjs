import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {initial} from '../src/lab/model.ts';
import {makeServer} from '../server/server.mjs';

const entry={id:'f'.repeat(36),name:'Trial 1',created:100,setup:initial('projectile')};
const empty={put:[],remove:[]};
async function api(t){
  const server=makeServer(':memory:');
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  return (body=empty,who='c')=>fetch('http://127.0.0.1:'+server.address().port+'/api/sync',{
    method:'POST',headers:{Authorization:'Bearer '+who.repeat(64),'Content-Type':'application/json'},
    body:typeof body==='string'?body:JSON.stringify(body)
  });
}
test('SQLite sync is isolated by device, repeatable and supports delete',async t=>{
  const post=await api(t);
  const put={put:[entry],remove:[]};
  assert.equal((await post(empty,'')).status,401);
  assert.deepEqual(await (await post(put)).json(),{entries:[entry]});
  assert.deepEqual(await (await post(put)).json(),{entries:[entry]});
  assert.deepEqual(await (await post(empty,'a')).json(),{entries:[]});
  assert.deepEqual(await (await post()).json(),{entries:[entry]});
  for(let i=0;i<2;i++)
    assert.deepEqual(await (await post({put:[],remove:[entry.id]})).json(),{entries:[]});
});
test('No partial writes on malformed batches or capacity overflow',async t=>{
  const post=await api(t);
  assert.equal((await post('{')).status,400);
  assert.equal((await post({put:[entry,{...entry,setup:null}],remove:[]})).status,422);
  const tooMany=Array.from({length:201},(_,i)=>({...entry,id:String(i).padStart(36,'0')}));
  assert.equal((await post({put:tooMany,remove:[]})).status,409);
  assert.equal((await post('x'.repeat(280000))).status,413);
  assert.deepEqual(await (await post()).json(),{entries:[]});
});
