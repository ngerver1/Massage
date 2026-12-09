# Pain Map

Phone-first web app: tap where it hurts, and front and back body diagrams light up the 2–4 muscles most likely to be referring pain there, each with a self-massage cue and a stretch. Personal use on an Android phone, hosted on GitHub Pages at `https://ngerver1.github.io/Massage/`.

Read `SPEC.md` (what to build, including the decisions table at the top) and `PLAN.md` (milestones, what's done, what's next) before starting work.

## Accuracy rules

The biggest risk in this app is plausible but wrong content, not code. A made-up referral pattern looks exactly like a real one.

1. Never write muscle, referral or technique content from your own knowledge into the data files. Draft every entry from a page you have actually read in this session, and cite that page in the entry's `sources`.
2. Any named, linkable source counts. Prefer Travell & Simons, *The Trigger Point Therapy Workbook* by Clair Davies, PainScience.com and peer-reviewed papers; physio or hospital sites are fine for stretches. If you can't read a source for an entry, leave the entry out and say so in the PR. Never fill the gap from memory.
3. Write in your own words. No copied paragraphs or traced diagrams.
4. Every target card ends with the same one-line note: "Suggestions to try, not a diagnosis."
5. Keep the "gentle only" flag on muscles near the carotid artery, nerves or reached through the abdomen (scalenes, sternocleidomastoid, iliopsoas, and any others a source flags).

## Commands

- `npm run dev`: dev server
- `npm test`: Vitest, run once
- `npm run build`: type-check and production build into `dist/`
- `npm run preview`: serve the production build at `/Massage/`

## Conventions

- Body art lives in `src/body/`. Both bodies share one viewBox (`0 0 200 520`) and one silhouette (`Silhouette.tsx`). Each tap zone is a `<Zone>` whose `id` is listed in `src/body/zones.ts`; style and look up zones by id, never by position.
- Zone ids are unique across both bodies (they render in one document).
- A zone can have a larger invisible hit shape than its drawn shape, so small areas are easy to tap. Hit shapes of different zones must not overlap.
- Highlight layers (muscle paths, from milestone 3) sit above the tap zones with `pointer-events: none`.
- Plain CSS with variables in `src/styles.css`. No UI framework.
- Australian spelling in all user-facing text.

## Git and deploy

- Work on the session's branch, then open a pull request into `main` at the end of each milestone. Never push to `main` directly.
- Merging to `main` runs `.github/workflows/deploy.yml`, which tests, builds and deploys to GitHub Pages. Pull requests run the same tests and build without deploying.
- Vite `base` is `/Massage/` (case-sensitive, matches the repo name).
