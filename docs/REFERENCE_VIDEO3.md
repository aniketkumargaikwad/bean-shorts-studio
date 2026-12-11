# Reference "video 3" (Japan's night movers): what makes it work, and how we match it (11 Dec 2026)

Source: `Reference/video 3.mp4`, 59.5 s, 720x1280, 30 fps. I studied it at 10 fps for the full length and at 30 fps for
the opening and the van sequence. Earlier cut detection on the same file is in `analysis/out/2D_3_*`.

## The most important finding: it is not 2D

Video 3 is a **toon-shaded 3D world** (a Blender/Unity-style cel look):
- Real rooms with depth, a lamp that casts light, and a kotatsu table with oranges on it.
- A van on a night street, an office with filing cabinets, and a city skyline.
- **Doll-like 3D characters with drawn 2D faces.** The bodies are round, the faces are hand-drawn and change, and the limbs are stick-thin.

What you liked about "2D" is the **cartoon look**. What makes it feel premium is the **3D camera moving through a dressed world**.
Our earlier 3D attempts failed for different reasons: we chased realism, the sets were built from primitives, and the camera stayed still.

## Breakdown

**Numbers**
- 41 shots in 59 s: median 1.0 s, longest 4.3 s.
- The camera moves inside almost every shot, so it feels like one continuous ride, not a slideshow.

**1. Camera: never static, always motivated**
- **Open on a prop, then reveal the room.**
  - 0–1.4 s: a macro shot of the "GONE BY MORNING" flyer.
  - The camera pulls back and slides behind a wall pillar, which wipes the frame.
  - It comes out on the room, then pushes slowly in on the character.
- **A push-in on every statement**, and a sudden snap closer on the emotional word ("drowning in debt").
- **Orbits and follows.** The camera tracks the white van, arcs around its back, then tilts down to the movers' feet ("three guys in socks"). It is one move, not a cut.
- **Top-down shots** for actions: packing the room, the phone left on the table with "tracked" rings pulsing.
- **Match cuts on shape or text.** The phone screen reads "2:00", then a vending machine shows "2:00", then the van.
- **Occluder wipes.** The camera passes behind a pillar, a door frame or a character's head to hide the cut, so scene changes feel connected.
- **Depth of field.** Foreground props blur, and the subject is sharp.

**2. Props tell the story, with readable text in the world**
- **The flyer:** "月夜引越センター · GONE BY MORNING".
- **A dismissal notice** with an ID card.
- **The client form:** "WHO WILL COME LOOKING FOR YOU?", with a pen that circles the line live.
- **The missing-person report:** an animated rubber stamp lands "NO CRIME", then "HIS RIGHT".
- **Privacy** is shown as a "PRIVACY LAW" poster, then a padlock and chains wrapping a bankbook.
- **The ATM receipt** counts down to ¥0.
- **The "NO ID NEEDED" sign** gets crossed out. A "HELLO, my name is" tag stays blank, and a missing poster closes the story.
- Every key noun gets its own insert shot. Narration says it, and the screen shows it as an object.

**3. Faces and acting**
- **One expression per beat.**
  - Neutral, then worried with wide eyes and sweat ("drowning in debt").
  - Smug ("make you vanish").
  - The mover's "shh" finger, and the police officer's slow shrug with both arms.
  - A worker grinning with a cash envelope.
  - The mother with streaming tears, then the mother on a payphone.
- **Mouths move only on quoted lines** ("Please, have you seen my son?", "Sorry ma'am, never heard of him").
- **Body animation:** tiptoeing feet, packing, waving and shrugging arms, a head that turns.
- **A recurring cat** is the running gag. It sits next to the van driver at the end.

**4. Light and colour tell the time and the mood**
- **Night** is blue and purple, with a warm lamp inside.
- **Sunrise** is pink and orange (the new life).
- **The office** is a clean green-grey.
- **The flashback** is sepia and grey ("12 years ago").
- Bloom on lamps and screens, and soft shadows everywhere.

**5. Story shape**
- **Hook:** an impossible claim in under 3 s ("In Japan, you can hire movers to make you vanish by morning").
- **Second person:** "you" puts the viewer inside the story.
- **"You see," as a reset**, twice.
- **Escalation:** the van, then socks, then the form, 40 minutes, the phone left behind, a new city, cash jobs.
- **Turn:** the mother asks the police, then the movers.
- **Twist:** the driver vanished the same way 12 years ago. It loops back to the start.

**6. Captions**
- One to two words at a time, small white bold text with a soft shadow, at about 55% of the frame height.
- They are quiet and don't fight the picture.
- Ours are big, with a heavy outline, so they compete with the image.

**7. Sound**

| | Video 3 | Our Mona Lisa (EN) | Our Silkyara (HI) |
|---|---|---|---|
| Overall pace | **2.98 words/s** | 3.66 words/s | 2.6 words/s |
| Speed inside a sentence | ~4.3 words/s | ~4.3 words/s | similar |
| Pause between sentences | **0.3–0.45 s, every time** | almost none (one Edge TTS pass) | 0.3 s (our Hindi joiner) |
| Loudness range (LRA) | **1.9 LU** (very even) | 2.8 LU | 3.5 LU |
| Integrated loudness | −14.1 LUFS | −14.1 | −14.0 |

**Findings**
- The voice is not slower than ours inside a sentence. It feels calm because it **breathes between sentences** and pauses briefly at commas.
- Its tone is a warm, smiling, conversational storyteller, with no announcer energy.
- The music is low and steady. Sound effects come from the objects (van doors, footsteps, phone beeps, the stamp).

**Fix, already tested:** Andrew at +15% with a 0.4 s pause after each sentence. The same three sentences take 12.6 s, against 12.0 s in the reference.
- Samples are in `channels/_shared/voice_samples/hindi_compare/`:
  - `en_andrew_current_+22.mp3`
  - `en_andrew_with_pauses_+15.mp3`
  - `ref_video3_first12s.mp3`

## How we build this look (free, cloud, no laptop)

We already have Remotion, three.js, a CC0 asset pipeline and cloud rendering. What's missing is the toon kit:

| Piece | What it is | Status |
|---|---|---|
| Toon world shading | Cel material (3–4 tone bands) + ink outlines + bloom + depth of field, applied to every mesh | to build |
| Sets | Low-poly CC0 kits (Kenney furniture/city/vehicles, Quaternius, Poly Haven props), re-shaded toon | assets pipeline exists |
| Cast | 3D "bean doll": round body, sphere head with a **drawn face texture** that swaps expression (our 11 Doodle moods), stick limbs with procedural walk / tiptoe / shrug / point / phone / cry / packing | to build (faces exist in `Doodle.tsx`) |
| Camera grammar | Named moves on splines: `revealFromProp`, `pushIn`, `snapIn`, `orbit`, `followThenTilt`, `topDown`, `occluderWipe`, `matchCut`, `rackFocus` | to build |
| Story props | Canvas-texture documents and signs with readable text, an animated pen circle, a rubber stamp, padlock and chains, a receipt countdown | partly exists (signs, stamps) |
| Captions | Quiet 1–2 word style at 55% height | small change |
| Voice | Sentence pauses 0.4 s, comma pauses 0.15 s, rate +15% (EN) | tested, ready to switch |

Rough cloud render time for a toon scene: about 20–40 min a video (toon shading is far cheaper than the realistic look's 1.5–3 h).

## A more natural Hindi voice: options researched

| Option | Naturalness (reported) | Cost | Runs in the cloud autopilot? | Notes |
|---|---|---|---|---|
| **Gemini TTS** (Google AI Studio, "Gemini 3.8 Flash TTS") | Very high. You can direct it with a prompt ("warm, calm storyteller, Hinglish") | **Free tier** (rate-limited; limits shown only in AI Studio). Paid: ~$9 per 1M audio tokens | Yes, with a `GEMINI_API_KEY` secret | Hindi supported (130+ languages). Free-tier text may be used by Google to improve products |
| **Google Cloud TTS, Chirp 3: HD** | High | **1M characters/month free**, then $30 per 1M | Yes (needs a GCP project with billing on, even for the free tier) | About 300 episodes a month for free |
| **Sarvam AI, Bulbul v3** (Indian company) | High for Hindi/Hinglish, Indian accent | ₹30 per 10K characters (about ₹3–4 an episode). Docs mention free starter credits of ₹100–1,000 | Yes (API key) | Built for Indian languages. Paid after the credits |
| **IndicF5** (AI4Bharat, GitHub) | Topped a small Aug 2026 Hindi listening test | Free, MIT licence | Possible on CPU but slow; best on GPU | Clones the voice from a short reference clip. Use only a voice you have rights to (e.g. your own) |
| **Indic Parler-TTS** (AI4Bharat) | Good | Free, Apache-2.0 | CPU-slow | 21 Indian languages, style set by a text description |
| **Maya Veena / Maya 2 Native** | Good (self-reported) | Free, Apache-2.0 | GPU only (3B) | Not practical on GitHub runners |
| **Kokoro Hindi fine-tune** (goonj-82M) | Medium | Free, Apache-2.0 | Fast on CPU | Lower ceiling, community model |
| **Edge multilingual voices** (Andrew/Brian speaking Hindi) | Medium | Free (what we use now) | Yes | Samples in `channels/_shared/voice_samples/hindi_compare/` |
| ✗ XTTS-v2, Meta MMS | n/a | Non-commercial licences | n/a | Not allowed for monetized channels |

**My pick to test first:**
- **Gemini TTS:** free, the most natural, and its style can be directed.
- **Sarvam Bulbul v3:** the best Indian-accent option if Gemini's Hindi sounds foreign.
- **Backup:** IndicF5 as the open-source fallback if we ever outgrow the free tiers.

Sources:
- Google: [Gemini 3.8 Flash TTS model page](https://aistudio.google.com/docs/models/gemini-3.8-flash-tts), [Cloud TTS pricing](https://cloud.google.com/text-to-speech/pricing)
- Sarvam: [pricing docs](https://docs.sarvam.ai/api-reference-docs/getting-started/pricing), [API pricing](https://sarvam.ai/api-pricing)
- Comparisons: [Superteams Hindi TTS benchmark](https://www.superteams.ai/blog/benchmarking-tts-hindi-english-telugu/), [Gramosoft: Indian-language speech models](https://blog.gramosoft.tech/best-speech-models-indian-languages/), [Simplismart: open Indian voice models](https://simplismart.ai/blog/voice-ai-models-indian-languages), [Sonex Labs: open-source Hindi TTS](https://www.sonexlabs.com/blog/best-open-source-hindi-tts), [Hinglish TTS write-up](https://harrrshall.github.io/hinglish-tts/)
- Model cards: [Maya Veena](https://huggingface.co/maya-research/Veena), [goonj-1-82M](https://huggingface.co/BH-Builds/goonj-1-82M)

## vidIQ status

- **Wrong account:** the vidIQ connector is signed in to a Google account that has **no YouTube channels**, so it can't read Bean Explains / Bean Samjhaye analytics.
  - Fix: in vidIQ, sign in with (or connect) the Google account that owns the channels.
- **Budget:** free plan, **150 credits/month** (renews 28 Dec). Channel analytics, outliers and performance curves cost 5 credits per call.
- **Proposed use (about 60 credits a month):**
  1. Retention (stayed-to-watch, % viewed) for the last 25 Shorts.
  2. Traffic sources.
  3. Shorts outliers in our niches, EN and HI.
  4. Keyword and title checks for the next 10 topics.
  5. A competitor watchlist.

## Update 11 Dec: the "Viraj" voice, the ElevenLabs-Clone repo, and what we can legally do

**The voice.** `iWNf11sz1GrUE4ppxTOL` is **"Viraj – Helpful Customer Care Agent"**, a *professional* voice in the ElevenLabs library: a clone of a real person who shares it through ElevenLabs. Free-tier test made with your account: `channels/_shared/voice_samples/hindi_compare/8_elevenlabs_viraj_silkyara_FREE_TEST.mp3` (998 free credits, $0; free-tier audio is not licensed for monetized uploads).

**Cloning it ourselves: no.** Copying Viraj with open-source voice conversion (Seed-VC, IndicF5, XTTS...) would reproduce a real person's voice without his consent and break ElevenLabs' terms. Monetized channels also risk copyright/impersonation strikes. I won't build that.

**The repo `BernieTv/ElevenLabs-Clone`** (205 stars, MIT, active):
- **What it is:** a Next.js + FastAPI web app around three open models:
  - **StyleTTS2:** English only, no Hindi.
  - **Seed-VC:** voice conversion, i.e. cloning from a sample.
  - **Make-An-Audio:** sound effects.
- **What it needs:** a GPU, AWS S3 storage, a login system and a queue.
- **Verdict:** it is not ElevenLabs' technology, it can't do Hindi TTS, and the only "clone" part is Seed-VC, the cloning-without-consent route above. Not useful for us.

**Legal ways to get that sound:**

| Way | Cost | Notes |
|---|---|---|
| Use Viraj through the ElevenLabs API (paid plan) | Starter **$5/mo** (30K credits, commercial licence). Flash v2.5 bills 0.5 credit/char, so ~60 Hindi episodes a month; Multilingual v2 bills 1 credit/char, so ~30. Creator $22/mo = 100K credits | Exactly the voice you liked. Hindi episode ≈ 1,000 characters. Fully cloud-automatable with an `ELEVENLABS_API_KEY` secret |
| Gemini TTS (free tier) | $0, 10 requests/day per model | Warm and natural; one request = one whole episode. Samples `6_gemini_*`, `7_gemini_silkyara_full_Charon.mp3` |
| Your own voice (or a consenting voice actor), cloned | Free with IndicF5 (open, MIT; slow on CPU), or ElevenLabs instant clone on the Starter plan | You record ~1 minute of clean speech; the channel gets a unique voice nobody else can use |
