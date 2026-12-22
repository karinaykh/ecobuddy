// questions.js
// Buddy's questions: three a day. He brings back things the child mixed up, and checks old ones again after a few days.
// This is separate from Ask Buddy, which only helps and never tests.
;(() => {
  // Learning design: edit here. Keep each hint and reason to about 8 words.
  // id, where it goes, name, hint after a wrong try, reason after a right answer
  const things = [
    ['shampoo', 'recycle', 'Clean shampoo bottle', 'Is it empty, clean and dry?', 'Clean plastic bottles can be recycled.'],
    ['jar', 'recycle', 'Clean glass jar', 'It is whole and clean.', 'Clean glass can be recycled. Carry it with a grown-up.'],
    ['cereal', 'recycle', 'Cereal box', 'It is clean, dry card.', 'Clean card can become new paper.'],
    ['tin', 'recycle', 'Clean food tin', 'Metal can be used again.', 'Clean metal can be melted and used again.'],
    ['newspaper', 'recycle', 'Dry newspaper', 'It is clean, dry paper.', 'Clean, dry paper can be recycled.'],
    ['milk', 'recycle', 'Clean milk carton', 'It is empty, rinsed and flat.', 'Singapore recycles clean drink cartons.'],
    ['phone', 'ewaste', 'Old phone', 'Does it use power?', 'It has a battery. Take it with a grown-up.'],
    ['battery', 'ewaste', 'Used batteries', 'These can start fires in bins.', 'Batteries need a special bin. Ask a grown-up.'],
    ['powerbank', 'ewaste', 'Power bank', 'What is hiding inside it?', 'It has a battery inside. Ask a grown-up.'],
    ['bulb', 'ewaste', 'Light bulb', 'It is a lamp. It used power.', 'Let a grown-up take it there.'],
    ['laptop', 'ewaste', 'Old laptop', 'Does it use power?', 'Take it there with a grown-up.'],
    ['tissue', 'general', 'Used tissue', 'Its paper bits are very short.', 'Tissue is too short to become new paper.'],
    ['foam', 'general', 'Foam box', 'It is too bubbly to clean well.', 'Foam can’t go in the blue bin.'],
    ['chips', 'general', 'Chip packet', 'Look inside. Is it shiny?', 'Its mixed layers are hard to separate.'],
    ['pizza', 'general', 'Oily pizza box', 'Can you see oily spots?', 'Oil spoils clean paper.'],
    ['banana', 'general', 'Banana peel', 'Do blue bins like food?', 'Food makes clean recycling dirty.'],
    ['spray', 'hazard', 'Half-full spray can', 'It could burst!', 'It could burst. Let a grown-up handle it.'],
    ['paint', 'hazard', 'Oil paint tin', 'It needs a special collector.', 'A grown-up can call a special collector.'],
    ['lighter', 'hazard', 'Lighter', 'It could start a fire!', 'Don’t touch! It can start a fire.'],
    ['broken', 'hazard', 'Broken glass', 'It could cut you!', 'Don’t touch! It can cut you.']
  ].map(([id, answer, name, hint, why]) => ({id, answer, name, hint, why, ask: 'Where does it go?', from: ['recycle', 'general', 'ewaste', 'hazard']}))

  // Questions with their own words. from = the answers to pick from.
  const special = [
    {id: 'can-mark', picture: () => marked(1), name: 'Can with a 10¢ mark', ask: 'It has a 10¢ mark! Where does it go?', from: ['recycle', 'general', 'return'], answer: 'return', hint: 'You can get 10 cents back!', why: 'Empty it. Don’t crush it. Get 10¢ back!'},
    {id: 'bottle-crush', picture: () => marked(0), name: 'Bottle with a 10¢ mark', ask: 'It’s going to the 10¢ machine. Crush it first?', from: ['crush', 'keep'], answer: 'keep', hint: 'The machine has to read its label.', why: 'Keep it whole, so the machine can read it.'},
    {id: 'milk-first', of: 'milk', name: 'Milk carton', ask: 'There’s milk inside! What do you do first?', from: ['now', 'rinse'], answer: 'rinse', hint: 'A spill can spoil clean paper.', why: 'Empty, rinse and flatten it. Then blue bin!'},
    {id: 'jar-first', of: 'jar', name: 'Jam jar', ask: 'It’s still sticky! What do you do first?', from: ['now', 'rinse'], answer: 'rinse', hint: 'Sticky jam can spoil clean paper.', why: 'Rinse it first. Then blue bin!'},
    {id: 'box-first', of: 'cereal', name: 'Big box', ask: 'It takes up lots of space! What do you do first?', from: ['now', 'flat'], answer: 'flat', hint: 'Can you make it smaller?', why: 'Flat boxes leave room for more.'}
  ]
  const all = [...things, ...special], find = id => all.find(q => q.id === id)

  const line = body => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
  const bin = kind => sorting.binIcon(kind, 34)
  const answers = {
    recycle: ['Blue bin', '#1f5bff', () => bin('recycle')],
    general: ['Rubbish bin', '#465070', () => bin('general')],
    ewaste: ['E-waste bin', '#6d35dd', () => bin('ewaste')],
    hazard: ['Get a grown-up', '#cf3418', () => bin('hazard')],
    return: ['10¢ machine', '#0b7a55', () => line('<rect x="4" y="2" width="16" height="20" rx="3"/><circle cx="12" cy="9" r="3.500"/><path d="M8 17h8"/>')],
    now: ['Blue bin now', '#1f5bff', () => bin('recycle')],
    rinse: ['Rinse it', '#0878a8', () => line('<path d="M12 3q7 8 7 12a7 7 0 01-14 0q0-4 7-12z"/>')],
    flat: ['Flatten it', '#a54a00', () => line('<path d="M12 3v11m-5-5 5 5 5-5M4 20h16"/>')],
    crush: ['Yes, crush it', '#465070', () => line('<path d="M4 4l6 6m0-5v5H5M20 20l-6-6m0 5v-5h5"/>')],
    keep: ['No, keep it whole', '#0b7a55', () => line('<path d="M9 2h6v4l3 4v10q0 2-2 2H8q-2 0-2-2V10l3-4z"/>')]
  }
  const marked = i => `${specimen(i)}<b class="q-mark">10¢</b>`
  const picture = q => q.picture ? q.picture() : sorting.picture(q.of || q.id)

  // ---------- Which three today? ----------
  const day = 86400000, later = days => new Date(Date.parse(today()) + days * day).toISOString().slice(0, 10)
  const gaps = [1, 3, 7, 14, 30] // days until a right answer is checked again
  function urgency(q) {
    const k = state.know[q.id] || {}
    if (k.miss && k.miss < today()) return 0   // mixed up on an earlier day
    if (k.next && k.next <= today()) return 1  // time to check again
    return k.next || k.miss ? 3 : 2            // new things come before things just seen
  }
  function choose() {
    const pool = all.map(q => ({q, sort: urgency(q) + Math.random() * .9})).sort((a, b) => a.sort - b.sort).map(x => x.q), picked = []
    while (picked.length < COINS.questionsPerDay && pool.length) {
      const level = urgency(pool[0])
      // Mix the answers, but never skip something the child mixed up.
      const next = level === 0 ? pool[0] : pool.find(q => urgency(q) === level && !picked.some(p => p.answer === q.answer)) || pool[0]
      picked.push(pool.splice(pool.indexOf(next), 1)[0])
    }
    return picked.map(q => q.id)
  }
  function set() {
    if (state.quiz?.date !== today()) state.quiz = {date: today(), ids: choose(), at: 0, won: 0, again: []}
    return state.quiz
  }
  window.questionsLeft = () => state.quiz?.date === today() ? state.quiz.ids.length - state.quiz.at : COINS.questionsPerDay

  // ---------- The page ----------
  window.quiz = root => {
    root.innerHTML = `<section class="q" aria-label="Buddy’s questions">
      <div class="q-top"><h1>${buddyName()}’s questions</h1><div class="q-dots" role="img"></div></div>
      <div class="q-field"><div class="q-me">${mascot({view: 'front', pose: 'think'})}</div>
        <div class="q-say" role="status" aria-atomic="true"></div><div class="q-thing"></div></div>
      <div class="q-answers"></div></section>`
    const $ = s => root.querySelector(s), today3 = set()
    const pose = name => setPose($('.q-me svg'), {pose: name, view: 'front'})
    const say = (big, small = '') => { $('.q-say').innerHTML = `<h2>${big}</h2>${small ? `<p>${small}</p>` : ''}` }
    const dots = () => {
      $('.q-dots').innerHTML = today3.ids.map((_, i) => `<i class="${i < today3.at ? 'done' : i === today3.at ? 'now' : ''}"></i>`).join('')
      $('.q-dots').setAttribute('aria-label', `${today3.at} of ${today3.ids.length} done`)
    }
    save()
    today3.at < today3.ids.length ? ask() : end()

    function ask() {
      const q = find(today3.ids[today3.at])
      dots(); pose('think'); say(q.ask)
      $('.q-thing').innerHTML = `<div>${picture(q)}</div><strong>${q.name}</strong>`
      $('.q-answers').innerHTML = q.from.map(a => `<button data-a="${a}" style="--c:${answers[a][1]}"><i>${answers[a][2]()}</i>${answers[a][0]}</button>`).join('')
      root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === q.answer ? right(q, b) : wrong(q, b))
    }
    function wrong(q, button) {
      today3.missed = true; missed([q.id])
      button.disabled = true
      pose('oops'); say('Good try!', q.hint)
      root.querySelector('[data-a]:not(:disabled)').focus({preventScroll: true})
    }
    function right(q, button) {
      const first = !today3.missed, box = first ? Math.min((state.know[q.id]?.box || 0) + 1, gaps.length) : 0
      if (first) { state.know[q.id] = {box, next: later(gaps[box - 1])}; today3.won += COINS.question }
      else today3.again.push(q.id)
      today3.at++; today3.missed = false
      first ? earn('question-' + q.id, 'Buddy’s question: ' + q.name, COINS.question) : save()
      dots(); pose('cheer'); say(first ? 'Yes! You got it!' : 'That’s it!', q.why)
      root.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; b.classList.add(b === button ? 'yes' : 'no') })
      const next = document.createElement('button')
      next.className = 'btn q-next'
      next.innerHTML = (today3.at < today3.ids.length ? 'Next ' : 'Finish ') + icon('right')
      next.onclick = () => today3.at < today3.ids.length ? ask() : end()
      $('.q-answers').append(next); next.focus({preventScroll: true})
    }
    function end() {
      const again = today3.again.map(find)
      dots(); pose('cheer')
      say('Great job today!', `${today3.won ? `You won ${today3.won} coins. ` : ''}See you tomorrow!`)
      $('.q-thing').innerHTML = again.length ? `<strong>Let’s try ${again.length > 1 ? 'these' : 'this'} again soon</strong><div class="q-again">${again.map(q => `<span>${picture(q)}<small>${q.name}</small></span>`).join('')}</div>` : `<div class="q-star">★</div>`
      $('.q-answers').innerHTML = `<button class="btn" onclick="go('game')">Play a game ${icon('right')}</button><button class="ask" onclick="go('missions')">Do a mission</button>${demo ? '<button class="ask q-skip">Demo: skip to tomorrow</button>' : ''}`
      const skip = $('.q-skip')
      if (skip) skip.onclick = () => { nextDay(); go('home') }
    }
  }

  // The invitation on the home page.
  window.questionCard = () => {
    const left = questionsLeft()
    return `<section class="q-card"><span>${mascot({view: 'front', pose: left ? 'hello' : 'cheer'})}</span>
      <div><h2>${left ? `I have ${left} question${left > 1 ? 's' : ''} for you!` : 'Great job today!'}</h2><p>${left ? `Win ${COINS.question} coins for each one.` : 'New questions tomorrow.'}</p></div>
      ${left ? `<button class="btn" onclick="go('quiz')">Let’s go! ${icon('right')}</button>` : `<button class="ask" onclick="go('game')">Play for fun</button>`}</section>`
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
    .q-card{display:flex;align-items:center;gap:22px;background:#cbfaf3;color:#0c4a20;border-radius:28px;padding:16px 28px;margin-top:20px}
    .q-card span{width:92px;flex:none}.q-card div{flex:1;min-width:0}.q-card h2,.q-card p{margin:0;color:inherit}.q-card p{font-size:19px;font-weight:700}
    .q-card .btn,.q-answers .btn{background:#0f4a22;color:#fff}.q-card .ask{background:#fff;color:#0f4a22;border-color:#0f4a22}
    .q{max-width:1040px;margin:auto}.q-top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:16px}
    .q-top h1{font-size:clamp(30px,4.6vw,54px);margin:0;overflow-wrap:anywhere}
    .q-dots{display:flex;gap:9px}.q-dots i{width:24px;height:24px;border-radius:50%;background:#33446f}.q-dots .done{background:#c8ff3d}.q-dots .now{background:#fff}
    .q-field{display:grid;grid-template-columns:minmax(130px,230px) 1fr minmax(150px,250px);gap:clamp(14px,3vw,40px);align-items:center;color:#0c4a20;border-radius:32px;padding:26px clamp(16px,3vw,40px);min-height:min(400px,48vh);background:radial-gradient(ellipse 80% 44% at 50% 106%,#8fdc4c 98%,transparent),#cbfaf3}
    .q-say{background:#fff;border:4px solid #0c4a20;border-radius:30px;padding:clamp(16px,2.4vw,28px);position:relative}
    .q-say:before{content:"";position:absolute;left:-15px;top:46%;width:22px;height:22px;background:#fff;border:solid #0c4a20;border-width:0 0 4px 4px;transform:rotate(45deg)}
    .q-say h2{margin:0;color:inherit;font-size:clamp(26px,3.3vw,40px);line-height:1.15;text-wrap:balance}.q-say p{margin:10px 0 0;font-size:clamp(20px,2.1vw,26px);font-weight:700;line-height:1.25}
    .q-thing{text-align:center;font-size:21px}.q-thing>div{position:relative;height:clamp(120px,22vh,200px);display:grid;place-items:center}.q-thing>div>svg{height:100%;max-width:100%}
    .q-thing strong{display:inline-block;background:#fff;border-radius:20px;padding:4px 16px;margin-top:8px;line-height:1.25}
    .q-mark{position:absolute;right:12%;top:8%;background:#ffd62e;border:4px solid #0c4a20;border-radius:50%;width:66px;height:66px;display:grid;place-items:center;font-size:20px;transform:rotate(10deg)}
    .q-thing .q-again{display:flex;justify-content:center;gap:10px;height:auto;margin-top:12px}.q-again span{position:relative;width:78px}.q-again svg{height:70px;max-width:100%}.q-again small{display:block;font-size:15px;font-weight:700;line-height:1.15}.q-again .q-mark{width:34px;height:34px;font-size:11px;border-width:2px;right:0}
    .q-star{font-size:130px;line-height:1;color:#ffc21a}
    .q-answers{display:flex;flex-wrap:wrap;gap:14px;margin-top:18px;justify-content:center}
    .q-answers [data-a]{flex:1 1 190px;max-width:320px;min-height:112px;border-radius:26px;background:#fff;color:#101831;font:700 23px Fredoka,Nunito,sans-serif;display:grid;justify-items:center;align-content:center;gap:6px;border:5px solid transparent}
    .q-answers i{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:var(--c);color:#fff}.q-answers i svg{width:34px;height:34px}
    .q-answers [data-a]:disabled{opacity:.35}.q-answers [data-a].yes{opacity:1;border-color:#c8ff3d;background:#edffda}
    .q-next{flex-basis:100%;justify-content:center;background:#c8ff3d!important;color:#101831!important;min-height:60px;font-size:22px}
    @media(max-width:680px){
      .q-card{flex-wrap:wrap;padding:16px;gap:12px}.q-card span{width:70px}.q-card h2{font-size:25px}.q-card p{font-size:17px}.q-card button{width:100%;justify-content:center}
      .q-field{grid-template-columns:92px 1fr;padding:16px 14px 20px;gap:12px 20px;min-height:0}.q-thing{grid-column:1/-1}.q-thing>div{height:clamp(96px,17vh,150px)}
      .q-top{flex-wrap:nowrap;margin-bottom:12px}.q-top h1{font-size:25px}.q-dots i{width:18px;height:18px}
      .q-answers{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.q-answers .no{display:none}.q-answers [data-a].yes{grid-column:1/-1;max-width:none;min-height:64px;grid-template-columns:auto auto;align-items:center}.q-answers [data-a]{min-height:98px;font-size:19px;padding:6px}.q-answers i{width:46px;height:46px}.q-answers i svg{width:27px;height:27px}.q-answers>.btn,.q-answers>.ask{grid-column:1/-1;justify-content:center}
    }
  </style>`)
})()
