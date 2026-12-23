/*
 * Camila care and growth for Kike World. No dependencies, photos, network calls or timers.
 * At startup call loadGame(localStorage), then requestFor(state).
 * Bind a button to the token from the render that created it. Pass that captured
 * token and the matching step to commitStep. Disable input until the response
 * finishes. Replace your state with result.state even when a stale tap is ignored.
 * Render reactions after commitStep returns. Album playback must never call it.
 * Use a single writer for the v2 save and merge your room, sound and play state
 * into the same record with saveView. The original v1 save stays unchanged.
 */
export const LEGACY_KEY = 'kike.camilaDoll.v1'
export const KEY = 'kike.camila.v2'
const scripts = {
  milk: ['milk', '¡Lechita!', 'Milk, please!', 'bottle'],
  cuddle: ['cuddle', '¡Un abrazo!', 'A hug, please!', 'hug'],
  pee: ['pee', 'Pañal mojado', 'Wet diaper', 'takeWipe', 'clean', 'freshDiaper'],
  poop: ['poop', 'Hice popó', 'Messy diaper', 'takeWipe', 'clean', 'freshDiaper'],
  peek: ['play', '¿Dónde estás?', 'Where are you?', 'peekaboo'],
  nap: ['sleep', 'Tengo sueño', 'I’m sleepy', 'dimLights', 'lullaby'],
  puree: ['food', '¡Tengo hambre!', 'I’m hungry!', 'spoon', 'wipeFace'],
  claps: ['play', '¡Palmitas!', 'Clap with me!', 'clap'],
  ball: ['play', '¿Jugamos?', 'Let’s play!', 'rollBall'],
  bunny: ['play', '¿Y mi conejito?', 'Where’s my bunny?', 'findBunny', 'giveBunny'],
  bath: ['shower', '¡Burbujas!', 'Bubbles!', 'water', 'soap', 'rinse', 'towel'],
  cup: ['water', '¡Agüita!', 'Water, please!', 'giveCup'],
  blocks: ['play', '¡Una torre!', 'Build a tower!', 'block1', 'block2', 'block3'],
  brush: ['teeth', '¡A cepillar!', 'Let’s brush!', 'left', 'right', 'top', 'bottom'],
  meal: ['food', '¿Comemos?', 'Let’s eat!', 'chooseMeal', 'eat', 'wipeFace'],
  clothes: ['dress', '¡A vestirme!', 'Let’s get dressed!', 'chooseOutfit', 'getDressed'],
  potty: ['potty', '¡Al baño!', 'Potty time!', 'privacy', 'flush', 'washHands'],
  draw: ['play', '¿Pintamos?', 'Let’s draw!', 'chooseColor', 'draw'],
  story: ['play', '¡Un cuento!', 'A story, please!', 'chooseBook', 'read'],
  stars: ['play', '¡Estrellitas!', 'Catch the stars!', 'playStars'],
  dance: ['play', '¡A bailar!', 'Let’s dance!', 'dance'],
  tidy: ['play', '¡A guardar!', 'Let’s tidy up!', 'toyToBasket']
}
// Predictable short story beats make every stage reachable without real-time waits.
// Keep the rest of the home interactive for free play between these requests.
const chapters = [
  ['infant', 0, 'milk cuddle pee peek poop nap'],
  ['sitting', 6, 'puree claps pee ball milk bunny poop bath peek puree cuddle nap'],
  ['steps', 18, 'cup blocks clothes meal brush pee bath ball story nap cup bunny poop potty stars draw cuddle nap'],
  ['child', 36, 'cup meal brush potty clothes draw dance story ball stars tidy bunny bath cuddle nap']
].map(([id, start, list]) => ({id, start, list: list.split(' ')}))
export const STAGES = Object.freeze(chapters.map(({id, start}) => Object.freeze({id, start})))
function chapter(hearts) {
  return chapters.filter(c => hearts >= c.start).at(-1)
}
function integer(n) { return Number.isSafeInteger(n) && n >= 0 ? n : 0 }
function read(storage, key) {
  const raw = storage.getItem(key)
  if (raw === null) return null
  const value = JSON.parse(raw)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Unexpected save. Keep original data and offer recovery.')
  return value
}
function write(storage, state) {
  storage.setItem(KEY, JSON.stringify(state))
  return state
}
export function loadGame(storage) {
  const saved = read(storage, KEY)
  if (saved) {
    const g = saved.growth
    if (saved.version !== 2 || !g || integer(g.hearts) !== g.hearts ||
        integer(g.step) !== g.step || !Array.isArray(g.album) ||
        !requestFor(saved).action) throw Error('Incompatible Camila save. Keep data and offer recovery.')
    return saved
  }
  const old = read(storage, LEGACY_KEY) || {}
  if (old.version !== undefined && old.version !== 1) throw Error('Unexpected legacy save version.')
  // Preserve legacy awards and totals. Keep the old dated diary on the v1 key.
  // New story starts at the baby chapter. No stale real-time deadlines are imported.
  const state = {
    version: 2, character: 'Camila', scene: 'nursery', sound: old.sound !== false,
    stats: {...old.stats}, totals: {...old.totals}, achievements: {...old.achievements},
    bestStars: integer(old.bestStars), streak: {...old.streak}, daily: {...old.daily},
    growth: {hearts: 0, step: 0, album: []}, view: {}
  }
  return write(storage, state)
}
export function requestFor(state) {
  const {hearts, step} = state.growth
  const c = chapter(hearts)
  const id = c.list[(hearts - c.start) % c.list.length]
  const [counter, es, en, ...steps] = scripts[id]
  const next = chapters[chapters.indexOf(c) + 1]
  return {
    stage: c.id, hearts, remaining: next ? next.start - hearts : null,
    id, counter, es, en, action: steps[step], step, steps: steps.length,
    token: [hearts, id, step].join('/')
  }
}
export function saveView(storage, token, patch) {
  const state = loadGame(storage)
  if (requestFor(state).token !== token) return state
  if (typeof patch.sound === 'boolean') state.sound = patch.sound
  if (['nursery','kitchen','bathroom','playroom','bedroom'].includes(patch.scene)) state.scene = patch.scene
  // Pass non-sensitive, JSON-safe UI values only. Never include media or microphone data.
  state.view = {...state.view, ...patch.view}
  return write(storage, state)
}
// For the star round pass {finished:true, score} only at round end.
// No minimum score is required to continue the story.
export function commitStep(storage, token, action, result = {}) {
  const state = loadGame(storage)
  const req = requestFor(state)
  if (req.token !== token || req.action !== action ||
      (req.id === 'stars' && (result.finished !== true || integer(result.score) !== result.score)))
    return {state, changed: false, completed: false, unlocked: null, clips: []}
  const g = state.growth
  g.step += 1
  const completed = g.step === req.steps
  const clips = []
  let unlocked = null
  if (completed) {
    g.step = 0
    g.hearts += 1
    state.totals[req.counter] = integer(state.totals[req.counter]) + 1
    state.view.activity = null
    if (req.id === 'stars') state.bestStars = Math.max(state.bestStars, result.score)
    const stat = {water:'milk', pee:'diaper', poop:'diaper', potty:'diaper', play:'fun',
      cuddle:'fun', dress:'fun', sleep:'energy', shower:'hygiene'}[req.counter] || req.counter
    state.stats[stat] = 100
    const next = chapter(g.hearts)
    if (next.id !== req.stage) unlocked = next.id
    const crown = req.id === 'stars' && result.score >= 8 && 'star-crown'
    for (const id of ['first-' + req.id, crown, unlocked && 'stage-' + unlocked]) {
      if (id && !g.album.includes(id)) {
        g.album.push(id)
        clips.push(id)
      }
    }
  }
  write(storage, state)
  return {state, changed: true, completed, unlocked, clips}
}
