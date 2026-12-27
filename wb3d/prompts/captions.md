Split the spoken words of a Hindi Short into subtitle moments. Story: `story.json` (field `hi.lines`). Write `captions.json`: a JSON list, one entry per moment, in the order of the voice: ["words above", "KEY", "words below", "symbol", 0 or 1].
- Every spoken word appears exactly once, in order, spelled exactly as in the lines (drop only । , . …). words above + KEY + words below = the spoken words of that moment.
- A moment has 2 to 7 words and never crosses a full stop. KEY is the one word (two at most) that carries the meaning: a thing, an action, a number, a feeling. Never का, की, पर, आपने, था.
- 0 to 5 words above, 0 to 3 below; put ~ around one word below that deserves a small lime accent: "हो ~गया~".
- symbol, one of: {icons}. Take the one that fits the KEY; no neighbour twice.
- last number: alternate 0 and 1 (key left, key right).
Write only that file. Finish with: done.
