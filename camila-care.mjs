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
  tidy: ['play', '¡A guardar juguetes!', 'Let’s tidy up!', 'toyToBasket'],
  // Outings
  bubbles: ['play', '¡Más burbujas!', 'More bubbles!', 'popBubbles'],
  swing: ['play', '¡Al columpio!', 'To the swings!', 'swing'],
  slide: ['play', '¡Al tobogán!', 'To the slide!', 'climb', 'slide'],
  seesaw: ['play', '¡Sube y baja!', 'Up and down!', 'seesaw'],
  ducks: ['play', '¡Los patitos!', 'The ducklings!', 'feedDucks'],
  hide: ['play', '¿Quién se escondió?', 'Who is hiding?', 'hideSeek'],
  show: ['dress', '¡A la pasarela!', 'Fashion show!', 'pickGown', 'pickHat', 'pickExtra', 'catwalk', 'photos'],
  disco: ['play', '¡Bailo en el escenario!', 'I dance on stage!', 'stageDance'],
  castle: ['play', '¡Un castillo de arena!', 'A sand castle!', 'sandCastle'],
  shells: ['play', '¡Conchitas!', 'Seashells!', 'findShells'],
  waves: ['play', '¡Las olas!', 'The waves!', 'jumpWaves'],
  cream: ['food', '¡Quiero un helado!', 'Ice cream, please!', 'pickCream', 'eatCream'],
  garden: ['play', '¡Sembremos una flor!', 'Let’s plant a flower!', 'plantSeed', 'waterPlant'],
  animals: ['play', '¿Quién hace así?', 'Who says that?', 'whoSays'],
  feed: ['play', '¡Los animalitos tienen hambre!', 'The animals are hungry!', 'feedAnimals'],
  egg: ['play', '¡Un huevito!', 'A little egg!', 'hatchEgg'],
  train: ['play', '¡Chu chu!', 'Choo choo!', 'trainHorn', 'trainStops'],
  cake: ['food', '¡Un pastel!', 'A cake!', 'mixCake', 'decorate', 'blowCandles'],
  pinata: ['play', '¡La piñata!', 'The piñata!', 'pinata'],
  gifts: ['play', '¡Quiero abrir regalos!', 'Let’s open presents!', 'openGifts'],
  band: ['play', '¡Quiero hacer música!', 'Let’s make music!', 'playSong'],
  // Big adventures
  fishing: ['play', '¡Vamos a pescar!', 'Let’s go fishing!', 'catchFish'],
  dolphins: ['play', '¡Mira, delfines!', 'Look, dolphins!', 'dolphinJump'],
  treasure: ['play', '¡Hay un tesoro en el mar!', 'There is a treasure in the sea!', 'pullChest', 'openChest'],
  wild: ['play', '¿Quién vive en la selva?', 'Who lives in the jungle?', 'findWild'],
  sloth: ['play', '¡El perezoso tiene hambre!', 'The sloth is hungry!', 'feedSloth'],
  morpho: ['play', '¡Mariposas azules!', 'Blue butterflies!', 'butterflies'],
  rocket: ['play', '¡Vamos al espacio!', 'Let’s go to space!', 'rocketGo'],
  sky: ['play', '¡Dibujemos con estrellas!', 'Let’s draw with stars!', 'spaceStars'],
  moon: ['play', '¡Quiero saltar en la luna!', 'I want to jump on the moon!', 'moonJump'],
  paint: ['play', '¡Quiero pintar un cuadro!', 'I want to paint a picture!', 'paintEasel'],
  mix: ['play', '¡Colores mágicos!', 'Magic colors!', 'mixColors'],
  pizza: ['food', '¡Hagamos una pizza!', 'Let’s make a pizza!', 'topPizza', 'bakePizza', 'eatPizza']
}
// What can be played freely in each place, outside the story.
export const PLACES = Object.freeze({
  house: [],
  nursery: ['milk', 'cuddle', 'pee', 'dance'], park: ['swing', 'slide', 'seesaw', 'bubbles', 'ducks', 'hide'],
  runway: ['show', 'disco'], beach: ['castle', 'waves', 'shells', 'cream'], farm: ['garden', 'animals', 'feed', 'egg'],
  train: ['train'], party: ['cake', 'pinata', 'gifts', 'band'], kitchen: ['meal', 'puree', 'cup'],
  bathroom: ['bath', 'brush', 'potty'], playroom: ['ball', 'blocks', 'bunny', 'draw', 'claps', 'peek', 'stars', 'tidy'],
  bedroom: ['clothes', 'story', 'nap'],
  boat: ['fishing', 'dolphins', 'treasure'], jungle: ['wild', 'sloth', 'morpho'], space: ['rocket', 'sky', 'moon'], workshop: ['paint', 'mix', 'pizza']
})
export function stepsOf(id) { return scripts[id] ? {id, es: scripts[id][1], en: scripts[id][2], steps: scripts[id].slice(3)} : null }
// Predictable short story beats make every stage reachable without real-time waits.
// Keep the rest of the home interactive for free play between these requests.
const chapters = [
  ['infant', 0, 'milk swing cuddle bubbles pee nap'],
  ['sitting', 6, 'puree slide animals claps ducks show bath shells peek train poop nap'],
  ['steps', 18, 'cup fishing blocks castle morpho seesaw meal brush pinata hide show garden ball cream gifts bath egg waves potty nap'],
  ['child', 36, 'show wild cake paint dolphins feed pizza draw rocket slide meal waves train brush swing band clothes castle story hide pinata animals cream disco stars tidy bath gifts nap'],
  ['explorer', 60, 'fishing rocket paint wild treasure pizza sky sloth moon mix dolphins morpho train garden show seesaw shells meal egg band ducks cake potty waves clothes slide story pinata feed bubbles draw cream swing brush disco animals castle ball hide gifts blocks stars bath cuddle show bunny train dance seesaw tidy cup nap'],
  ['star', 100, 'treasure pizza moon paint wild sky show cake dolphins mix swing rocket fishing sloth waves morpho train band egg meal slide castle pinata garden brush disco animals ducks cream story hide gifts shells clothes seesaw feed draw stars bath bubbles dance nap']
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
    // The story list grew: when a saved step no longer exists, start that story from its first step.
    if (saved.version === 2 && g && integer(g.hearts) === g.hearts && integer(g.step) === g.step && g.step < 6 && !requestFor(saved).action) g.step = 0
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
  if (Object.hasOwn(PLACES, patch.scene)) state.scene = patch.scene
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
// A game picked by hand in any place. It fills the album and the star jar, and never moves the story.
export function finishPlay(storage, id) {
  const state = loadGame(storage)
  if (!scripts[id]) return {state, clips: []}
  const g = state.growth, clips = [], clip = 'first-' + id
  state.stars = integer(state.stars) + 1
  if (!g.album.includes(clip)) { g.album.push(clip); clips.push(clip) }
  write(storage, state)
  return {state, clips}
}
// Playing in the open house. A wish that comes true gives a heart, so Luna also grows by playing at home.
export function houseMemory(storage, id, heart) {
  const state = loadGame(storage), g = state.growth, clips = [], before = chapter(g.hearts).id
  const add = c => { if (!g.album.includes(c)) { g.album.push(c); clips.push(c) } }
  if (id) add('house-' + id)
  if (heart) { g.hearts += 1; g.step = 0; state.stars = integer(state.stars) + 1 }
  const now = chapter(g.hearts).id, unlocked = now !== before ? now : null
  if (unlocked) add('stage-' + unlocked)
  if (clips.length || heart) write(storage, state)
  return {state, clips, unlocked}
}
