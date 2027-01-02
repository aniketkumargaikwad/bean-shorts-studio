# The quality bar for every ToonMan video

Every correction the owner has ever given is a permanent check here. A video that breaks a **hard** rule is not posted.
When the owner gives a new note, add it here the same day; the reviewer (`toonman/gate.py`) and the builder read this file.

## 1. Hook (first 2 seconds)
- H1 hard: frame 1 is already moving and shows a face or an action mid-way. Never a still picture, a logo, an empty set or a fade-in.
- H2 hard: the odd thing the first sentence and the title name is visible and large by 1.0 s (the title and line 1 are about the same thing).
- H3 hard: the voice starts within 0.3 s, natural and sure, like a person telling a friend. Never acted, never like a newsreader.
- H4: something changes on screen at least twice in the first 2 s (expression, camera, object, cut).
- H5: a sound hits in the first 0.3 s.
- H6: the first words are a named person's odd act, the viewer or a danger; never a year, a definition, "did you know" or a greeting.

## 2. Story and script
- S1 hard: every fact matches the sources in the story file. Legends are told as "the story goes".
- S2: one idea; someone wants something, someone doubts it, one surprising mechanism seen from the inside, a funny payoff.
- S3: the storyteller asks the viewer something once, twice at most. No side facts.
- S6: the reason starts by the middle of the film. Viewers left the matka video at 30 s, where its set-up ended (24 Dec 2026).
- S7: one short beat proves it is real (a test, a cut-away, a source). A viewer asked "Is it even real?".
- S8: the last seconds hold a new surprise or joke, and the last line runs into the first, so the film loops.
- S9 hard: one storyteller tells everything in the third person (owner, 25 Dec 2026). No character speaks, no quote marks, no I or we, no loose shouts;
  one voice reads it all, so a character's words sound like a second person cutting in. The lines follow on from each other like one told story.
- S10 hard: the people have names from the first line, an easy pair that rhymes or belongs together (रमेश और सुरेश, करण और अर्जुन, Tim and Jim). Never
  "इसने...", "He..." or "This man..." for someone who has no name yet. True stories keep the real names.
  Stories from `order` 18 on always have Jake and Blake (English) or रमेश और सुरेश (Hindi), with the same hair, face and main colour in every film (owner, 2 Jan 2027).
- S12: in every second story (`"side": true`) the line before the last asks the viewer who was right (owner, 2 Jan 2027).
- S11: English gets subjects known worldwide, Hindi gets subjects from Indian life (owner, 25 Dec 2026).
- S4 hard: the whole story is told, with an ending. Hindi about 30 to 48 s, English 30 to 68 s (new English stories about 60 s; owner, 2 Jan 2027). Never only the opening.
- S5 hard: Hindi is everyday spoken Hindi, never textbook Hindi, and every word people say in English is written in English letters in the
  script and the subtitles: train, soldier, war, pen, signal (never ट्रेन, सोल्जर). The voice then says it like a person does. The word itself is the everyday one too: school, never पाठशाला; building, never इमारत (owner, 2 Jan 2027).
  The choice of words is checked before the voice is recorded. In a preview or a finished video it is never a fault, and films recorded before the rule stay as they are.

## 3. Picture and detail
- P1 hard: characters are flat 2D drawings: big white head, thick dark outline, drawn clothes, thin dark limbs. Never 3D dolls.
- P2 hard: the world is a real 3D set with textured surfaces, ground, sky or ceiling, and foreground clutter. Never plain, plastic or empty.
- P3 hard: no broken picture: black or white flashes, missing body parts, floating props, objects through bodies, frozen frames, a spinning camera, smears.
- P4 hard: the picture shows what the words say, at that moment.
- P5: directed light (sun, lamp, fire) with shadows. Never flat, grey or washed out. Night stays readable.
- P6: sharp. No blurry characters, no blurry main object.
- P7: a cut or a real camera move every 3.5 s. At most a third of the shots push in; moves have a reason.
- P8: faces change with the emotion. At least 4 different expressions in the video.
- P9: the subject is not cut off, hidden behind an object or tiny.

## 4. Voice and sound
- A1 hard: the locked voices only: Hindi Bunty V2, English Brian V2, told naturally as in the Onoda video: no emotion tags, laughs, chuckles,
  gasps or forced excitement (owner, 23 Dec 2026).
- A2 hard: every word of the script is heard, none repeated, none covered by effects or music.
- A3: natural pauses. Pauses are never cut shorter and speech is never sped up.
- A4: an effect on the exact moment of the action; ambience that fits the place under the whole video; soft music.
- A5 hard: -14 LUFS (within 1.5), true peak under -1 dB (within 0.3).

## 5. Subtitles
- C1 hard: spelling is right and matches the voice; words appear when they are spoken.
- C2 hard: always in the same place, about 70 % from the top, inside x 65-960, never over a face.
- C3: big and readable at arm's length on a phone; one key word stands out.
- C4 hard: Hindi letters are drawn correctly (no broken matras or empty boxes).

## 6. File
- F1 hard: 1080x1920, 30 fps, H.264, yuv420p, BT.709, AAC 48 kHz, faststart.
