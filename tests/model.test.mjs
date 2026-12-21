import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,calculate,isSetup,labs} from '../src/lab/model.ts';
import {parseNotice} from '../src/lab/protocol.ts';
import {acknowledge,add,batchFor,discard} from '../src/notebook/store.ts';

test('Complementary angles give the same range, but different flight times',()=>{
  const a=calculate({...initial('projectile'),values:[30,25,9.81]});
  const b=calculate({...initial('projectile'),values:[60,25,9.81]});
  const c=calculate(initial('projectile'));
  assert.ok(Math.abs(a.results[0]-b.results[0])<1e-10);
  assert.ok(a.period<b.period);
  assert.ok(c.results[0]>a.results[0]);
  assert.equal(c.results[0].toFixed(2),'63.71');
  assert.equal(c.results[1].toFixed(2),'15.93');
  assert.equal(c.period.toFixed(2),'3.60');
});
test('Pendulum uses the finite angle period and square-root scaling',()=>{
  const small=calculate({...initial('pendulum'),values:[5,1,9.81]});
  const large=calculate({...initial('pendulum'),values:[75,1,9.81]});
  const four=calculate({...initial('pendulum'),values:[5,4,9.81]});
  assert.equal(small.period.toFixed(3),'2.007');
  assert.ok(large.period>small.period);
  assert.equal(four.period,2*small.period);
});
test('Doubling spring amplitude quadruples energy without changing period',()=>{
  const a=calculate(initial('spring'));
  const b=calculate({...initial('spring'),values:[3,20,2]});
  assert.equal(b.period,a.period);
  assert.equal(b.results[2],4*a.results[2]);
});
test('Limits are finite and malformed controls are rejected',()=>{
  for(const mode of Object.keys(labs)){
    for(const key of ['min','max']){
      const setup={...initial(mode),values:labs[mode].fields.map(f=>f[key])};
      assert.ok(isSetup(setup));
      assert.ok(calculate(setup).results.every(n=>Number.isFinite(n)&&n>0));
    }
  }
  for(const values of [[0,5,0],[50,2,20],[20,30,NaN],[30.2,20,9.8],null])
    assert.equal(isSetup({...initial('projectile'),values}),false);
  assert.equal(isSetup({...initial('spring'),mode:'toString'}),false);
});
test('Progress messages are small and restricted to valid fractions',()=>{
  for(const input of ['x','{}','null','{"type":"progress","fraction":2}',{type:'ready'},'x'.repeat(181)])
    assert.equal(parseNotice(input),null);
  assert.deepEqual(parseNotice('{"type":"progress","fraction":0.4}'),{type:'progress',fraction:.4});
});
test('Offline saves and deletes during a sync survive a stale acknowledgement',()=>{
  const first={id:'a'},second={id:'b'};
  const store=add({entries:[],pending:[],removed:[]},first);
  const sent=batchFor(store);
  const current=discard(add(store,second),'a');
  const ack=acknowledge(current,sent,[first]);
  assert.deepEqual(ack.entries,[second]);
  assert.deepEqual(batchFor(ack),{remove:['a'],put:[second]});
  const synced=acknowledge(ack,batchFor(ack),[second]);
  assert.deepEqual(batchFor(synced),{remove:[],put:[]});
});
