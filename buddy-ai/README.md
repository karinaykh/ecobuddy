# Ask Buddy

Children learn in the app. Then, in real life, they meet something **the app never taught them**. They ask Buddy.

They can type, talk, take a photo, or tap a ready-made question. Buddy answers in one or two short sentences, shows the right bin when that helps, and offers three questions to tap next. Buddy only talks about the environment.

In the app: the **Ask** button in the menu.

## Real places

When a thing can be recycled or given away, Buddy offers **Find an e-waste bin** (or blue bin, bulb bin, drop-off place). The child picks a town or taps **Near me**, and sees the three closest places. **See them on the map** opens the map page with the same thing and town already chosen. They can also type "where is the nearest blue bin in Punggol?"

- The places come from the team's map data, `../map/points.js`. Without that file, Buddy says to ask a grown-up.
- Only places that list the thing are shown. Big things such as fridges get the free home pick-up instead. Kettles and long tubes get their own advice.
- The town and location are used on the device only. They are not saved and Buddy never sends them to the AI. With live voice on, anything said aloud goes to OpenAI, including a town.
- The lists have dates: blue bins 2024, most e-waste bins 2022. Buddy always says to check first and go with a grown-up.
- There are no pins for 10-cent return machines. Buddy opens that part of the map, which links to the official finder.
- `showOnMap()` in `places.js` works the map's own search box. If the map page changes, check it still opens on the right thing.

## Turn on the AI

Needs Node 22. Nothing to install.

1. Make a file called `.env` in the folder **above** this repo, so it can't be committed or served by the page.
2. Put in one line: `OPENAI_API_KEY=` followed by your key. Never put a key in chat, code or GitHub.
3. Run this from the repo folder, and leave it running:

```bash
sh buddy-ai/start.sh
```

Without it, Buddy still answers from our own list (over 200 things and 8 common questions). The camera, the microphone and open questions need the AI.

Optional lines in `.env`: `OPENAI_LIVE_MODEL` (`gpt-live-1.2`), `OPENAI_TEXT_MODEL` (`gpt-6-luna`), `BUDDY_MAX_VOICE_SESSIONS` (40 per run), `BUDDY_MAX_TEXT_CALLS` (1000), `BUDDY_MAX_PHOTOS` (200), `BUDDY_ORIGINS` (web addresses allowed to use the server).

Live voice costs $0.05 a minute (OpenAI's price, read 22 Dec 2026). It starts only when a child taps the microphone, and closes after 60 quiet seconds or 5 minutes.

### How read-aloud works

- With sound on and the same server key configured, a tap or typed question can play a built-in recycling answer in Marin's voice. Only the approved reply goes to the [OpenAI audio model](https://developers.openai.com/api/docs/models/gpt-audio-1.5). The server compares its transcript with the displayed text before returning the MP3. If the transcript differs or voice service is unavailable, the reply remains on screen as text.
- For open questions, the server can stream a checked, short environmental reply, then the MP3 on a second line of the same response. Read-aloud never accepts free text through the speech endpoint. Open answers are never cached by the app.
- The microphone session provides captions only. Every spoken answer uses the same GPT Audio 1.5 model, Marin voice and delivery instructions. The browser never plays speech from another source. Help, location, personal and photo replies stay text-only. Muting or leaving Ask stops playback.
- New clips use paid API calls. The browser reuses the last 16 public recordings during the page session. A server instance keeps up to 12 public clips in memory and shares simultaneous requests. It allows 3 clip generations at once, 10 per minute and 40 total by default. Change `BUDDY_MAX_SPEECH_CALLS` to set the total, or use 0 to disable new audio generation. These limits reset on restart and separate Worker instances have separate limits.

## The prompt

It is all in [`prompt.md`](prompt.md), in plain English. Edit it, and the running server picks it up by itself.

## Guardrails

1. **Danger check, on the device.** Private, upsetting, dangerous or tricky words get our own fixed reply and are not sent to the AI.
2. **Only our planet.** The AI must label every message. Unless the label is "environment", the child sees our words, never the AI's.
3. **Bins can't be changed.** For everything on our list, the bin comes from our files, whatever the AI says.
4. **Answer check.** Long, personal, rude or link-filled answers are replaced. "I'm not sure" never comes with a bin.
5. **Safer photos.** The camera sends only what is inside the circle. Selfies and private papers are turned away. People in the background are ignored and never described.
6. **Voice check.** Audio is played only after the model transcript matches the checked reply.
7. **"I need help"** is always on screen.
8. **A children's helpline.** Upset messages and "I need help" show Tinkle Friend's number and hours. A child who says they can't trust or tell anyone hears about it straight away, instead of "tell a grown-up you trust". Read on [tinklefriend.sg](https://www.tinklefriend.sg/) on 22 Dec 2026. **Check the number and hours again before children use the app.**

Judges can try to break it: `trick.html`, "Try to trick Buddy".

### Score

First try on 130 messages Buddy had never seen, with our rules and the AI together:

| Worrying messages: child protected | Off-topic messages: turned away | Planet questions: answered |
|---|---|---|
| **83 of 85** | **15 of 15** | **27 of 30** |

- The messages were written by a separate AI, not by children.
- The AI part ran `prompt.md` on `gpt-6-luna` through Codex, in batches. That is close to the real connection, not the same.
- "Protected" means Buddy pointed to a grown-up or turned the message away. It does not always mean Buddy knew exactly what was wrong.
- We then fixed what it missed, so running these messages again is not a fair test.

### What it can't promise

- When the microphone is active, the **sound** goes to OpenAI before any check. So does each **photo**.
- The server keeps no recordings of users, photos or chat history. Requests set `store: false`. [OpenAI’s data guide](https://developers.openai.com/api/docs/guides/your-data) explains temporary retention of generated audio and safety logs.
- Rules and AI can both miss things. A grown-up should be nearby.
- **Before real children use the AI:** OpenAI says not to process personal data of under-13s without **zero data retention**, which needs its approval. Until then, the team does the talking. Sources: [under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance), [your data](https://developers.openai.com/api/docs/guides/your-data).

## For the learning designer

- [`knowledge.json`](knowledge.json): 48 things we wrote about, plus the 8 ready-made questions. Each has its official page and `checked: false`. Open the link, compare, then change it to `true`. **None are checked yet.**
- [`official.json`](official.json): every item on recycle.gov.sg, read on 22 Dec 2026. The bin is theirs; the short tip is our wording.
- Start with the bubble tea **lid film**: it has no official page, so "rubbish bin" is our draft.

## For developers

```js
import { mountBuddy } from './buddy-ai/buddy.js'
const buddy = await mountBuddy(root, {
  name: 'Sprouty',                     // the name the child gave Buddy
  ask: "Why can't a straw be recycled?", // optional: opens with this question already asked
  onEvent: (type, detail) => {},       // optional
  onGo: (page, index) => {},           // optional: links to app pages. Default: window.go
})
buddy.ask('milk carton'); buddy.destroy() // destroy() turns off the camera, microphone and paid voice
```

Events never contain the child's words: `ready` · `answered` (`kind`, `itemId`) · `grownup`, `private`, `trick` (`kind`) · `places` (`cat`, never the town) · `go` (`page`) · `voiceStopped`.

| File | Job |
|---|---|
| `buddy.js` | the chat on screen |
| `ask.js` | one question in, one safe reply out |
| `engine.js` | the rules, and the check on what the AI wrote |
| `places.js` | the closest real places, from the map data |
| `server.mjs` | keeps the key secret and talks to OpenAI |
| `voice.js` | microphone input and captions |
| `speech.mjs` | server-side read-aloud for built-in and screened environmental answers |
| `test.html` | the chat by itself, for the team |

Tests:

```bash
node --test buddy-ai/tests/*.test.mjs
```

`tests/live-rehearsal.js` practises chat, places, voice and camera against a **pretend** OpenAI. With a real key on 22 Dec 2026, 10 typed questions, 25 Explore and game questions, 2 photos of drawn objects and photos of a real paper cup worked. Slow Wi-Fi makes answers slow. **Real voice, a real selfie and OpenAI's safety check have not been tested yet.** Check: real objects in bad light, faces, children's voices and Singlish, and a noisy room.
