# Storyteller script v2 (owner, 21 Dec 2026)

Sources: the owner's "Short-Form Storytelling (Writing Guide)", the reverse-engineered reference Shorts
(`ReversedEngineered/video1`, `Short video references/`: each 1M+ views, 100k+ likes) and the viral video guide.
The script is written for a skilled human storyteller: every line carries its own feeling, pause, push word and
picture. Nothing here is optional.

## 1. The shape (45-60 s, a beat every 5-7 s)

| Part | Length | Job |
|---|---|---|
| **Hook** | 1-2 sentences, spoken in <= 1.5 s for the first clause | Subject + stakes, super simple, super clear. Open on a person doing something odd (references: a man hammering a trough all winter; a man asleep holding steel balls; a man slamming the brakes). Never a year, a definition or "Did you know". |
| **Lock-in** | 2-4 sentences | Make them need the rest: tease the payoff ("...did what the fastest train couldn't"), a rival who mocks, a magic box (an unnamed trick), or double down on the hook. |
| **Body block 1** | 3-5 sentences | One non-obvious insight, shown not told: the rival is confident, the evidence goes against the hero first. |
| **Rehook** | 1 sentence, every 5-7 s of body | A QUESTION aimed at the viewer, with a number or stakes ("So how do you fill 2,000 litres without stopping?"). Resets the 20-25 s attention hourglass. |
| **Body block 2** | 3-5 sentences | The mechanism, through an everyday analogy the viewer has felt ("You see, it's like trailing your hand from a fast boat..."), then the reversal shown in numbers on screen (2.5 t -> 0.0 t, then 2.1 t -> 9.0 t). |
| **(Body block 3)** | optional | A second twist, only if it beats block 2. |
| **Closing** | 1 sentence | The win in one image + a sting line (the rival soaked). Loops back to the first image when possible. |
| **CTA** | 1 short line | The next question in the series, never "like and subscribe". |

Rules: one logic chain (each sentence follows the last or clearly opens a new thought); the simplest words that
carry the meaning; no side facts; tease the value as early as possible; at least two non-obvious hits.

## 2. Performance marks (every line)

Each line in `script.json` `lines` gets a matching entry in `perform` (same order):

```json
{"emotion": "serious|curious|amazed|mocking|tense|whisper|excited|warm|smug|sad",
 "energy": 1-5, "push": "the ONE word to stress", "pause_after": 0.0-0.8,
 "laugh": false, "face": "determined|proud|laugh|smirk|shock|...", "shot": "what the camera sees",
 "camera": "push-in|pull-back reveal|track|low angle|POV|whip|static is forbidden"}
```

- **Emotion arc**: hook tense/serious (energy 4), lock-in curious with a smile, mockery played as a real laugh,
  the turn whispered (energy 2) and then a burst (energy 5) on the reversal, the sting line smug and warm.
- **Pauses**: 0.3-0.5 s after the hook clause, before every reveal word, and before the rehook question; never two
  long pauses in a row (dead air > 0.8 s fails QA).
- **Push words**: one per line, the word that carries the meaning (a number, the object, the verb of the twist).
  The caption's key word is the same word.
- **Laughs, gasps, sighs**: only where a real narrator would make them, at most one per 10 s.

## 3. Voice delivery (AI Awaaz Clone Pro: v3 Expressive or v2 Studio)

`tts_lines` = `lines` with the marks rendered for the voice:
- emotion as a leading tag `[serious]`, `[whispers]`, `[chuckles]`, `[excited]` (v3/v2 take tags; tags are free),
- `<break time="0.4s"/>` for `pause_after`,
- the push word kept short and placed at the END of its clause (where a storyteller lands stress),
- "…" for a held breath, "!" for the punch, "?" for the real questions.
Measured on 21 Dec 2026: Vikram v3 (Hindi) and Nolan v2 / Vikram v3 (English) gave the widest natural pitch range
without reading tags aloud; QA re-listens to every final mix (Whisper, 85 %+ word match, no stutters).

## 4. Picture follows the words (for the renderer)

- A cut or a clear camera move on every sentence; average shot 2-2.5 s; fast sub-second cuts at the turn.
- The thing a word names appears ON that word; faces change expression on the push word.
- Make the invisible visible: x-ray views, counters with units, an analogy shown as its own little scene.
- Hook frame 1 is a face or mid-action, the camera already moving; the odd thing is revealed by 2 s.
