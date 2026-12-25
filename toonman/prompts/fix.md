The strict reviewer looked at the full preview of story `{id}` and did not pass it. Fix it in `code/src/videos/{id}_{L}/` (rules in `BUILD_RULES.md`; quality bar in `QUALITY_BAR.md`; story in `story.json`). Reviewer's frames are in `review/` with the second stamped on each: hook.jpg and sheet1.jpg, sheet2.jpg, ... Look at them first (there are none yet when the fault is that the story's words changed).

{faults}

Fix the cause of every fault, then raise the lowest scores with real work (richer set, better light, clearer action, stronger faces), not with small number changes. Render the fixed moments with `bash tools/shots.sh`, look at them, run `python ../toonman/build.py check {id}` until it prints ALL CHECKS PASS. Break nothing that already works. Finish with one line: what you changed.
