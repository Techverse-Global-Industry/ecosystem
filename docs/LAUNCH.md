# Launch tracker

The single list of what stands between the code and a live launch. Updated 2026-12-14. Steps run from **easiest to hardest**. Tick a row when it's done and note the date.

**Owner:** _you_ = needs your account, money or decision; _me_ = code or setup I do once yours is done.

## Already done

| What                                   | When       | Notes                                                                                                       |
| -------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- |
| All Phase 1 features (Checkpoints 1–7) | 2026-12-09 | Spec §42 status: `docs/ACCEPTANCE.md`                                                                       |
| Your launch answers built              | 2026-12-13 | Team pages, first-admin script, English/French everywhere, multi-month rent, naira payments, Google sign-in |
| Code on GitHub                         | 2026-12-14 | `Techverse-Global-Industry/ecosystem`, `main`. CI and Dependabot run there.                                 |
| Google sign-in keys                    | 2026-12-14 | Set locally. Production redirect URLs still to add (step 6)                                                 |
| Password-reset email (Gmail)           | 2026-12-14 | Gmail app password set locally (D-073)                                                                      |
| File storage code for Cloudflare R2    | 2026-12-14 | Tested live against the `techverse-staging` bucket (D-074)                                                  |
| Database host: Neon (free, Frankfurt)  | 2026-12-14 | `production` and `staging` branches; production is migrated (65 tables) (D-075)                             |
| Nightly backup + restore test          | 2026-12-14 | `db-backup.yml`: production copied to R2 and restored into staging in 2 min 16 s, all 65 tables back        |

## Still to do, easiest first

| #   | Step                                       | Owner    | Blocks launch?   | Status / notes                                                                                                                                                              |
| --- | ------------------------------------------ | -------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Fix the red CI on `main`                   | me       | yes              | A formatting warning plus a typecheck race (Prisma client regenerated mid-check). Fixed 2026-12-14.                                                                         |
| 2   | Tidy the 10 Dependabot PRs                 | me + you | no               | Major-version bumps (TypeScript 6, ESLint 10, Vitest 5, Motion 15, …). Close them for launch; upgrade after. `@types/node` 26 fails CI.                                     |
| 3   | Production file bucket                     | you      | yes              | Create a private `techverse-files` bucket and a key limited to it (only staging is tested). Put the four `R2_*` values in each Vercel project.                              |
| 4   | Error tracking (Sentry free plan)          | you, me  | recommended      | You sign up and set the DSN; I wire it into the three apps and the worker (D-060). Until then, errors are JSON lines in the logs.                                           |
| 5   | Vercel: three projects                     | you, me  | yes              | Root `apps/<app>`, settings and env vars in `infra/DEPLOY.md`. One login role per app on Neon (`infra/db/README.md`). Free `*.vercel.app` addresses work until the domain.  |
| 6   | Google sign-in for the live addresses      | you      | no               | Add `<live URL>/api/auth/callback/google` for TechVerse and TG Housing in Google Cloud, and put the keys in those two Vercel projects. Without it, the Google button hides. |
| 7   | Worker host                                | you, me  | yes              | Railway, Render or Fly, one small always-on instance. Runs payment syncing, reminders and the naira rate. Without it, payments never reach TG Management.                   |
| 8   | First deploy + first admin                 | me       | yes              | Deploy the three apps and the worker, then run the bootstrap on production. It prints Captaink's set-password link.                                                         |
| 9   | Admins set up                              | you      | yes              | Captaink signs in, turns on 2FA, sets the naira rate, adds the other admins and housing staff from the Team pages.                                                          |
| 10  | Real content                               | you      | yes              | Listings with photos, marketplace projects and files, categories, About text. Existing tenants scan their room's QR code; an admin approves them with their next rent date. |
| 11  | Checks on the live site                    | you, me  | yes              | Install on an Android phone over mobile data; two admins verify each other's test payments (one in naira); I run Lighthouse against the targets.                            |
| 12  | Domain `techverseglobal.com`               | you, me  | no (soft launch) | Buy it, point it at Vercel. Then email moves from Gmail to `no-reply@techverseglobal.com` (Resend or Postmark: a settings change) and Google gets the new URLs.             |
| 13  | Listing video (Cloudflare Stream or Bunny) | you, me  | no               | Listings work with photos. Paid; I add upload from the admin screen once approved (D-045).                                                                                  |
| 14  | Real point-in-time recovery                | you      | no               | Neon's free plan rewinds only 6 hours; the nightly copy covers the rest. Move to a paid plan once there's revenue (D-075).                                                  |
| 15  | Benin legal review                         | you      | yes              | A lawyer confirms what the APDP (data protection) requires for tenant and payment data; privacy policy, terms of use, marketplace terms. I add the texts in both languages. |

**Fastest path:** steps 1–3 today, then 5, 7 and 8 together (they unlock the deploy), then 9–11. The domain, video and paid recovery can follow a soft launch on the Vercel addresses. Legal can start in parallel now because it takes longest.

## Not blocking, decided later

- PDF receipts and report exports are English only (D-068 ⚑).
- Naira rate is set by admins, not a live feed (D-071 ⚑).
- SMS reminders, automated payments (FedaPay) and the rest of Phase 2 wait for Phase 1 sign-off.
