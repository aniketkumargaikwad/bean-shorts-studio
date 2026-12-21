# Where should the 3D Shorts render? (21 Dec 2026)

## The need

- 2 channels × 3 Shorts a day = **6 Shorts/day**, about 45 s each = 1,350 frames each = **8,100 frames/day**.
- The cheapest sensible plan is **hybrid**: 3D only where it earns attention (the hook plus the payoff, about 15 s of
  each Short, as the reference channels do), and the rest in the existing 2D engine. That makes it
  **450 3D frames per Short, 2,700 per day**: one-third of the cost of all-3D.

## Measured on this exact scene (studio3d/blender/trough_v2.py, 720×1280)

| Machine | Engine | Seconds per frame | One full Short (1,350 frames) | Notes |
|---|---|---|---|---|
| Your laptop, MX250 2 GB | EEVEE, 8 samples | ~12 s | ~4.5 h | The GPU crashed after ~20 frames ("GPU is lost, reboot") |
| Free GitHub runner, 4 CPUs | Cycles, 24 samples | 190–400 s (dusk ~190, storm ~400) | ~100 CPU-hours (~5 h on 20 parallel free jobs) | Works; quality is good |
| Free GitHub runner, 4 CPUs | EEVEE on software OpenGL | over 30 min for 3 frames | not usable | |

The cloud-GPU speeds below are estimates from GPU class (an RTX 4090 is roughly 15–25× an MX250 for EEVEE).
**One paid test hour on the chosen service confirms them before anything is committed.**

## All the options

Prices: USD at ₹86. "GPU-h/day" is for the hybrid plan (2,700 frames/day); all-3D needs 3×.

| # | Option | Cost per hour | GPU-h/day (hybrid) | Cost/month (hybrid) | Cost/month (all-3D) | Speed per Short (hybrid) | Advantages | Disadvantages | Autonomy (runs without you) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Laptop (MX250)** | ₹0 | ~9 h (4.5 h × 2 of the 6) | ₹0 | ₹0 | ~1.5 h | Free, already set up | Can't keep up (6 Shorts = 9 h/day); GPU crashed under load; you said no laptop in production | ❌ needs the laptop on and healthy |
| 2 | **GitHub Actions, free CPU (Cycles)** | ₹0 (public repo) | ~200 CPU-h → ~10 h wall on 20 parallel jobs | **₹0** | ₹0, but all-3D needs ~30 h/day of runners (doesn't fit) | ~1.7 h wall per Short (20 jobs) | Free; already our pipeline; Cycles looks better than EEVEE | Very heavy use (hundreds of CPU-hours a day); GitHub's terms expect Actions to serve the repo's software, so extreme use could be flagged; all-3D won't fit in a day | ✅ full (built: `render3d.yml`) |
| 3 | **Modal** (serverless GPU) | L4 $0.80/h (~₹69); T4 $0.59/h. **$30 free every month** | L4 ~2 h | ₹0 for ~1.1 L4-h/day (about 3 hybrid Shorts/day); all 6: ~$54 − $30 = **~₹2,050** | ~$162 − $30 ≈ ₹11,350 | ~20 min | Free monthly credit; pay per second, nothing when idle; Python SDK called straight from GitHub Actions | Card needed for the account; GPUs can be pre-empted; EEVEE on its headless Linux GPU not yet tested (Cycles on GPU works there) | ✅ full (token in GitHub secrets) |
| 4 | **RunPod** (RTX 4090, community) | ~$0.34/h (~₹29) | 4090 ~1 h | **~₹900** | ~₹2,650 | ~10 min | Cheapest fast GPU; per-second serverless or on-demand pods; official MCP server and API | Prepaid credit ($10 minimum top-up); community hosts vary | ✅ full (API from GitHub Actions) |
| 5 | **Vast.ai** (RTX 4090 marketplace) | $0.20–0.48/h (₹17–41) | ~1 h | ₹520–1,240 | ₹1,550–3,700 | ~10 min | Lowest prices | Hosts vary in reliability; more setup; prepaid | ✅ API/CLI, but flakier |
| 6 | **Kaggle notebooks** (2× T4) | ₹0, ~30 GPU-h/week | T4 ~3.2 h (fits in ~4.3 h/day) | **₹0** | not enough (~10 h/day) | ~30 min | Free and strong (two T4s) | Phone verification; sessions can queue; Kaggle is meant for data science, so heavy video rendering risks the account; EEVEE there untested | ⚠️ possible through the Kaggle API, but brittle |
| 7 | **Higgsfield GPU rent** (already connected) | L40S 71 credits/h, RTX PRO 6000 98 credits/h | L40S ~1 h | 71 credits × 30 = ~2,130 credits (₹ depends on your Higgsfield plan) | ~6,400 credits | ~10 min | Already linked to Claude as an MCP connector; fast cards | Works only from a Claude chat (MCP), not from the cloud pipeline; credit price unclear | ⚠️ only when I run it in a session |
| 8 | **Google Colab free** | ₹0 | — | ₹0 | — | — | Free T4 | Must be driven in a browser; Google ends free sessions that bypass the notebook UI; limits unpublished | ❌ |
| 9 | **Lightning AI** | Free credits are now one-time (~30), no longer monthly | — | test only | — | — | Good for one trial | Runs out | ⚠️ test only |
| 10 | **SheepIt render farm** | ₹0 (pay in points) | — | ₹0 | ₹0 | hours (shared queue) | Free | You earn points by rendering strangers' frames on your laptop; manual web upload; your scene files go to strangers' PCs | ❌ |
| 11 | **Paid render farms** (RebusFarm, GarageFarm) | per GHz-hour | — | several thousand ₹ | much more | fast | Managed | Priced for studios | ✅ but costly |

## Recommendation (no new spend first)

1. **Go hybrid**: 3D for the hook and the payoff only. It cuts every row by two-thirds and matches how the reference
   videos mix 3D with diagrams and counters.
2. **₹0 plan:** render the 3D parts on **Modal's free $30/month** (about 3 hybrid Shorts/day). Anything over that goes
   to the **free GitHub runners** (`render3d.yml`, already built and running this preview).
3. **If you later want all 6 a day without limits:** RunPod 4090 at about **₹900/month** (hybrid) is the cheapest
   reliable paid option, fully automatic.

Sources (prices checked 21 Dec 2026): [Modal pricing](https://modal.com/pricing),
[RunPod 4090](https://www.runpod.io/gpu-models/rtx-4090), [Vast.ai / RunPod comparison](https://www.beam.cloud/blog/nvidia-rtx-4090-pricing),
[Kaggle quota](https://aicreditmart.com/ai-credits-providers/kaggle-free-gpu-tpu-30-hours-week-access-guide-2026/),
[Colab FAQ](https://research.google.com/colaboratory/faq.html), [Lightning AI changes](https://www.usagepricing.com/blueprint/activity/lightning-ai-2026-09-21-gpu-rate-card-reprice),
[SheepIt FAQ](https://www.sheepit-renderfarm.com/faq), [GitHub Actions limits](https://docs.github.com/en/actions/reference/limits),
Higgsfield prices from its own GPU list (read-only call, nothing rented).
