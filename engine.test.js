const test = require('node:test')
const assert = require('node:assert/strict')
const {simulate, score, capacity, nearest, rank} = require('./engine')

test('同种子复现全部快照、事件和河道，换种子改变地形和历史', () => {
  const a = simulate('春汛'), b = simulate('春汛'), c = simulate('秋水')
  for (const key of ['frames','events','paths']) {
    assert.deepEqual(a[key], b[key])
    assert.notDeepEqual(a[key], c[key])
  }
})

test('选址排除河床和无水腹地，同等水源下优先肥沃地区', () => {
  assert.equal(score(0,1,1),0)
  assert.equal(score(80,1,1),0)
  assert.ok(score(26,.9,.5)>score(26,.3,.5))
  const w = simulate('142857')
  for (const s of w.frames.at(-1).sites) {
    const f = w.frames[s.year/10]
    const d = nearest(w.paths[f.course],s.x,s.y).d
    assert.ok(d>=14 && d<=52)
    assert.equal(s.score,score(d,s.soil,s.trade))
  }
})

test('多种子逐年核对人口承载上限、废址、统计与事件边界', () => {
  for(const seed of ['142857','A','00000','黄河','289','river','🎲']) {
    const {frames,events}=simulate(seed)
    assert.equal(frames.length,301)
    for(const [i,f] of frames.entries()) {
      assert.equal(f.year,i*10)
      assert.equal(f.eventCount,events.filter(e=>e.year<=f.year).length)
      let pop=0, fields=0, cities=0, largest=0
      for(const s of f.sites) {
        assert.ok(Number.isInteger(s.pop)&&s.pop>=0&&s.pop<=s.cap)
        assert.ok(s.fields>=0 && s.fields<=s.land)
        if(s.pop===0) assert.equal(s.fields+s.cap,0)
        else assert.equal(s.cap,capacity(s,1+i*.0035))
        if(rank(s.pop)==='城市'){cities++;largest=Math.max(largest,s.pop)}
        pop+=s.pop
        fields+=s.fields
      }
      assert.deepEqual([pop,fields,cities,largest],[f.pop,f.fields,f.cities,f.largest])
    }
  }
})

test('自然事件在无干预历史中出现，改道次数与河床版本一致', () => {
  const w=simulate('142857')
  for(const k of ['birth','town','city','farm','dry','rain','flood','shift','ruin'])
    assert.ok(w.events.some(e=>e.kind===k), k)
  assert.equal(w.paths.length,1+w.events.filter(e=>e.kind==='shift').length)
  const before=w.frames[184], after=w.frames[185]
  assert.notDeepEqual(w.paths[before.course],w.paths[after.course])
  assert.ok(before.sites.some(s=>s.pop>0 && !after.sites[s.id].pop))
})

for(const kind of ['dry','flood','shift']) test('对照实验，单独触发 '+kind+' 会改变资源或人口', () => {
  const a=simulate('142857',{events:{}})
  const b=simulate('142857',{events:{1250:kind}})
  assert.deepEqual(a.frames.slice(0,125),b.frames.slice(0,125))
  const x=a.frames[125], y=b.frames[125]
  assert.ok(b.events.some(e=>e.kind===kind&&e.year===1250))
  if(kind==='shift'){
    assert.equal(y.course,1)
    assert.ok(y.sites.some(s=>s.d!==x.sites[s.id].d))
    assert.notEqual(a.frames[140].pop,b.frames[140].pop)
  }else{
    assert.equal(y[kind],true)
    assert.ok(y.pop<x.pop && y.fields<x.fields)
    assert.equal(b.frames[140][kind],false)
  }
})
