# EcoBuddy

A gamified AI platform for kids (ages 6–12) to learn recycling, reduce waste, and build real-world eco-habits in Singapore.

## Vision

Bridge curiosity ("what is this everyday object made of?") to real action at Singapore's recycling points through a **Learn → Play → Act IRL** loop.

## Core Pillars

- **Learn**
  - Interactive exploded diagrams ("what's inside?" everyday items)
  - Live AI camera buddy to explain what can be recycled and how to prep it
  - Kid-friendly impact stories and relatable statistics
- **Play**
  - Bite-sized eco mini-games (e.g., waste-sorting slice game)
- **Act IRL**
  - Interactive map of Singapore recycling points (plastic, metal, e-waste, etc.)
  - Daily questions, weekly missions and a diary
  - Video/photo proof with AI verification to earn Eco-Coins
- **Rewards & Community**
  - School/class monthly leaderboard
  - Redeem Eco-Coins for digital buddy items, plushies, or vouchers

## Getting Started

```bash
git clone https://github.com/karinaykh/ecobuddy.git
cd ecobuddy
```

Start the app from this folder, then open http://localhost:8800 in a browser:

```bash
python3 -m http.server 8800 --bind 127.0.0.1
```

Opening `index.html` by double-clicking also works, except for Ask Buddy. For Buddy's live AI (camera, voice and open questions), follow [`buddy-ai/README.md`](buddy-ai/README.md). Never put an API key in this repo.

Keep `mascot.js`, `coins.js` and `questions.js` in the same folder: the app stays blank without them.

- Try the shop with 500 coins: add `?demo` to the address (`index.html?demo#rewards`). Nothing is saved, and a refresh starts again.
- Change shop names and prices: edit `OUTFITS` and `SPOTS` in `mascot.js`.
- Change how many coins things pay: edit `COINS` at the top of `coins.js`.
- Change Buddy's daily questions: edit `questions.js`.
- See every Buddy pose and outfit: open `mascot-sheet.html`.

## Team

- Karina (`@karinaykh`)
- _(Add teammates here)_

## Project Structure

_TBD as we scaffold the app._
