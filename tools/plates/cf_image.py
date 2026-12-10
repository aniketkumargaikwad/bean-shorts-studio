"""Generate background plates with Cloudflare Workers AI (free tier: 10,000 neurons a day).

  python tools/plates/cf_image.py <plates.json> <out_dir> [--only id,id] [--model klein|schnell]

plates.json: {"style": "<shared style suffix>", "plates": [{"id": "gallery", "prompt": "...", "w": 768, "h": 1344, "seed": 7}]}
Existing files are skipped, so re-running only fills the gaps. FLUX.2 klein-4b costs about 26 neurons
per 512x512 output tile (a 768x1344 plate is ~105 neurons), so roughly 90 plates fit in a free day.

Credentials: CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN from the environment, or from the .env file
named by CF_ENV_FILE. They are never printed.
"""
import base64, json, os, sys, time, urllib.request, uuid

MODELS = {"klein": "@cf/black-forest-labs/flux-2-klein-4b", "schnell": "@cf/black-forest-labs/flux-1-schnell"}


def creds():
    env = dict(os.environ)
    f = env.get("CF_ENV_FILE")
    if f and os.path.exists(f):
        for l in open(f, encoding="utf-8"):
            if "=" in l and not l.strip().startswith("#"):
                k, v = l.strip().split("=", 1); env.setdefault(k, v.strip().strip('"').strip("'"))
    return env["CLOUDFLARE_ACCOUNT_ID"], env["CLOUDFLARE_API_TOKEN"]


def multipart(fields):
    b = uuid.uuid4().hex
    body = b"".join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    return body + f"--{b}--\r\n".encode(), f"multipart/form-data; boundary={b}"


def generate(prompt, w, h, seed, model="klein"):
    acc, tok = creds()
    url = f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{MODELS[model]}"
    if model == "klein":
        body, ctype = multipart({"prompt": prompt, "width": w, "height": h, "seed": seed})
    else:
        body, ctype = json.dumps({"prompt": prompt, "steps": 8, "seed": seed}).encode(), "application/json"
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, data=body, headers={"Authorization": "Bearer " + tok, "Content-Type": ctype})
            d = json.load(urllib.request.urlopen(req, timeout=180))
            return base64.b64decode(d["result"]["image"])
        except urllib.error.HTTPError as e:
            msg = e.read()[:300]
            if e.code in (400, 401, 403): raise SystemExit(f"Workers AI refused ({e.code}): {msg}")
            print("retry", attempt + 1, e.code, msg)
        except Exception as e:
            print("retry", attempt + 1, e)
        time.sleep(5 * (attempt + 1))
    raise SystemExit("Workers AI failed")


def main():
    spec = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]
    only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
    model = sys.argv[sys.argv.index("--model") + 1] if "--model" in sys.argv else "klein"
    os.makedirs(out, exist_ok=True)
    for p in spec["plates"]:
        if only and p["id"] not in only: continue
        dst = os.path.join(out, p["id"] + ".jpg")
        if os.path.exists(dst): continue
        prompt = p["prompt"] + ". " + spec.get("style", "")
        img = generate(prompt, p.get("w", 768), p.get("h", 1344), p.get("seed", 7), model)
        open(dst, "wb").write(img)
        print("plate", p["id"], len(img) // 1024, "KB")


if __name__ == "__main__":
    main()
