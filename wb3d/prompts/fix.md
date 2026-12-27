A strict reviewer looked at the small preview of the film `{id}` and did not pass it. The rules are in BUILD_RULES.md and QUALITY_BAR.md, the story in story.json, the word times in beats.json. The reviewer's sheets are in `review/` (sheet1.jpg, sheet2.jpg, ...; the frame number stands under each picture): open them first with Read.

{faults}

Fix the cause of every fault in `3D-leg/blender/s_{id}_*.py`, `3D-leg/films/{id}.json` or `3D-leg/sound/{id}*.json`, then raise the weakest score with real work: clearer action, bigger subject, richer place, better light, stronger faces. Look at every changed moment with `bash look.sh` and Read. Run `python ../wb3d/make.py check {id}` until it prints ALL CHECKS PASS. Break nothing that already works. Finish with one line: what you changed.
