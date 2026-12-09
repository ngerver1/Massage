# Pain Map: build plan

Each milestone is one Claude Code session that ends in a pull request into `main`. Merging the PR deploys to `https://ngerver1.github.io/Massage/`. Start each session with: "Read SPEC.md, CLAUDE.md and PLAN.md. Build milestone N only." Tick the status line at the end of each milestone.

## One-off setup (Nick)

- [ ] GitHub → repo Settings → Pages → Build and deployment → Source: **GitHub Actions**. Claude's session can't change this setting. Until it's set, the deploy job fails.

## Milestone 1: Skeleton and deploy

Status: built and tested; PR open. Merge it after the Pages setting above is on.

- Vite 8 + React 19 + TypeScript scaffold, `base: '/Massage/'`.
- `src/body/Silhouette.tsx`: one original stylised figure built from rounded shapes, shared by both views (viewBox `0 0 200 520`).
- `src/body/BodyFront.tsx` and `BodyBack.tsx`: tap zones for all 10 areas, 12 zones in total (outer hip has a front and a back zone; heel and arch has a heel zone and a sole-inset zone).
- `src/body/zones.ts`: the single list of zone ids, each with its area id and label.
- `src/body/Zone.tsx`: drawn shape plus optional larger invisible hit shape; `role="button"`, `aria-label`, keyboard (Enter/Space).
- Side-by-side layout at about 60% of screen height, with a status line that shows the tapped zone id and area (also logged to the console).
- Vitest: every zone in `zones.ts` renders exactly once with an aria-label; every area has at least one zone.
- `.github/workflows/deploy.yml`: test and build on PRs and pushes; deploy to Pages on pushes to `main`.

Done when: merged, the Pages URL shows both bodies, and tapping each area shows its zone id.

## Milestone 2: Data and first three areas

Status: not started.

1. `src/data/schema.ts`: Zod schemas for `Region` and `Muscle` as in SPEC.md (no `verified` field), with types from `z.infer`.
2. `scripts/validate-data.ts` (run with `tsx`), wired into `npm run build` before `vite build`. It fails on:
   - any muscle, or any region that has targets, with no `sources`; or a source without a title or an `https` URL;
   - a target `muscleId` that doesn't exist, duplicate ranks, ranks that skip (must be 1..n), or a region with targets that has fewer than 2 or more than 4;
   - a region `svgZoneIds` entry not in `zones.ts`, or a zone in `zones.ts` claimed by two regions;
   - duplicate ids.
3. Vitest tests over the same checks, plus one test that feeds in a bad fixture and expects failure (proves the build would fail on a missing source).
4. `regions.json`: all 10 regions with labels and zone ids. Only lower back, between the shoulder blades and back of neck get targets in this milestone; the other seven have empty targets and show as "Coming soon" (SPEC D8). Ranking follows the SPEC table.
5. `muscles.json`: the 11 muscles those three areas need: quadratus lumborum, gluteus medius, iliopsoas, lumbar erector spinae, scalenes, rhomboids, thoracic erector spinae, levator scapulae, suboccipitals, upper trapezius, splenius cervicis. Draft each one from a page read in the session (Accuracy rules), in your own words.
6. Source access: this cloud environment's network blocks painscience.com, PMC, Massage Today and FPnotebook. Read sources through the web-fetch tool first. If that returns too little to draft from, ask Nick to approve adding those exact hosts to the environment.
7. Muscle highlight zone ids are added to `muscles.json` now but drawn in milestone 3. The validator only checks they are non-empty until then.

Done when: `npm run build` fails on a missing source or bad reference, passes on the real data, and the PR lists every source used per muscle.

## Milestone 3: Highlight and cards

Status: not started.

1. Draw muscle highlight paths for the 11 milestone-2 muscles in `BodyFront`/`BodyBack` (original shapes, simplified, sitting under the right zone), and extend the zone test to cover muscle `svgZoneIds`.
2. State: `selectedRegionId` and `selectedMuscleId`, kept in the URL hash (`#/area/lower-back/muscle/quadratus-lumborum`) so Android back steps out of a card, then out of an area.
3. Body states per the SPEC table: idle, area tapped (red tint plus dashed red outline, targets accent fill with solid outline and rank number badges 1–4, everything else dimmed), target selected (pulse, disabled under `prefers-reduced-motion`).
4. `TargetSheet.tsx`: bottom sheet listing targets by rank (plain name, then Latin name). "Coming soon" for areas with no targets.
5. `MuscleCard.tsx`: find it, massage (tool and duration), stretch (hold), gentle-only warning; stretch shown before massage when `gentleOnly`; ends with "Suggestions to try, not a diagnosis."
6. Vitest for the state logic: selecting an area, selecting a target, clearing, hash round-trip.
7. Screenshot check at 360×780 and 412×915.

Done when: on the deployed site, tapping lower back lights up quadratus lumborum and iliopsoas at the same time on opposite bodies, and each target opens its card.

## Milestone 4: Remaining seven areas

Status: not started.

1. Draft the remaining 19 muscles from sources, as in milestone 2: sternocleidomastoid, temporalis, infraspinatus, pectoralis major, anterior deltoid, mobile wad, extensor digitorum, supinator, gluteus maximus, piriformis, gluteus minimus, tensor fasciae latae, vastus lateralis, rectus femoris, vastus medialis, adductor longus, soleus, abductor hallucis, quadratus plantae.
2. Anterior deltoid, supinator and quadratus plantae need a source for their link to the area (SPEC D9). If none can be found, drop them from that area and note it in the PR.
3. Fill targets for all 10 regions and draw the remaining muscle highlight paths, including the sole inset for the two foot muscles.

Done when: no area shows "Coming soon", and every entry cites a source.

## Milestone 5: PWA and polish

Status: not started.

1. `vite-plugin-pwa`: manifest (name, icons at 192 and 512, `display: standalone`, `start_url` and `scope` `/Massage/`), precache all assets, auto-update.
2. "Pick area from a list" button and list view; the full flow works without touching the body.
3. Accessibility pass: aria-labels on every zone and muscle path, focus order, visible focus rings, colour-blind check of red vs accent (outline styles differ, not just colour).
4. Check in Playwright with the network offline after first load; Nick checks the install and airplane mode on his phone.

Done when: it installs to the Android home screen and works in airplane mode, and the list path works end to end.
