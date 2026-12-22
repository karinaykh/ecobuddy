// coins.js
// How children earn coins. Learning design: change the numbers here, and every page follows.
window.COINS = {
  question: 5,         // each of Buddy's questions, when it is right on the first try
  questionsPerDay: 3,
  gameFinish: 5,       // each game, once a day
  gameGoal: 5,         // extra for reaching the game's goal, once a day
  mission: 20,         // the first mission each day. More missions are extra good deeds
  greenDays: 3,        // days with a mission, Monday to Sunday
  greenBonus: 20       // once a week
}
// Explore and Ask Buddy never pay, so children can wander and ask freely. Nothing ever takes coins away.

;(() => {
  const isMission = row => row.id.startsWith('mission-')
  const rowToday = id => state.log.find(row => row.id === id && row.date === today())

  // Tops a game up to what the child has reached today, so playing again never pays twice.
  // Returns the new coins.
  window.payGame = (id, title, finished, goal) => {
    const due = (finished ? COINS.gameFinish : 0) + (goal ? COINS.gameGoal : 0), row = rowToday(id)
    const more = due - (row ? row.coins : 0)
    if (more <= 0) return 0
    if (!row) earn(id, title, more)
    else { row.coins = due; state.coins += more; save(); toast('Well done! +' + more + ' coins') }
    return more
  }
  window.gameCoinsText = (more, goal, tip) => (more ? 'You earned ' + more + ' coins! ' : goal ? 'You have today’s coins. Now play for fun!' : '') + (goal ? '' : tip)

  // What a mission is worth right now.
  window.missionCoins = id => {
    const row = rowToday(id)
    if (row) return row.coins
    return state.log.some(r => isMission(r) && r.coins && r.date === today()) ? 0 : COINS.mission
  }

  function monday() {
    const now = Date.parse(today())
    return new Date(now - (new Date(now).getUTCDay() + 6) % 7 * 86400000).toISOString().slice(0, 10)
  }
  window.greenDays = () => new Set(state.log.filter(row => isMission(row) && row.date >= monday()).map(row => row.date)).size
  window.greenDots = () => `<span class="green" role="img" aria-label="${Math.min(greenDays(), COINS.greenDays)} of ${COINS.greenDays} green days this week">${Array.from({length: COINS.greenDays}, (_, i) => `<i class="${i < greenDays() ? 'on' : ''}">${leaf}</i>`).join('')}</span>`
  // Call after a mission. Returns the bonus if the child just reached it.
  window.payGreenDays = () => {
    if (greenDays() < COINS.greenDays || state.log.some(row => row.id === 'green-week' && row.date >= monday())) return 0
    earn('green-week', COINS.greenDays + ' green days this week!', COINS.greenBonus)
    return COINS.greenBonus
  }

  // Games tell Buddy what the child mixed up. He asks about it from the next day.
  window.missed = ids => {
    for (const id of ids) state.know[id] = {...state.know[id], miss: today()}
    save()
  }

  window.leaf = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21Q1 5 21 3 22 20 9 19 7 18 6 17 11 12 15 9 8 11 3 21Z"/></svg>'
  document.head.insertAdjacentHTML('beforeend', `<style>
    .green{display:inline-flex;gap:6px}.green i{width:38px;height:38px;border-radius:50%;background:#26365b;display:grid;place-items:center}
    .green svg{width:22px;height:22px;fill:#56678f}.green .on{background:#c8ff3d}.green .on svg{fill:#14532a}
  </style>`)
})()
