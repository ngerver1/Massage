# Pain Map: build plan

Each milestone is one Claude Code session that ends in a pull request into `main`. Merging the PR deploys to `https://ngerver1.github.io/Massage/`. Start each session with: "Read SPEC.md, CLAUDE.md and PLAN.md. Build milestone N only." Update the status line at the end of each milestone.

## Milestone 1: Skeleton and deploy

Status: done (PR #1, merged 9 Dec 2026). Vite + React + TypeScript, Vitest, GitHub Actions deploy to Pages.

## Milestone 1b: Anatomical art and pain points

Status: built; PR open.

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

## Milestone 2: Data and first muscles

Status: done (PR #5, merged 9 Dec 2026). All 11 muscles are filled in from pages read in the session (PainScience, Niel Asher Education, a PMC referral table, a Eur J Pain abstract, Human Kinetics excerpts, MyHealth Alberta and HealthLink BC stretch sheets, Summit Orthopedics, Physitrack); none dropped. `refersTo` strength: a zone is `spillover` only where a source calls it slight, overspill, diffuse, "in some cases" or "can also"; otherwise `main`. `related` lists only links a source states (shared action = synergist; knots that come together or sit in the pain zone = satellite), and only between these 11 muscles. Most medical sites were readable from a local machine (PMC needed a real browser).

1. `src/data/schema.ts`: Zod schema for `Muscle` as in SPEC.md (with `refersTo` and `related`).
2. `scripts/validate-data.ts` (run with `tsx`) before `vite build`. Fails on: a muscle with no sources or a source without a title or `https` URL; a muscle id not in `art.json`; a `refersTo.pointId` not in `points.json`; a `related.muscleId` that doesn't exist; duplicate ids.
3. Vitest: the same checks, plus a bad fixture that must fail.
4. `muscles.json` for the 11 muscles behind lower back, between the shoulder blades and back of neck: quadratus lumborum, gluteus medius, iliopsoas, lumbar erector spinae, scalenes, rhomboids, thoracic erector spinae, levator scapulae, suboccipitals, upper trapezius, splenius cervicis. Every field comes from a page read in the session (Accuracy rules). `refersTo` maps each muscle's published referral pattern onto the named points; `related` lists sourced synergists and satellite trigger points.
5. Source access: this environment blocks most medical sites, and the web-fetch tool cannot reach them either. Web search works. Ask Nick before relying on search snippets alone; if a source can't be read, leave the entry out.

Done when: the build fails on a bad reference or missing source and passes on the real data.

## Milestone 3: Highlights and cards

Status: built; PR open.

- `src/data/ranking.ts`: a tapped point ranks every muscle whose `refersTo` includes it, main before spillover, then muscles.json order (which follows the SPEC table); up to four. Replaces the interim `areas.ts` (deleted).
- `src/components/MuscleCard.tsx`: plain name, find it, massage (tool, duration), stretch (hold), gentle-only warning with the stretch shown first, "Also check" related muscles (dashed outline on the body, tappable), sources, and "Suggestions to try, not a diagnosis."
- URL hash holds the selection (`#/point/<id>/muscle/<id>`); Android back closes the card, then clears the point. Closing a card opened from a shared link stays in the app.
- Muscles tab opens a card for muscles with data; the rest are greyed and only show their shape.
- Coverage today: every point one of the 11 muscles refers to; the rest say "Not covered yet".
- Source note: levator scapulae and splenius cervicis also cite a Morningside Acupuncture (NYC clinic) blog on a Squarespace domain. It is named, so it meets the rules, but it is the weakest source; replace it in milestone 4 if a stronger one covers the same claims.

## Milestone 4: Regions replace points (cloud)

Status: next. Runs in the cloud: it needs the art pipeline here, and the source pages already cited in `muscles.json`. Read SPEC D18–D24 first.

1. **Regions (D18, D24).** Replace `scripts/art/pain_points.py` with a region builder: about 40–50 named, bilateral, non-overlapping shaded areas anchored to bone landmarks, including "Outer knee" (lateral femoral condyle / fibular head area). Output `src/body/regions.json` (`id`, `label`, `group`, `view`, `shape` as SVG path data). Check them on the art at 2× before using them.
2. **App.** Tapping anywhere inside a region selects it (tint red, both sides); the list groups regions by body area. Remove `points.json` and the point markers.
3. **Remap the 11 muscles.** Change `refersTo.pointId` to `regionId`, mapping each muscle's published pattern onto regions; check every mapping against the muscle's own cited sources. If a cited page doesn't support a mapping, drop it and note it in the PR.
4. **New links (D20).** Add `pullsOn` and `worksWith` to the schema and validator. Replace `related` with `worksWith`. Fill them only where a cited source supports them; anything needing new sources waits for milestone 5 or 6. Label "works with" as "worth checking" in the UI.
5. **Ranking (D21).** Implement the physio order (history first is wired in milestone 5): main referrers and "pulls on" → spillover → "works with" neighbours of those suspects, moved up when several suspects share them. Usually 2–5.
6. **Tests.** Regions don't overlap and stay inside the body; every region id referenced exists; ranking order; hash round-trip with region ids.

## Milestone 5: Press test and history (local)

Status: not started. Run as a local session (needs medical sites).

1. `pressTest` for each muscle (D22), from sources; the card opens with it: "Press here ~10 s. Does it bring on your familiar pain?" Yes → treat; no → next suspect; not sure → treat gently.
2. `src/data/history.ts` (D23): "This helped" / "Didn't help" on every card, stored in local storage only; helped muscles rank first for that region, labelled "Helped you before".
3. Card order per SPEC: name → press test → find it → massage → stretch → works with → this helped / didn't help → sources → note.

## Milestone 6: Remaining 19 muscles (local)

Status: not started. Hip and thigh first (tensor fasciae latae, quadriceps, gluteus minimus), then the rest, with `refersTo`, `pullsOn`, `worksWith`, `pressTest` and sources, as in milestone 2. Anterior deltoid, supinator and quadratus plantae need a source for their referral (SPEC D9); drop them if none is found. Replace the Morningside Acupuncture source if a stronger one covers the same claims.

## Milestone 7: Installable, offline, polish

Status: not started. `vite-plugin-pwa` (manifest, icons, precache of the body images), offline check in Playwright, Nick checks the install and airplane mode on his phone; tidy the art's rough edges.
