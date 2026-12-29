"""Asks every free Gemini model of the key one tiny question, all at the same time. Never prints the key."""
import concurrent.futures as cf, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import llm


def one(m):
    t = time.time(); code, d = llm._gemini_http(f"models/{m}:generateContent", {"contents": [{"parts": [{"text": "Reply with the word ok"}]}], "generationConfig": {"maxOutputTokens": 2000}}, 120)
    e = d.get("error") or {}; q = [f"{v.get('quotaId')}={v.get('quotaValue')}" for x in e.get("details") or [] for v in x.get("violations") or []]
    return f"{m}: {code} in {time.time() - t:.0f} s {str(e.get('message', ''))[:140]} {q or ''}"


M = llm.gemini_models(); print(len(M), "models:", ", ".join(M))
with cf.ThreadPoolExecutor(8) as ex: print("\n".join(ex.map(one, M)))
code, d = llm._gemini_http("models?pageSize=1000", timeout=60); print("all text models:", ", ".join(x["name"].split("/")[-1] for x in d.get("models", []) if "generateContent" in x.get("supportedGenerationMethods", []))[:2500])
sys.exit(0 if M else 1)
