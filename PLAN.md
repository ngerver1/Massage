# Pain Map: build plan

Each milestone is one Claude Code session that ends in a pull request into `main`. Merging the PR deploys to `https://ngerver1.github.io/Massage/`. Start each session with: "Read SPEC.md, CLAUDE.md and PLAN.md. Build milestone N only." Update the status line at the end of each milestone.

## Milestone 1: Skeleton and deploy

Status: done (PR #1, merged 9 Dec 2026). Vite + React + TypeScript, Vitest, GitHub Actions deploy to Pages.

## Milestone 1b: Anatomical art and pain points

Status: done (PR #2, merged 9 Dec 2026).

- Art pipeline in `scripts/art/` (Python, numpy + Pillow; `export_assets.py` also needs scikit-image):
  1. `bp3d_render.py`: renders the BodyParts3D skin front, back and sole; fills the eye sockets; smooths the groin.
  2. `shade_body.py`: soft-lit illustration style with a silhouette outline.
  3. `project_muscles.py`: projects each muscle in `muscle_parts.json` onto its view; quadratus lumborum and temporalis are built from bone landmarks.
  4. `check_attachments.py`: confirms each muscle reaches its origin and insertion bones (28/28 pass).
  5. `pain_points.py`: 54 named pain points anchored to bone landmarks, written to `src/body/points.json`.
  6. `export_assets.py`: WebP images to `public/body/`, traced muscle outlines to `src/body/art.json`.
- Inputs (not committed): `npm pack @dagno/anatomy-model@0.1.2` (BodyParts3D, CC BY 4.0). Rerun the scripts in order after changing them; commit the outputs.
- App: `BodyMap` (front + back + soles inset, pinch zoom, double-tap reset), `BodyView` (image, highlighted muscles, point markers, nearest-point tapping), bottom panel with the grouped point list and a Muscles tab that highlights each muscle's shape.
- Tests: 30 muscles with outlines, 50+ unique points inside their views, nearest-point tapping, highlights only on the muscle's own view, an accessible button per point.

Known rough edges: the arm and torso edge is soft on the front view; fingers are spread; the soles inset is small without zooming.

## Interim: muscles behind a tapped point

Status: done (PR #3, merged 9 Dec 2026). `src/data/areas.ts` maps 21 of the 54 points to the SPEC's 10 checked areas and their ranked muscles; tapping a point lists them and highlights them with rank badges. Milestone 2 replaces this with each muscle's own `refersTo` list, so every point gets coverage.

## Milestone 2: Data and first muscles

Status: built; PR open. All 11 muscles are filled in from pages read in the session (PainScience, Niel Asher Education, a PMC referral table, a Eur J Pain abstract, Human Kinetics excerpts, MyHealth Alberta and HealthLink BC stretch sheets, Summit Orthopedics, Physitrack); none dropped. `refersTo` strength: a zone is `spillover` only where a source calls it slight, overspill, diffuse, "in some cases" or "can also"; otherwise `main`. `related` lists only links a source states (shared action = synergist; knots that come together or sit in the pain zone = satellite), and only between these 11 muscles. Most medical sites were readable from a local machine (PMC needed a real browser).

1. `src/data/schema.ts`: Zod schema for `Muscle` as in SPEC.md (with `refersTo` and `related`).
2. `scripts/validate-data.ts` (run with `tsx`) before `vite build`. Fails on: a muscle with no sources or a source without a title or `https` URL; a muscle id not in `art.json`; a `refersTo.pointId` not in `points.json`; a `related.muscleId` that doesn't exist; duplicate ids.
3. Vitest: the same checks, plus a bad fixture that must fail.
4. `muscles.json` for the 11 muscles behind lower back, between the shoulder blades and back of neck: quadratus lumborum, gluteus medius, iliopsoas, lumbar erector spinae, scalenes, rhomboids, thoracic erector spinae, levator scapulae, suboccipitals, upper trapezius, splenius cervicis. Every field comes from a page read in the session (Accuracy rules). `refersTo` maps each muscle's published referral pattern onto the named points; `related` lists sourced synergists and satellite trigger points.
5. Read each source page in full in the session and cite it. The SPEC's area table is a starting point, not the source: each muscle's `refersTo` must come from its own referral pattern, mapped onto the named points in `src/body/points.json`. If a source can't be read, leave the entry out.
6. Switch the app from `src/data/areas.ts` to `muscles.json`: a tapped point ranks every muscle whose `refersTo` includes it (main first, up to four). Keep the existing list, badges and highlight behaviour. Delete `areas.ts` once nothing uses it.

Done when: the build fails on a bad reference or missing source and passes on the real data.

## Milestone 3: Highlights and cards

Status: not started.

1. State: `pointId` and `muscleId` in the URL hash (`#/point/lower-back-spine/muscle/quadratus-lumborum`).
2. Tapping a point ranks the muscles whose `refersTo` include it (main first, up to four) and highlights them in their true shapes with rank badges; each list row opens its card.
3. `MuscleCard`: find it, massage (tool and duration), stretch (hold), gentle-only warning with the stretch first, "Also check" related muscles (highlighted in a dashed style), sources, and "Suggestions to try, not a diagnosis."
4. The Muscles tab stays as a way to browse muscles directly.
5. Vitest for ranking and hash round-trip; screenshots at 360×780 and 412×915.

## Milestone 4: Remaining muscles

Status: not started. The other 19 muscles, as in milestone 2. Anterior deltoid, supinator and quadratus plantae need a source for their referral to the original areas (SPEC D9); drop them if none is found.

## Milestone 5: PWA and polish

Status: not started. `vite-plugin-pwa` (manifest, icons, precache of the body images), offline check in Playwright, Nick checks the install and airplane mode on his phone; tidy the art's rough edges.
