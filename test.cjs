const test = require('node:test');
const assert = require('node:assert/strict');
const {train,decode}=require('./engine.js');
const m=train('I/P book/V seats/N\na/D book/N fell/V\nwe/P book/V flights/N');
test('verb from context',()=>assert.deepEqual(decode(m,'we book seats').path,['P','V','N']));
test('noun from context',()=>assert.deepEqual(decode(m,'a book fell').path,['D','N','V']));
test('unseen words retain finite scores',()=>{
  const r=decode(m,'ایک کتاب');
  assert.ok(Number.isFinite(r.score)&&r.steps.every(s=>!s.known));
});
test('case folding',()=>assert.equal(decode(m,'BOOK').score,decode(m,'book').score));
test('transition mass sums to one',()=>{
  for(const tag of m.tags) assert.ok(Math.abs([...m.tags,'$'].reduce((sum,b)=>sum+m.transition(tag,b),0)-1)<1e-12);
});
test('emission mass includes one unknown bucket',()=>{
  for(const t of m.tags) assert.ok(Math.abs([...m.vocab,'?'].reduce((s,w)=>s+m.emission(t,w),0)-1)<1e-12);
});
test('invalid corpus and query',()=>{
  assert.throws(()=>train('word'));
  assert.throws(()=>train('one/N',0));
  assert.throws(()=>decode(m,' '));
});
test('dynamic programming matches exhaustive search including termination',()=>{
  let best=-Infinity;
  for(const a of m.tags) for(const b of m.tags) for(const c of m.tags) {
    const probs=[m.transition('^',a),m.emission(a,'i'),m.transition(a,b),m.emission(b,'book'),
      m.transition(b,c),m.emission(c,'flights'),m.transition(c,'$')];
    best=Math.max(best,probs.map(Math.log).reduce((x,y)=>x+y));
  }
  assert.ok(Math.abs(best-decode(m,'i book flights').score)<1e-10);
});
