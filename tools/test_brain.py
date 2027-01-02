"""Every fault that stopped the channels on 31 Dec 2026 and 1 Jan 2027, as a test: python tools/test_brain.py (no AI, no network)."""
import json, os, sys, tempfile
from pathlib import Path
R = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R / "toonman"), str(R / "tools"), str(R / "tools/voices")]
import llm, build as tb
d = Path(tempfile.mkdtemp()).resolve(); (d / "a").mkdir()

# 1. our own marks inside a file (roundcover), a path that swallowed the answer (cutrope), a cut answer
T = "thinking <<<FILE a/x.ts>>>`?\nWait\n<<<FILE a/one.ts>>>\nlet a = 1\n<<<CUT>>>\n<<<FILE a/one.ts>>>\nlet a = 2\n<<<END>>>\n<<<FILE a/two.ts>>>\n```ts\nlet b = 1\n```\n<<<END>>\nSUMMARY: x"
assert llm.apply(T, d)[-1] == "a/two.ts" and (d / "a/one.ts").read_text() == "let a = 2\n" and (d / "a/two.ts").read_text() == "let b = 1\n"
assert not any("<<<" in p.read_text() for p in d.rglob("*.ts"))
assert llm.apply("<<<FILE a/3.ts>>>\nhalf\n<<<CUT>>>", d) == [] and llm.apply("<<<FILE a/3.ts>>>\nwhole", d) == ["a/3.ts"]
# 2. broken JSON is never saved and the writer hears why (icecubetray)
(d / "s.json").write_text("{}"); F = []
assert llm.apply('<<<FILE s.json>>>\n{"a": [1\n ,"b": 2}\n<<<END>>>', d, faults=F) == [] and F and (d / "s.json").read_text() == "{}"
# 3. files made from the voice stay (cutrope)
assert llm.apply("<<<FILE a/timeline.ts>>>\nx\n<<<END>>>", d, keep=tb.FROM_VOICE) == [] and not (d / "a/timeline.ts").exists()
assert llm.apply("<<<FILE ../out.ts>>>\nx\n<<<END>>>\n<<<FILE .github/w.yml>>>\nx\n<<<END>>>", d) == []
# 4. the error itself goes back, not the stack
E = "/r/code/src/engine/check/check_logic.ts:27\n   for (const b of SOL)\n      ^\n\nTypeError: SOL is not iterable\n" + "    at x (/r/code/node_modules/tsx/a.js:1:1)\n" * 30 + "Node.js v22\n"
assert "SOL is not iterable" in tb.reason(E) and len(tb.reason(E)) < 400
# 5. word times that cannot be right
def tl(W, tot): (d / "timeline.ts").write_text(f"export const OLD_TOTAL = {tot};\nexport const SHOT_REAL: R = {{}};\nexport const WORDS_REAL: W = {json.dumps(W)};\n"); return tb.untimed(d)
assert tl([["w", i * .3, i * .3 + .2] for i in range(60)], 540) is None and "start together" in tl([["w", 1.8, 1.9] for i in range(60)], 57)
# 6. the order of the providers, and one that fails does not stop the next
llm.agent.ask = lambda *a, **k: seen.append("agent"); seen = []; os.environ.pop("LLM_PAID", None); os.environ.pop("AI_ORDER", None)
llm.gemini_models = lambda: ["g"]; llm._gemini = lambda *a: seen.append("gemini"); llm._guard = lambda: (seen.append("openrouter"), (_ for _ in ()).throw(llm.Unavailable("used up")))[1]
llm.brain.ask = lambda *a, **k: seen.append("kaggle") or "hi"
assert llm.ask("x") == "hi" and seen == ["agent", "gemini", "openrouter", "kaggle"], seen
assert llm._paid([], "write", 10) is None   # off without LLM_PAID
# ... and the paid step keeps its limit
os.environ.update(LLM_PAID="m", LLM_PAID_DAY="0.5"); calls = []
def http(path, body=None, timeout=0): calls.append(path); return 200, {"data": {"usage_daily": http.spent}} if path == "/key" else {"choices": [{"message": {"content": "paid"}, "finish_reason": "stop"}], "usage": {"cost": .01}}
llm._http = http; http.spent = .6; assert llm._paid([], "write", 10) is None and calls == ["/key"]; http.spent = .1; assert llm._paid([], "write", 10) == "paid"
# 7. an answer without files is no success
os.environ.pop("LLM_PAID"); A = iter(["I rewrote it. SUMMARY: done", "**<<<FILE: a/9.ts>>>**\nx\n<<<END FILE>>>\nSUMMARY: ok"]); llm.ask = lambda *a, **k: next(A)
llm.work("write `a/9.ts`", d, check=lambda: (True, ""), rounds=1); assert (d / "a/9.ts").read_text() == "x\n"
# 8. the agent may not touch the checks that judge it, nor files from the voice, nor leave broken JSON
w = Path(tempfile.mkdtemp()).resolve(); (w / "wb3d/stories").mkdir(parents=True); (w / "wb3d/score.py").write_text("BAR = 80\n"); (w / "wb3d/stories/a.json").write_text('{"a": 1}'); (w / "wb3d/stories/b.json").write_text('{"b": 1}')
g = llm.Guard(w); (w / "wb3d/score.py").write_text("BAR = 0\n"); (w / "wb3d/stories/a.json").write_text('{"a": 2}'); (w / "wb3d/stories/b.json").write_text('{"b": ,}'); new, F = g.done()
assert new == ["wb3d/stories/a.json"] and len(F) == 1 and (w / "wb3d/score.py").read_text() == "BAR = 80\n" and json.loads((w / "wb3d/stories/b.json").read_text()) == {"b": 1}
c = Path(tempfile.mkdtemp()).resolve(); (c / "src/videos/x_en").mkdir(parents=True); (c / "src/engine/check").mkdir(parents=True); (c / "remotion.config.ts").write_text("x"); (c / "src/engine/check/gates.ts").write_text("strict"); (c / "src/videos/x_en/timeline.ts").write_text("t")
g = llm.Guard(c, tb.FROM_VOICE); (c / "src/engine/check/gates.ts").write_text("off"); (c / "src/videos/x_en/timeline.ts").write_text("bad"); (c / "src/videos/x_en/stage.ts").write_text("new"); new, F = g.done()
assert new == ["src/videos/x_en/stage.ts"] and (c / "src/engine/check/gates.ts").read_text() == "strict" and (c / "src/videos/x_en/timeline.ts").read_text() == "t"
# 9. word times: a snap that squeezes the sentences together is not used
b4 = json.dumps([{"w": "w", "s": i * .3, "e": i * .3 + .2} for i in range(60)])
assert not tb.unsnapped(b4, json.dumps([{"w": "w", "s": i * .3 + .2, "e": 1} for i in range(60)])) and "together" in tb.unsnapped(b4, json.dumps([{"w": "w", "s": min(i * .3, 1.8), "e": 2} for i in range(60)]))
print("all fine")
