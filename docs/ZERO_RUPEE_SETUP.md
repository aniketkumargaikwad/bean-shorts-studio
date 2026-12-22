# ₹0 setup: posting and 3D rendering (22 Dec 2026)

GitHub account: **aniketkumargaikwad**. Rules checked on GitHub's and Modal's own pages on 22 Dec 2026.

## What broke

| | |
|---|---|
| Symptom | Since 21 Dec 15:54 UTC every hourly posting run fails. Nothing posts. 14 YouTube and 18 Instagram items are waiting in the queue; none are lost |
| Cause | `YTAutomation` is a **private** repo. Private repos share one monthly free allowance per account, and it is used up |
| Not the cause | The 3D renders. They run in `bean-shorts-studio`, which is **public**, and public repos don't use the allowance |

## Can we use several GitHub accounts?

**No.** GitHub's terms allow one free personal account per person, plus at most one free "machine account" used only for
automation. More than that breaks the terms, and a ban could take down the account that holds both repos and all posting.
We don't need them: standard machines in a public repo have no monthly limit.

## The plan

| Job | Where it runs | Cost | Trade-off |
|---|---|---|---|
| Hourly posting, dashboard approve/reject | `bean-shorts-studio` (public), reading the private repo with a key | ₹0 | Logs in a public repo are readable by anyone, so ours are encrypted. Tokens sit in that repo's GitHub secrets, which nobody can read back |
| 3D hook + payoff, about 3 Shorts a day | Modal, $30 free every month | ₹0 with the limits below | Needs a card on file. Speed on Modal is an estimate until the first test |
| 3D overflow | Free GitHub machines | ₹0 | Slow (about 1.7 h per Short) |

**The real risk:** GitHub's terms say Actions must relate to the repo's own project and must not put a "disproportionate"
load on their servers. A few renders are reasonable. Six 3D Shorts every day on GitHub alone (about 200 CPU-hours a day)
is not, so Modal does the main work and GitHub only takes overflow. The two also share 20 job slots, so renders now use 17
and posting never waits.

If you say no to moving posting: it restarts when the allowance resets at your next billing cycle. The date is on
<https://github.com/settings/billing>. Runs would then have to be about every 2 hours to be sure of lasting the month.

## Part A: posting (nothing for you to click, only a yes)

After your yes I will:
1. Create a key that can read and write **only** `YTAutomation`, and store it as `YTA_DEPLOY_KEY` in `bean-shorts-studio`.
2. Copy `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKENS` and `IG_TOKENS` from `YTAutomation\secrets\` into
   `bean-shorts-studio`'s GitHub secrets. `RCLONE_CONF` is already there. Values are never printed.
3. Add a random `POST_LOG_KEY` for the encrypted logs, with a copy in this project's `.env`.
4. Turn on the workflow (`.github/workflows/post.yml`) and point the Cloudflare Worker at it.
5. Watch one real run, and check that the state was saved and nothing posted twice.

To undo it: point the Worker back, delete the key from `YTAutomation` and the secrets from `bean-shorts-studio`.

## Part B: Modal (about 10 minutes, only you can do this)

It needs your sign-up, your card and a secret token, so I can't do it for you. I read the setting names in Modal's docs
but haven't seen the screens, so a button may be worded slightly differently.

1. Open <https://modal.com> and sign up with **Continue with GitHub**, using **aniketkumargaikwad**. Stay on **Starter** ($0 a month).
2. In **Settings → Usage & Billing**, click **Manage payment details** and add your card. Modal requires one on file.
3. In the same section set both limits **before anything runs**:

   | Setting | Value | Why |
   |---|---|---|
   | Spend limit (what you pay after free credit) | **$0** | This is what keeps it at ₹0 |
   | Workspace budget (total usage) | **$30** | Stops at the free credit |

   If it won't accept $0, stop there and tell me. Don't run anything.
4. In **Settings → API Tokens**, create a token named `bean-render`. It shows a token ID (`ak-…`) and a secret (`as-…`) once.
5. Open <https://github.com/aniketkumargaikwad/bean-shorts-studio/settings/secrets/actions>, click **New repository secret**,
   and add these two. Never paste them in chat.

   | Name | Secret |
   |---|---|
   | `MODAL_TOKEN_ID` | the `ak-…` value |
   | `MODAL_TOKEN_SECRET` | the `as-…` value |
6. Tell me "Modal is ready". I then build the Modal render, test it on a few frames, and replace the estimates in
   `RENDER_OPTIONS.md` with measured numbers.

Sources: [GitHub terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service),
[Actions terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features),
[Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions),
[Modal pricing](https://modal.com/pricing), [Modal budgets](https://modal.com/docs/guide/budgets),
[Modal billing](https://modal.com/docs/guide/billing).
