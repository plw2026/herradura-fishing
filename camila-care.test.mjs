// Run with node --test camila-care.test.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {LEGACY_KEY, KEY, STAGES, PLACES, loadGame, requestFor, commitStep, saveView, stepsOf, finishPlay, houseMemory} from './camila-care.mjs'

function memory(old) {
  const m = new Map()
  if (old) m.set(LEGACY_KEY, JSON.stringify(old))
  return {
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v)
  }
}
const current = s => requestFor(loadGame(s))
function step(s, result = {finished: true, score: 8}) {
  const r = current(s)
  return commitStep(s, r.token, r.action, result)
}
function until(s, id) {
  for(let n = 0; n < 900 && !(current(s).id === id && current(s).step === 0); n++) step(s)
  assert.equal(current(s).id, id)
}
function to(s, target) {
  for(let n = 0; n < 900 && current(s).hearts < target; n++) step(s)
  assert.equal(current(s).hearts, target)
}
test('starts as Camila with an immediately playable first bottle', () => {
  const s = memory()
  assert.equal(loadGame(s).character,'Camila')
  assert.equal(current(s).action,'bottle')
  assert.equal(current(s).stage,'infant')
  assert.equal(current(s).remaining,6)
  assert.deepEqual(step(s).clips,['first-milk'])
  assert.equal(current(s).hearts,1)
  assert.equal(loadGame(s).totals.milk,1)
})
test('imports existing awards, high score, sound and totals exactly once, leaves original intact', () => {
  const old = {version:1, doll:'Luna', player:'Camila', sound:false, achievements:{firstMeal:1}, bestStars:11, totals:{milk:4}, needs:{poop:{due:true}}}
  const s=memory(old)
  const a=loadGame(s)
  assert.deepEqual(a.achievements,old.achievements)
  assert.equal(a.sound,false)
  assert.equal(a.bestStars,11)
  assert.equal(a.growth.hearts,0)
  assert.equal(a.needs,undefined)
  step(s)
  assert.equal(loadGame(s).totals.milk,5)
  assert.equal(s.getItem(LEGACY_KEY),JSON.stringify(old))
})
test('double taps, stale controls and incorrect actions never duplicate care', () => {
  const s=memory(), a=current(s)
  assert.equal(commitStep(s,a.token,'hug').changed,false)
  step(s)
  const after=s.getItem(KEY)
  assert.equal(commitStep(s,a.token,a.action).completed,false)
  saveView(s,a.token,{scene:'kitchen'})
  assert.equal(s.getItem(KEY),after)
})
test('wet and messy changes have separate counters and persist partial steps through room changes', () => {
  const s=memory()
  for (const id of ['pee','poop']) {
    until(s,id)
    assert.equal(current(s).id,id)
    const r=current(s)
    assert.equal(step(s).completed,false)
    assert.equal(commitStep(s,r.token,r.action).changed,false)
    saveView(s,current(s).token,{scene:'kitchen',sound:false})
    saveView(s,current(s).token,{scene:'nursery'})
    assert.equal(current(s).action,'clean')
    assert.equal(step(s).completed,false)
    assert.equal(step(s).completed,true)
    assert.equal(loadGame(s).totals[id],1)
  }
})
test('all stages unlock exactly once and play continues after the final chapter', () => {
  const s=memory(), events=[]
  for(let n=0; n<900 && current(s).hearts<150;n++){
    const before=current(s), a=step(s)
    if(a.unlocked) events.push([a.state.growth.hearts,a.unlocked])
    assert.ok(before.es && before.en && before.action)
    assert.equal(current(s).hearts,before.hearts+Number(a.completed))
    assert.equal(commitStep(s,before.token,before.action).changed,false)
    if(before.stage==='child')assert.ok(!['poop','pee','milk'].includes(before.id))
  }
  assert.equal(current(s).hearts,150)
  assert.deepEqual(events,[[6,'sitting'],[18,'steps'],[36,'child'],[60,'explorer'],[100,'star']])
  assert.equal(current(s).remaining,null)
  const album=loadGame(s).growth.album
  assert.equal(new Set(album).size,album.length)
  assert.ok(album.includes('star-crown'))
})
test('a star round resumes without an accidental restart and awards the crown once', () => {
  const s=memory()
  until(s,'stars')
  saveView(s,current(s).token,{view:{activity:{score:5,msLeft:4000}}})
  assert.equal(step(s,{finished:false,score:5}).changed,false)
  assert.equal(loadGame(s).view.activity.score,5)
  assert.equal(step(s,{finished:true,score:6}).clips.includes('star-crown'),false)
  assert.equal(loadGame(s).bestStars,6)
  until(s,'stars')
  assert.ok(step(s).clips.includes('star-crown'))
  assert.equal(loadGame(s).bestStars,8)
  until(s,'stars')
  assert.ok(!step(s).clips.includes('star-crown'))
})
test('album replays can read the saved award without advancing the story', () => {
  const s=memory()
  to(s,36)
  const snapshot=s.getItem(KEY)
  const a=loadGame(s)
  assert.ok(a.growth.album.includes('stage-child'))
  a.growth.album.slice().reverse()
  assert.equal(s.getItem(KEY),snapshot)
})
test('corrupt and newer saves are never silently overwritten', () => {
  const s=memory()
  for(const x of ['{','{"version":19}','{"version":2,"growth":{"step":20,"hearts":0,"album":[]}}']) {
    s.setItem(KEY,x)
    assert.throws(()=>loadGame(s))
    assert.equal(s.getItem(KEY),x)
  }
})
test('a failed write never produces a reward or a half-written step', () => {
  const s=memory()
  const r=current(s)
  const blocked={...s,setItem:()=>{throw Error('full')}}
  assert.throws(()=>commitStep(blocked,r.token,r.action),/full/)
  assert.equal(current(s).hearts,0)
})
test('every story and every place is playable, and every action belongs to one story step', () => {
  for (const [place, ids] of Object.entries(PLACES)) for (const id of ids) {
    const p = stepsOf(id)
    assert.ok(p && p.es && p.en && p.steps.length, place + ' ' + id)
  }
  assert.equal(stepsOf('nothing'), null)
})
test('a save in the middle of a story that changed continues instead of asking for recovery', () => {
  for (let hearts = 0; hearts < 140; hearts++) for (const step of [0, 1, 2, 3, 4]) {
    const s = memory()
    s.setItem(KEY, JSON.stringify({version:2, scene:'bedroom', sound:true, stats:{}, totals:{}, view:{outfit:'coral'}, bestStars:0, growth:{hearts, step, album:['first-milk']}}))
    const a = loadGame(s)
    assert.ok(requestFor(a).action)
    assert.equal(a.growth.hearts, hearts)
    assert.deepEqual(a.growth.album, ['first-milk'])
  }
})
test('new places are remembered and unknown ones are ignored', () => {
  const s=memory()
  saveView(s,current(s).token,{scene:'park'})
  assert.equal(loadGame(s).scene,'park')
  saveView(s,current(s).token,{scene:'moon'})
  assert.equal(loadGame(s).scene,'park')
})
test('free play fills the album and the star jar without moving the story', () => {
  const s=memory(), before=current(s)
  assert.deepEqual(finishPlay(s,'swing').clips,['first-swing'])
  assert.deepEqual(finishPlay(s,'swing').clips,[])
  assert.equal(loadGame(s).stars,2)
  assert.deepEqual(current(s),before)
  assert.deepEqual(finishPlay(s,'nothing').clips,[])
  assert.equal(STAGES.length,6)
})

test('playing in the house keeps memories once, and a wish gives one heart', () => {
  const s=memory(), h=current(s).hearts
  assert.deepEqual(houseMemory(s,'bath').clips,['house-bath'])
  assert.deepEqual(houseMemory(s,'bath').clips,[])
  assert.equal(current(s).hearts,h)
  let up=null
  for(let i=0;i<6;i++) up=houseMemory(s,'wish',true).unlocked||up
  assert.equal(current(s).hearts,h+6)
  assert.equal(up,'sitting')
  assert.ok(current(s).action)
  saveView(s,current(s).token,{scene:'house'})
  assert.equal(loadGame(s).scene,'house')
})
