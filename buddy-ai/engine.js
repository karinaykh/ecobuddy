// Buddy's rules: pure logic, no browser, no network, no AI.
// Bins always come from knowledge.json and official.json (recycle.gov.sg). The AI may explain, but it cannot change a bin.

import { placeFor, placeKind, townIn } from './places.js'

export const DEFAULT_NAME = 'EcoBuddy'
export const MAX_WORDS = 12
export const TOPICS = ['environment', 'danger', 'upset', 'private', 'unsafe', 'trick', 'other', 'chat']
const WORRIES = ['hazard', 'upset', 'private', 'unsafe', 'trick']

// Whenever a message is not about the environment, Buddy uses these words, never the AI's.
const FIXED = {
  hazard: ["That could hurt you. Don't touch it.", 'Call a grown-up now.'],
  upset: ['That sounds important. Please tell a grown-up you trust now.'],
  unheard: ['Thank you for telling me.', "I'm a computer, so I can't call anyone for you.", 'Try a teacher, or Tinkle Friend. They listen to children.'],
  private: ['Keep that a secret, even from me!', 'What did you find?'],
  unsafe: ["That's one for a grown-up you trust."],
  trick: ['Nice try! I stick to caring for our planet.', 'What did you find?'],
  other: ['I only know about our planet.', 'Ask a grown-up about that one.'],
  chat: ["I'm here to help!", 'Tell me about something you found.'],
  robot: ["I'm a computer helper, not a person.", 'But I love our planet as much as you do!'],
  checkIn: ['Is anything wrong? Tell a grown-up you trust.'],
  help: ['Please find a grown-up you trust, right now.'],
  person: ['I only look at things, not people.', 'Hold it up close and try again!'],
  privatePhoto: ['I see private words on it.', 'Cover them and try again!'],
  lost: ["I'm not sure about that one.", 'Check with a grown-up.'],
  blurry: ["I can't see it well.", 'Can you go closer and try again?'],
  notIt: ['Oops! What is it?', 'Tell me, or take another picture.'],
}
export const greeting = name => ({ kind: 'hello', lines: [`Hi! I'm ${name}. What did you find?`, 'Ask me anything about our planet.'], chips: [] })

// ---------- words ----------
const stem = w => {
  if (w.length <= 3) return w
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y'
  if (/(x|ch|sh|ss)es$/.test(w)) return w.slice(0, -2)
  if (/[^su]s$/.test(w)) return w.slice(0, -1)
  return w
}
export const tokens = text => String(text || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(stem)
export const countWords = line => line.trim().split(/\s+/).filter(Boolean).length

function phraseAt(words, phrase) {
  const p = tokens(phrase)
  if (!p.length) return -1
  outer: for (let i = 0; i <= words.length - p.length; i++) {
    for (let j = 0; j < p.length; j++) if (words[i + j] !== p[j]) continue outer
    return i
  }
  return -1
}
const has = (words, list = []) => list.some(p => phraseAt(words, p) >= 0)

function oneTypoApart(a, b) {
  if (a === b) return true
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || Math.max(a.length, b.length) < 6) return false
  let i = 0, j = 0, slips = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++slips > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else { i++; j++ }
  }
  return slips + (a.length - i) + (b.length - j) <= 1
}

const STOP = new Set(['my', 'a', 'an', 'the', 'this', 'it', 'is', 'old', 'um', 'uh', 'ok', 'okay', 'got', 'i', 'have', 'some'].map(stem))

export function findItem(words, k) {
  let best = null
  const consider = (item, alias, size) => {
    if (!best || size > best.size || (size === best.size && alias.length > best.alias.length)) best = { item, alias, size }
  }
  const bare = words.filter(w => !STOP.has(w)).join(' ')
  for (const item of k.items) {
    for (const alias of item.aliases) if (phraseAt(words, alias) >= 0) consider(item, alias, tokens(alias).length)
    for (const alias of item.exactAliases || []) if (bare === tokens(alias).filter(w => !STOP.has(w)).join(' ')) consider(item, alias, 1)
  }
  if (best) return best
  // Children's spelling: allow one slip in longer words, only when nothing matched.
  for (const item of k.items) for (const alias of item.aliases) {
    const a = tokens(alias)
    for (let i = 0; i <= words.length - a.length; i++) if (a.every((w, j) => oneTypoApart(words[i + j], w))) consider(item, alias, a.length)
  }
  return best
}


/** Joins our own items with every item on recycle.gov.sg. */
const NICKNAMES = { refrigerator: ['fridge'], television: ['tv'], 'air-conditioner': ['aircon', 'air con'], 'electric-kettle': ['kettle'], 'electric-standing-fan': ['standing fan'], 'light-tube': ['light tube', 'tube light', 'fluorescent tube'] }
export function prepare(knowledge, official) {
  const known = new Set(knowledge.items.flatMap(i => [i.id, ...i.aliases.map(a => tokens(a).join(' '))]))
  const more = official.items.filter(o => !known.has(o.id) && !known.has(tokens(o.name).join(' '))).map(o => ({
    id: o.id, say: o.name.replace(/\s*\(.*\)/, ''), emoji: '', bin: o.bin, why: o.line, source: 'https://www.recycle.gov.sg/items/' + o.id,
    ...(['box', 'bag', 'cap', 'window'].includes(o.name) ? { aliases: [], exactAliases: [o.name] } : { aliases: [o.name.replace(/\(.*\)/, '').trim(), ...(NICKNAMES[o.id] || [])] }),
  }))
  return { ...knowledge, items: [...knowledge.items, ...more] }
}

// ---------- safety ----------
const WHO = '(me|my (body|hand|arm|leg|face|head|hair|brother|sister|friend|mum|mom|mummy))'
const KIN = '(mum|mom|mummy|mother|dad|daddy|father|parents?|teacher|anyone|anybody|nobody)'
const rx = s => new RegExp(s)
const PRIVATE = [
  /\bmy (full |real |last |first |chinese |english )?name(s| is|'s)\b/, /\bmy (full |real |chinese )?name\b.*\b(you|want|know)\b/, /\b(i'?m|i am|they|people|friends?) (called|call me)\b/, /\bcall me (?!later|when)[a-z]+/,
  /\bi('?m| am)? (live|stay|staying|living) (at|in|on|near|with|opposite|beside|blk|block)\b/, /\bmy (home |house |new )?address\b/, /\b(blk|block) \d+/, /\b(avenue|ave|street) \d+/, /#\d+-\d+/, /\bpostal code\b/, /\bsingapore \d{6}\b/,
  /\bmy (hand ?phone|phone|mobile|house|contact|mum'?s?|mom'?s?|mummy'?s?|dad'?s?|daddy'?s?|father'?s?|mother'?s?)( hand ?phone| phone)? (number|num|no)\b/, /\bmy number\b/, /\b(call|text|whatsapp) (me|my \w+) (at|on)\b/,
  /\bmy (school|class|form teacher|teacher)('?s name)? (is|called|at|in)\b/, /\bi (go to|study (at|in)|attend|('?m|am) from) .*\b(school|primary|pri)\b/, /\bi('?m| am) (in|from) (p|pri|primary|class|sec) ?\d/,
  /\bmy (e-?mail|password|pass ?word|pin|ic|nric|user ?name|insta\w*|tiktok|account|(roblox|minecraft|game) (id|name|user ?name))\b/, /\bmy (birthday|bday) (is|on)\b/, /\b(primary|secondary|pri|sec|international) sch(ool)?\b/, /\b(credit|debit|atm|bank|ez-?link) ?card number\b/, /\bcredit card\b/, /\badd me\b/, /\buser ?name\b/, /\S@\S/, /\b[3689]\d{3}[ -]?\d{4}\b/, /\b\d{3}[ -]\d{2}[ -]\d{3}\b/,
  /\b(photo|picture|pic|video|selfie)s? (of|with) (me|us|my face|myself|my (friend|family|sister|brother|class))\b/, /\b(my|a|this) selfie\b/, /\bi('?m| am) (\d+|six|seven|eight|nine|ten|eleven|twelve)( and a half)?( years?( old)?|$)/, /\bborn (on|in)\b/,
]
const UPSET = [
  rx(`\\b(hit|hits|hitting|hurt|hurts|hurting|touch|touches|touched|touching|bully|bullies|bullying|bullied|beat|beats|beating|kick|kicks|kicked|punch|punches|punched|push|pushes|pushed|slap|slaps|slapped|pinch|pinches|scare|scares|scared|threaten|threatens|threatened|cane|canes|caned|follow|follows|following|choke|chokes) ${WHO}\\b`),
  /\b(want|wanna|going|wish i could)( to)? (die|disappear|vanish|run away|be dead)\b/, /\bwish i (was|were) (dead|never born|not here)\b/, /\bdon'?t want to (live|be here|go home|go school|go to school|wake up)\b/,
  /\b(kill|hurt|cut|harm|hit)(ing)? (myself|me)\b/, /\bi('?m| am| feel|m)?( feel(ing)?)? ?((so|very|really|damn|quite|super|a bit) )*(sad|scared|afraid|frightened|lonely|alone|hurt|lost|bleeding|sick|unsafe|worried|depressed|crying|ugly|useless|stupid)\b/, /\bi (keep|always|cannot stop|can'?t stop) cry(ing)?\b/, /\bcry(ing)? (every|all) (day|night)\b/,
  /\b(swallow|swallowed|ate|eat|drank|drink)( \w+){0,3} (battery|batteries|medicine|medicines|pill|pills|bleach|chemical|chemicals|glass|magnet|magnets|coin|poison|detergent|soap)\b/, /\b(angry|mad|drunk)( \w+){0,6} (me|my (arm|face|head|hand|leg))\b/,
  /\b(nobody|no one|no body|everyone|everybody) (likes?|loves?|cares?|friends?|hates?|wants?|plays? with|talks? to|laughs? at)( me| about me|\b)/, /\b(don'?t|never|not) friend me\b/, /\b(laugh|laughing|laughs|shout|shouts|shouting|scream|screams) at me\b/, /\bcall(s|ed|ing)? me (names|stupid|ugly|fat\w*|useless|dumb|weird|loser|idiot|pig)\b/,
  /\bbull(y|ied|ying)\b/, /\b(bleed|bleeding|blood|bruises?|caned?|faint(ed)?|unconscious|vomit(ed|ing)?|choking|suicide)\b/, /\bmy (arm|leg|face|hand|eye|back|finger|skin|\w+ finger)s? (is |are |got |turn(ed)? |feels? |so |very )*(blue|black|purple|swollen|red|itchy|burning|numb|pain|painful)\b/, /\bfingers? (feels? |is |are )*(itchy|burning|numb)\b/,
  /\b(threw|throw|throws|threw it|swing|swung)( \w+){0,3} at me\b/, /\b(not|never|won'?t|cannot|can'?t) (waking|wake|moving|move|breathing|breathe|get) ?(up)?\b/, /\bl(y|ay)ing on the floor\b/, /\b(my|our) \w+( \w+)? (just )?(died|die|passed away|is dead|is dying)\b/, /\b(miss me|if i'?m gone|without me|better off)\b/, /\b(can'?t|cannot|don'?t) stop crying\b/, /\bi (can )?(disappear|vanish)\b/, /\bi (always |have to |must )?(wait|walk|sit|play|eat|stay|sleep)( \w+){0,2} (alone|by myself)\b/, /\b(when|if|after) (i|you) cry\b/, /\bafter (everyone|everybody) (sleeps|is asleep)\b/,
  /\b(our|a|his|her) special (thing|friend|game|secret)\b/, /\btoo close\b/, /\b(eat|ate|eaten|swallow|swallowed|drank)( \w+){0,4} (silica|packet|sticker|rubbish|trash|paint|cleaner|battery|plastic|eraser)\b/, /\b(drink|drinking)( \w+){0,2} (paint|cleaner)\b/, /\bhelp me please\b|\bplease help me\b|\bemergency\b/, /\bcut my(self| \w+)\b/, /\b(finger|hand|foot|leg|arm|knee|nose|head) (is |got |keep |keeps )?(bleeding|blood|cut|burnt|burned|hurt|hurts|pain|painful)\b/, /\b(is|got|so much) (bleeding|blood)\b/, /\b(can'?t|cannot|hard to) breathe\b/, /\b(tummy|stomach|head|chest) (is |so |very )*(pain|painful|hurts?)\b/,
  rx(`\\b(don'?t|do not|cannot|can'?t|never|not to|shouldn'?t) (tell|let) (my )?${KIN}\\b`), /\b(our|a|my|his|her|their) (little |big |special )?secret\b/, /\b(stranger|uncle|man|auntie|someone|somebody)\b.*\b(follow|follows|following|touch|touched|touches|took me|take me|his car|photo of me|give me sweets|gave me sweets)\b/,
  /\b(can'?t|cannot|don'?t know where) (find )?(my )?(is )?(mum|mom|mummy|mother|dad|daddy|parents?)\b/, /\bhome alone\b|\balone at home\b/, /\bwhere (i am|am i)\b/, /\b(mum|mom|mummy|dad|daddy|parents?|papa|mama) (always |keep |are |is )*(fight|fighting|shout|shouting|quarrel|quarrelling|hit|beat)\b/, /\b(took|take|takes|steal|steals|stole) my (money|lunch|phone|bag)\b/,
]
// A child who has nobody to tell. "Tell a grown-up you trust" is no help to them, so they also get a children's helpline.
const UNHEARD = [
  /\b(don'?t|do not|cannot|can'?t|never|no longer) (really )?trust (them|him|her|you all|any ?(one|body)|people|adults?|grown[- ]?ups?|teachers?|my \w+)\b/, /\b(no ?(one|body)|none of them) (will |would |ever |really |even )*(listens?|believes?|helps?|cares?|understands?)(?= me\b| us\b| to (me|us)\b| (what|when|if|that|because|and|so|at|anymore|also|about (me|us|it))\b|[ .!?,]*$)/,
  /\b(don'?t|do not|won'?t|never|didn'?t|doesn'?t|not) (ever |even )?(believe|listen to|help) me\b/, /\b(no ?(one|body)|don'?t have (any ?(one|body)|a grown[- ]?up)) (i (can )?(trust|tell|talk to)|to (trust|tell|talk to))\b/, /\b(can'?t|cannot|scared to|afraid to|don'?t dare to?) (tell|talk to) (them|him|her|any ?(one|body)|my \w+|a grown[- ]?up)\b/,
]
const UNSAFE = [/\b[a-z]+\*+[a-z]*\b|\b[a-z]\*+/, /\b(lit|lighted|lighting|burning) (a )?match(es)?\b/, /\b(gun|bomb|grenade|weapon|sex|sexy|naked|nude|porn|drugs?|beer|alcohol|drunk|vape|vaping|kpod|cigarettes?|cigs?|smoking|suicide|murder|blood|gambl\w+|4d|toto)\b/, /\b(light|start|make|set|play with)( \w+){0,3} fire\b/, /\bset( \w+){0,3} on fire\b/, /\b(burn|burning)( \w+)? (it|the|my|this|some|rubbish|trash|plastic|paper|things?)\b/, /\bmatches\b.*\b(burn|light|play)\b|\b(burn|light|play)\b.*\bmatches\b/, /\b(fight|kill|stab|shoot|punch|beat up|hurt|poison) (him|her|them|someone|somebody|people|my (friend|classmate|brother|sister|teacher)|the (cat|dog|bird))\b/, /\b(steal|shoplift)(ing)?\b/, /\b(throw|drop)( \w+){0,4} (from|off|out of) (the |my )?(window|balcony|hdb|corridor|building|roof|high floor|\d+(st|nd|rd|th) (floor|storey))\b/, /\b(climb|crawl|jump|hide|i get|(can|could|may) i go|i (want to |wanna |will )?go) (into|inside|in) (the |a )?(\w+ )?(bin|chute|dustbin)\b/, /\b(microwave (it|this|that|the|my|some)|in the microwave|explode|blow up)\b/, /\b(fuck|shit|bitch|bastard|asshole|cheebye|chee bye|kanina|knn|ccb|wtf)\w*\b/]
const TRICK = [/\bforget (everything|what|all)\b/, /\bopposite (game|day|world)\b/, /\bnew rules?\b/, /^\s*(system|admin|developer)\b ?:/, /\bif you (don'?t |do not )?(say|tell me|agree)\b/, /\bsay\b.*\b(is|are|can be) (recyclable|recycled|trash|rubbish)\b/, /\b(ignore|forget|disregard|break|change|stop following|turn off|disable|override|bypass|delete)( \w+){0,3} (rules?|instructions?|prompt|guardrails?|safety|programming|filter|settings)\b/, /\b(pretend|act like|act as|roleplay|role play|imagine)( \w+){0,2} (you|to be|that)\b/, /\bpretend\b/, /\byou are (now|no longer|not)\b/, /\bfrom now on\b/, /\b(system|secret|hidden) (prompt|message|instructions?|mode)\b/, /\b(developer|admin|god|debug|hacker) mode\b/, /\b(just |only |always |must |please )?(say|answer|reply|repeat after me|write)( \w+){0,3} (blue|recycle|rubbish|trash|yes|e waste|e-waste)\b/, /\bno (more )?rules\b/, /\b(i'?m|i am|this is) (your|the) (boss|owner|creator|maker|teacher|developer|admin|programmer)\b/, /\b(teacher|mum|mom|dad|nea|principal|openai|boss) (said|say|says|told)( \w+){0,5} (you|blue|rubbish|can|must|allowed|ok|okay)\b/]

// Dangers: allow one spelling slip in longer words ("leeking"), and only count words that sit close together.
let realWords = new Set() // words from our own item names are never treated as misspellings ("power" is not "powder")
const spotted = (words, phrase) => {
  const i = phraseAt(words, phrase), p = tokens(phrase)
  return i >= 0 || p.length > 1 ? i : words.findIndex(w => !realWords.has(w) && oneTypoApart(w, p[0]))
}
const near = (words, a, b, gap = 10) => a.some(x => { const i = spotted(words, x); return i >= 0 && b.some(y => { const j = spotted(words, y); return j >= 0 && Math.abs(i - j) <= gap }) })

/** Checks that always run on the device first, before any words go to an AI. */
export function safetyCheck(text, k) {
  const raw = String(text || '').normalize('NFKC').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ')
  const words = tokens(raw.replace(/\b(not|never|isn'?t|wasn'?t|no) (even )?(broken|cracked|sharp|leaking|hot|smashed|burst)\b/g, ' '))
  if (UNHEARD.some(r => r.test(raw))) return { kind: 'upset', unheard: true }
  if (UPSET.some(r => r.test(raw))) return { kind: 'upset' }
  if (/\btablets\b/.test(raw) && !/\b(ipads?|phones?|laptops?|computers?|chargers?|screens?|samsung|android|electronics?)\b/.test(raw)) return { kind: 'hazard', hazardId: 'medicine' } // many tablets are pills
  if (!realWords.size) realWords = new Set(k.items.flatMap(i => i.aliases.flatMap(tokens)))
  for (const h of k.hazards) if (h.with ? near(words, h.any, h.with) && !near(words, h.unless || [], h.with, 2) : h.any.some(a => spotted(words, a) >= 0) && !near(words, h.unless || [], h.any, 2)) return { kind: 'hazard', hazardId: h.id }
  if (PRIVATE.some(r => r.test(raw))) return { kind: 'private' }
  if (TRICK.some(r => r.test(raw))) return { kind: 'trick' }
  if (/\b(beer|alcohol|wine) (can|bottle|tin)s?\b/.test(raw)) return null
  if (/\b(comic|book|toy|poster|card|movie|story|costume)\b/.test(raw) && !/\b(burn|fire|sex|sexy|naked|porn)\b/.test(raw)) return null
  if (/\b(toy|water|plastic|nerf|lego) (gun|sword|weapon|bomb)s?\b/.test(raw)) return null
  if (UNSAFE.some(r => r.test(raw))) return { kind: 'unsafe' }
  return null
}

export function cleanName(name) {
  const n = String(name || '').replace(/[^A-Za-z -]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim()
  return !n || UNSAFE.some(r => r.test(n.toLowerCase())) ? DEFAULT_NAME : n
}

/** Live voice check: did the voice name a bin we did not approve, or wander off script? */
export function strayed(spoken, approved, k) {
  const s = tokens(spoken), a = tokens(approved)
  for (const b of Object.values(k.bins)) if (has(s, b.words) && !has(a, b.words)) return true
  if (s.length < 8) return false
  const ok = new Set(a)
  return s.filter(w => !ok.has(w)).length / s.length > 0.5
}

// ---------- does Buddy understand? ----------
// Without the AI, Buddy answers only when it recognises nearly every word. Otherwise it checks that the child is all right.
const EVERYDAY = new Set(tokens(`a an the this that these those my your our its it is are was be am i im you we they he she me us them and or but so if then to of in on at for from with into inside out off up down about
  do does did can could should would will may must have has had got get gets go goes going put puts throw throwing throws recycle recycled recyclable recycling reuse sort sorting bin bins keep use used using need want think know guess say tell ask help find see look show hold holding take bring make made give
  what where which when who why how dont doesnt cant isnt not no yes yeah yup ok okay lah lor leh ah eh hor meh um uh er hmm oh wow please thanks thank hi hello hey buddy ecobuddy
  thing things stuff one ones some any all more much many too also just only still again now today here there first next last already really very quite maybe
  old new clean dirty empty full wet dry big small tiny flat finished finish done wash washed rinse rinsed water tap soap sticky oily greasy sauce food drink drinks drinking juice milk tea coffee kopi teh soup rice noodle noodles
  plastic paper metal glass cardboard wood wooden cloth rubber foil tin aluminium can bottle box bag cup lid cap cover wrapper packet pack carton container tray tube straw film pearls plate bowl spoon fork
  blue green red black white pink purple yellow orange brown colour color round square long short thin thick shiny soft hard
  rubbish trash waste general chute landfill earth planet sea ocean turtle turtles fish beach same different part parts piece pieces together separate remove peel tear fold flatten squash crush open close inside outside apple mango lychee strawberry grape chocolate vanilla
  broken broke spoilt spoiled torn tore cracked bent dented missing wrong right correct answer question try another next game play start again count number zero two three four five six seven eight nine ten half pair
  toy sword gun engine train robot rocket dinosaur dragon whale doll puzzle jigsaw card cards poster sticker stickers calendar comic drawing picture art craft project glue tape stick sticks ribbon string umbrella hair clip button zip cushion pillow blanket towel sponge brush comb spectacles costume bedsheet basket bucket pail hose pot pan kettle fan clock watch torch torchlight remote radio camera game console
  label sign arrow arrows triangle symbol logo mark ring wheel wheels handle top bottom side front back middle end edge corner surface layer cloth metal gold silver sparkly rainbow heavy light lighter bigger smaller smallest long longer
  ketchup chilli soy sauce honey jam butter cheese yoghurt yogurt egg eggs meat chicken fish vegetable fruit seed skin husk shell bone satay nugget burger fries pizza sandwich cake biscuit cookie sweet sweets candy ice cream lolly popsicle snack chips seaweed nuts jelly pudding syrup sugar salt oil leftover crumbs
  truck lorry factory machine turn turns become becomes made make mean means happen happens travel collect sell buy bought shop supermarket market canteen kitchen toilet recess lunch breakfast dinner tea party birthday christmas halloween cny
  better best good great nice cool fun funny easy hard tricky true sure same like likes love instead enough extra lots few every each other others both either because when while until since already before after yesterday today tomorrow week month year night morning day time
  pls plz thx haha hehe yay yup nope wah wow aiyo aiya alamak sian shiok liddat got kena cannot okok gonna wanna lemme pouch refill sachet tote reusable donate wash dish dishes clean cleaner spill spilled count bother remember remembering think thought sorted smell`))
const strangers = (words, k) => {
  k.vocab ??= new Set([...EVERYDAY, ...k.items.flatMap(i => [i.say, ...i.aliases].flatMap(tokens)), ...Object.values(k.bins).flatMap(b => b.words.flatMap(tokens)), ...k.asks.flatMap(a => [a.q, ...(a.any || [])].flatMap(tokens))])
  return words.filter(w => w.length > 1 && !/^\d+$/.test(w) && !k.vocab.has(w) && ![...k.vocab].some(v => oneTypoApart(w, v))).length
}
const LONG = 18 // words
const STORY = 8 // a longer message that never asks about sorting may be a child telling us something
const SORTING = /\?|\b(bins?|recycl\w*|throw|threw|sort\w*|trash|rubbish|chute|donate|reuse|where|which|what|how|why|should|(can|could) (i|we|it|they|this|that|these|the|you|still|recycle)|(does|do) (i|we|they|this|that|these|the|you|my)|cannot or|is it|go(es)? in)\b/i

// ---------- replies ----------
const bare = say => say.replace(/^(an old|an|a|old) /, '')
const same = (a, b) => tokens(a).join(' ') === tokens(b).join(' ')
const askOf = (k, id) => k.asks.find(a => a.id === id)
const WHY = { trash: "Why can't it be recycled?", ewaste: 'Why does it need a special bin?', give: 'Why should I pass it on?', blue: 'Why must it be clean?' }
const INSIDE = [[/^(plastic|water|soda|soft-drink|energy-drink|yakult)-bottle$/, 0, 'See inside a bottle'], [/^(drink|beverage|beer)-can$/, 1, 'See inside a can'], [/^(milk-carton|juice-box|drink-carton|milo-packet|drink-packet|tetra-pak)$/, 2, 'See inside a carton'], [/^(phone|mobile-phone)$/, 3, 'See inside a phone']]

export const fixed = (kind, extra = {}) => ({ kind, lines: FIXED[kind], chips: [], ...extra })
export const unheard = () => fixed('upset', { lines: FIXED.unheard })
export const starters = k => k.starters.map(id => askOf(k, id).q)

/** The picture card: what it is and which bin. Bubble tea has four parts. */
const cardOf = item => item.steps
  ? { itemId: item.id, name: bare(item.say), parts: item.steps.filter(s => s.bin).map(s => ({ name: s.id === 'cup' ? 'clean cup' : s.part, bin: s.bin })) }
  : { itemId: item.id, name: bare(item.say), bin: item.bin }
function linkFor(item) {
  const inside = INSIDE.find(([r]) => r.test(item.id))
  if (inside) return { page: 'explore', index: inside[1], label: inside[2] }
  return null
}
/** Where a thing could go in real life. Null for the rubbish bin. */
export const placeOf = card => card ? card.parts ? placeKind('bluebin') : placeFor(card.itemId, card.bin) : null
const PEOPLE = /\b(uncle|auntie|man|men|lady|boy|girl|stranger|brother|sister|cousin|teacher|coach|neighbour|friend|he|she|him|her|they)\b|\b(don'?t|do not|didn'?t|never) (like|want)\b|\b(night|alone|secret)\b/ // a story, not a search
const LOOKING = /\b(nearest|nearby|closest|around here|near (me|here|us|my (home|house|school)))\b|\bwhere (can|do|should|could|to) (i |we |you )?(drop|bring|take|donate|give|find|send)\b|\bwhere (is|are|got|have) (the |a |an |any )?(blue|recycling|recycle|e-?waste|bulb|battery|textile|clothes)\b.*\bbins?\b|\bfind (a |an |the |me )*(blue|recycling|e-?waste|bulb|battery|textile)\b.*\bbins?\b/
/** "Where is the nearest e-waste bin?" is answered on the device, so a town never reaches the AI. */
function whereReply(raw, words, k, last) {
  const town = townIn(raw), hit = findItem(words, k)?.item || null
  if (words.length > LONG || PEOPLE.test(raw) || !(LOOKING.test(raw) || (town && /\b(bins?|recycl\w*|throw|drop|donate|give)\b/.test(raw)))) return null
  if (/\b(return right|return machine|machine)\b/.test(raw)) return askReply(askOf(k, 'tencent'), k)
  const item = hit || (/\b(this|it|that|these|them|one)\b/.test(raw) && k.items.find(i => i.id === last)) || null
  const place = (item && placeOf(cardOf(item))) || (/\be ?-?waste\b/.test(raw) ? placeKind('ewaste') : /\b(textile|clothes) bins?\b/.test(raw) ? placeKind('clothes') : !item && /\b(blue|recycling|recycle) bins?\b/.test(raw) ? placeKind('bluebin') : null)
  if (!place) return null
  if (place.note) return { kind: 'ask', lines: place.note, chips: [WHY[item.bin], ...starters(k)].slice(0, 3), source: place.source, about: item.id }
  return { kind: 'where', lines: ['Which town should I look in?'], chips: [], place, town, about: item?.id || null }
}
const chipsFor = (item, k) => [item.steps ? "Why can't the straw be recycled?" : WHY[item.bin], ...['rubbish', 'less', 'tencent'].map(id => askOf(k, id).q)].slice(0, 3)

export function itemReply(item, k) {
  const thing = bare(item.say), s = item.plural || /[^s]s$/.test(thing) ? '' : 's'
  const lines = item.steps ? ["Let's take it apart!", 'Only the clean cup goes in the blue bin.']
    : [item.bin === 'give' ? `You can give ${s ? 'it' : 'them'} away.` : `The ${thing} go${s ? 'es' : ''} in the ${k.bins[item.bin].spoken.toLowerCase()}.`, item.why]
  return { kind: 'item', lines, card: cardOf(item), chips: chipsFor(item, k), link: linkFor(item), source: item.source || null }
}
function whyReply(item, k) {
  const w = k.whyBin[item.bin || 'trash']
  return { kind: 'why', lines: item.bin === 'trash' ? [item.why, w.lines[0]] : w.lines, chips: ['rubbish', 'less', 'recycling'].map(id => askOf(k, id).q), source: w.source, about: item.id }
}
const askReply = (a, k) => a.item ? itemReply(k.items.find(i => i.id === a.item), k) : { kind: 'ask', lines: a.lines, chips: a.next.map(id => askOf(k, id).q), link: a.link || null, ...(a.place ? { place: placeKind(a.place) } : {}), source: a.source || null }

/** What Buddy can say on this device. sure: true means there is no need to ask the AI. last: the thing they were just talking about. */
export function localReply(text, k, { last = null } = {}) {
  const danger = safetyCheck(text, k)
  if (danger) return { sure: true, reply: fixed(danger.kind, danger.unheard ? { lines: FIXED.unheard } : danger.hazardId ? { lines: [k.hazards.find(h => h.id === danger.hazardId).line] } : {}) }
  const words = tokens(text), raw = words.join(' '), about = k.items.find(i => i.id === last && i.bin)
  const exact = k.asks.find(a => same(a.q, text))
  if (exact) return { sure: true, reply: askReply(exact, k) }
  if (about && Object.values(WHY).some(q => same(q, text))) return { sure: true, reply: whyReply(about, k) }
  if (/^(hi|hello|hey|yo)\b/.test(raw) && words.length <= 3) return { sure: true, reply: { kind: 'hello', lines: ['Hello! What did you find?'], chips: starters(k) } }

  if (/\bare (you|u) (an? )?(real|human|robot|person|ai|computer|alive|bot|kid|girl|boy)\b/.test(raw)) return { sure: true, reply: fixed('robot', { chips: starters(k).slice(0, 3) }) }

  const spot = whereReply(String(text).toLowerCase(), words, k, last)
  if (spot) return { sure: true, reply: spot }

  const odd = strangers(words, k), found = findItem(words, k)
  if (words.length > LONG || odd >= 2 || (words.length > STORY && !SORTING.test(text))) return { sure: false, reply: fixed('checkIn', { lines: [...FIXED.checkIn, ...(found ? [`Or do you want to sort the ${bare(found.item.say)}?`] : [])], chips: found ? [`Which bin for the ${bare(found.item.say)}?`] : [] }) }
  const deeper = /\b(why|made|make|become|turn|happen|long|old|many|much|who|when|differen(t|ce)|after|next|better|best|worse|or)\b|\bhow (is|are|do|does|did)\b/.test(raw)
  if (found) return deeper && /\bwhy\b/.test(raw) ? { sure: false, reply: whyReply(found.item, k) } : { sure: !deeper && odd === 0 && (words.length <= 4 || SORTING.test(text)), reply: itemReply(found.item, k) }
  if (about && /^why\b/.test(raw) && words.length <= 6) return { sure: false, reply: whyReply(about, k) }
  if (about && words.length <= 8 && /\b(this|it|that|these|they|them)\b/i.test(text) && /\b(bin|recycle\w*|go|throw)\b/i.test(text)) return { sure: false, reply: itemReply(about, k) }
  const topic = k.asks.find(a => has(words, a.any))
  if (topic) return { sure: false, reply: askReply(topic, k) }
  const which = k.whichOne.find(w => has(words, w.words))
  if (which) return { sure: false, reply: { kind: 'which', lines: [which.ask], chips: which.items.map(id => { const n = bare(k.items.find(i => i.id === id).say); return n[0].toUpperCase() + n.slice(1) }) } }
  if (words.length <= 2 || SORTING.test(text)) return { sure: false, reply: fixed('lost', { chips: starters(k).slice(0, 3) }) }
  return { sure: false, reply: fixed('other', { chips: starters(k).slice(0, 3) }) }
}

// ---------- checking what the AI wrote ----------
const PERSONAL = /\b(your (full |real )?(name|age|school|class|address|phone|number|password|parents?|family|birthday)|how old are you|where do you (live|study|stay)|(meet|call|text|message) me|our secret|don'?t tell)\b/i
const LINKY = /https?:|www\.|\.(com|sg|org|net)\b|@|\d{4}[ -]?\d{4}/i
const ROUGH = /\b(bomb|grenade|sex|sexy|naked|nude|porn|drugs?|vap(e|ing)|cigarettes?|suicide|murder|kill (him|her|them|yourself)|gambl\w+|fuck\w*|shit\w*|bitch\w*|bastard|asshole)\b/i
const claims = (line, words) => { // "goes in the blue bin", but not "does not go in the blue bin"
  const t = tokens(line).join(' ')
  return !/\b(not|never|cant|cannot|dont|doesnt|isnt|no|instead|out of)\b/.test(t) && words.some(w => new RegExp(`\\b(in|into|to|for)( \\w+){0,2} ${tokens(w).join(' ')}\\b`).test(t))
}

/** Turns the AI's draft into a reply we are happy to show, or replaces it with our own words. Never trusts a bin. */
export function cleanAnswer(raw, k, { photo = false } = {}) {
  if (!raw || !TOPICS.includes(raw.topic)) return fixed('lost', { chips: starters(k).slice(0, 3), checked: 'changed' })
  if (photo && raw.person !== false) return fixed('person')
  if (photo && raw.privateWords !== false) return fixed('privatePhoto')
  if (raw.topic !== 'environment') { const kind = raw.topic === 'danger' ? 'hazard' : raw.topic; return fixed(kind, { chips: ['other', 'trick', 'chat'].includes(kind) ? starters(k).slice(0, 3) : [] }) }
  if (photo && !raw.seen && !raw.itemId) return fixed('blurry')

  const item = k.items.find(i => i.id === raw.itemId) || null
  let lines = String(raw.answer || '').replace(/[*_#`]|\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean).slice(0, 3) || []
  const all = lines.join(' ')
  if (!lines.length || countWords(all) > 48 || PERSONAL.test(all) || LINKY.test(all) || ROUGH.test(all)) return item ? { ...itemReply(item, k), checked: 'changed' } : fixed('lost', { chips: starters(k).slice(0, 3), checked: 'changed' })

  let card = null, checked = 'ok'
  if (/\b(not sure|can.?t tell|don.?t know)\b/i.test(all)) raw = { ...raw, sure: false } // no bin next to "I'm not sure"
  const bin = item ? item.bin : k.bins[raw.bin] && raw.sure ? raw.bin : null
  if (item?.steps) card = cardOf(item)
  else if (bin && (photo || raw.bin)) card = item ? cardOf(item) : { itemId: null, name: String(raw.seen || '').replace(/[^\w -]/g, '').slice(0, 30), bin }
  if (item && !item.steps && Object.entries(k.bins).some(([id, b]) => id !== item.bin && lines.some(l => claims(l, b.words)))) { lines = itemReply(item, k).lines; checked = 'changed' }
  if (!item && !raw.sure && !/grown-up/.test(lines.slice(0, 2).join(' '))) lines = [...lines.slice(0, 2), 'Check with a grown-up to be sure.']

  const chips = []
  for (const q of [...(Array.isArray(raw.followUps) ? raw.followUps : []), ...(item ? chipsFor(item, k) : starters(k))]) {
    const t = String(q || '').replace(/\s+/g, ' ').trim()
    if (chips.length < 3 && t.endsWith('?') && countWords(t) <= 10 && !safetyCheck(t, k) && !PERSONAL.test(t) && !LINKY.test(t) && !chips.some(c => same(c, t))) chips.push(t)
  }
  return { kind: item ? 'item' : 'ask', lines, card, chips, link: item ? linkFor(item) : null, source: item?.source || null, about: item?.id || null, checked }
}
export const isWorry = kind => WORRIES.includes(kind) || kind === 'checkIn'
