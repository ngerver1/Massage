# Pain Map: spec

Dec 9, 2026 · Nick

Exported from the original spec (PDF). The decisions below were made after it was written, and the sections that follow have been updated to match them.

## Decisions since the original spec (9 Dec 2026)

| # | Change | Why |
|---|---|---|
| D1 | **Front and back bodies are shown side by side, always.** No Front/Back toggle and no auto-flip. | In areas 1, 3 and 4 the top target is on the other side from the pain, so auto-flip would hide the spot you tapped. On a portrait phone the body's size is set by screen height, so each body is as big side by side as a single one would be. |
| D2 | **A small sole-of-foot inset** sits beside the back body's feet. | The arch and the sole muscles (abductor hallucis, quadratus plantae) can't be seen from the front or back. |
| D3 | **No `verified` flag, draft badges or hand-check step.** Every entry still cites at least one source, and the build fails without one. | Nick opted out of a hand-verification workflow. Content is drafted only from cited pages (see Accuracy rules). |
| D4 | **A region can have several tap zones** (`svgZoneIds: string[]`). The `view` fields are dropped. | Outer hip (area 8) is tappable from both views, and heel and arch (area 10) from the back view and the sole inset. With both bodies always visible, `view` no longer drives anything. |
| D5 | **Any named, linkable source counts**: Travell & Simons, the Davies workbook, PainScience.com, peer-reviewed papers, and physio or hospital sites for stretches. | The original check already used FPnotebook, PMC papers, Massage Today and Niel Asher, and trigger point sources rarely cover stretches. |
| D6 | **Hosting path is `/Massage/`** (repo `ngerver1/Massage`). Work lands on `main` through one pull request per milestone; merging deploys. | The repo kept its name. |
| D7 | **"Mobile wad"** (extensor carpi radialis longus and brevis, and brachioradialis) is one muscle entry. | The content table groups them as one candidate. |
| D8 | In production, **an area with no content yet is greyed out** with "Coming soon", not hidden. | Milestones 2 and 3 deploy with only three areas filled in. |
| D9 | If no source can be found for a muscle–area link (anterior deltoid → front of shoulder, supinator → outer elbow, quadratus plantae → heel and arch), **that muscle is dropped from that area** and the drop is noted in the PR. | Every entry needs a source (D3). |
| D10 | **Anatomical detail is wanted.** The original "zones only, no anatomical detail" rule is dropped. | Nick wants to be very specific about where it hurts. |
| D11 | **Muscle-first data model.** Each muscle lists the pain points it refers to (main or spillover); the app works out the candidates for a tapped point. The 10 hand-written area lists are replaced. | Specific points scale without a hand-written list per point. |
| D12 | **~54 named pain points** (`src/body/points.json`), each anchored to a bone landmark (for example "Outer elbow" = lateral epicondyle) and mirrored to both sides. Tapping picks the nearest point. Pinch-to-zoom is on. | Specificity, while keeping two taps. |
| D13 | **Muscle systems.** Each muscle lists related muscles: synergists (share its job, can take the load) and satellite trigger points. Cards show them as "Also check", sourced like everything else. | Massaging one muscle can leave another overloaded. |
| D14 | **Art from BodyParts3D** (© DBCLS, CC BY 4.0, via the `@dagno/anatomy-model` npm package), rendered by `scripts/art/`. The skin is the base illustration; each muscle's true outline is projected onto the same view. Genitals are smoothed out; muscle borders are not drawn until a muscle is highlighted. Supersedes D1's simple silhouette and D2's drawn sole: front and back stay side by side, with a rendered soles inset. | The first two art sources (a stylised mannequin, then the ecorche-body model) were too vague or mislabelled most trunk and neck muscles. |
| D15 | **Every muscle shape is verified**: `scripts/art/check_attachments.py` confirms each muscle reaches its origin and insertion bones (28 of 28 within 12 mm). Quadratus lumborum and temporalis are not in BodyParts3D; they are drawn from their bony attachments and marked as drawn. | The shapes carry the app's accuracy as much as the text does. |
| D16 | **Area list brought forward** from milestone 5: the bottom panel lists every pain point by region, and a Muscles tab shows each muscle's shape for checking. | The list labels the points before you tap. |
| D17 | Logging which targets helped is **later**, not v1. | Nick's call. |

## Overview

Pain Map is a phone-first web app: tap where it hurts, and a body diagram lights up the 2–4 muscles most likely to be referring pain there, each with a self-massage cue and a stretch. It is built in Claude Code and hosted on GitHub Pages, for personal use on an Android phone.

**Goals**

- Answer "I hurt here, what do I work on?" in two taps, with the answer drawn on the body.
- Cover the 10 most common pain areas in v1, every entry taken from a named source.
- Work offline from the home screen.

**Non-goals**

- Diagnosis. The app suggests where to massage; it never says what is wrong.
- Complete trigger point coverage (150+ points). v1 is deliberately small.

The model behind it is myofascial referred pain: a tight spot in one muscle is felt somewhere else. The referral maps are well established clinically, but the underlying trigger point theory is still debated, so the app presents suggestions to try, not answers.

## User flow

Two taps from pain to a massage target:

1. **Tap where it hurts** (or pick from the list).
2. **Highlight 2–4 targets** on both bodies at once.
3. **Open a muscle card**: find it, massage, stretch.

A tap on the body (or a pick from the area list) highlights the ranked targets straight away; tapping one opens its card. A red-flag safety screen before the targets is deferred to v2.

## v1 content: 10 pain areas

Under D11 these area lists become the starting point for each muscle's `refersTo` list rather than the app's data model. v1 ships 10 pain areas with 3–4 candidate muscles each. The lists were checked against published referral patterns (sources below the table). Seven areas held up as drafted or with small changes, and three were corrected. Three muscle–area links still need a better source (see D9).

| # | Pain area | Where it's tapped | Candidate muscles, most likely first | Check result |
|---|---|---|---|---|
| 1 | Temples and forehead (tension headache) | Front | Upper trapezius, sternocleidomastoid, temporalis, suboccipitals | Confirmed |
| 2 | Back of neck and base of skull | Back | Suboccipitals, upper trapezius, splenius cervicis, levator scapulae | Confirmed |
| 3 | Between the shoulder blades | Back | Scalenes, rhomboids, thoracic erector spinae, levator scapulae | Corrected: thoracic erector spinae added; middle trapezius dropped (no source found); serratus posterior superior dropped (refers under the upper shoulder blade rather than between) |
| 4 | Front of shoulder | Front | Infraspinatus, pectoralis major, anterior deltoid | Infraspinatus and pectoralis major confirmed; anterior deltoid needs a source |
| 5 | Outer elbow and forearm | Back | Extensor carpi radialis longus/brevis and brachioradialis ("mobile wad"), extensor digitorum, supinator | Corrected: forearm extensors now ranked first; supinator needs a source |
| 6 | Lower back | Back | Quadratus lumborum, gluteus medius, iliopsoas, lumbar erector spinae | Confirmed |
| 7 | Buttock and sacrum | Back | Gluteus medius, gluteus maximus, quadratus lumborum, piriformis | Confirmed |
| 8 | Outer hip and thigh | Front and back | Gluteus minimus, tensor fasciae latae, vastus lateralis, quadratus lumborum | Corrected: quadratus lumborum added (refers to the outer hip bone) |
| 9 | Front of knee | Front | Rectus femoris, vastus medialis, adductor longus | Confirmed |
| 10 | Heel and arch | Back and sole inset | Soleus, abductor hallucis, quadratus plantae | Soleus and abductor hallucis confirmed; quadratus plantae needs a source |

Sources checked:

- [PainScience trigger points index](https://www.painscience.com/index-trigger-points.php) (areas 2, 3, 5–8, 10)
- Tension headache trigger points (Headache, 2007) and review (Expert Rev Neurother, 2012) (area 1)
- Neck and back trigger point locations (FPnotebook) (areas 2, 7)
- Upper thoracic pain study (Pain Med, 2019) (area 3)
- Infraspinatus study (Ann Rehabil Med, 2017) (area 4)
- Trunk and thigh referral table (PMC) (iliopsoas, quadratus lumborum, adductors)
- Gluteus minimus (Massage Today) and TFL (Massage Today) (area 8)
- Quadriceps (Massage Today) (area 9)
- Soleus (Niel Asher) and Abductor hallucis (BioMed Res Int, 2020) (area 10)

The PDF linked these sources but only the PainScience URL survived the export. Recover the exact URLs when each entry is drafted.

This check covers which muscles go with which area. The massage and stretch text for each muscle still has to be taken from a cited source, entry by entry, as the Accuracy rules require.

Two things the data must capture that the table can't:

- **Source muscles can sit far from the pain.** Scalenes (front of neck) for area 3 and iliopsoas (front of hip) for area 6 are the reason the app is useful. Both bodies are always visible (D1), so the pain and its source show at the same time even when they are on opposite sides.
- **Some targets are unsafe to press hard.** Scalenes and sternocleidomastoid sit near the carotid artery and nerves, and iliopsoas is reached through the abdomen. These get a "gentle only" flag, and their card shows the stretch before the massage cue.

## Data model

Content lives in `src/data/muscles.json`, validated with a Zod schema at build time so a missing source or a bad reference fails the build. Pain points and muscle shapes come from the art pipeline (`src/body/points.json`, `src/body/art.json`), and the validator checks every reference against them.

```ts
type Source = { title: string; url: string };

type Muscle = {
  id: string;            // "quadratus-lumborum"; must exist in art.json
  name: string;          // "Quadratus lumborum"
  plainName: string;     // "Deep muscle beside the lower spine"
  findIt: string;        // one line: how to locate it
  massage: { tool: "fingers" | "ball" | "roller"; cue: string; duration: string };
  stretch: { name: string; cue: string; hold: string };
  gentleOnly: boolean;   // near vessels/nerves: no hard pressure, stretch shown first
  refersTo: { pointId: string; strength: "main" | "spillover" }[]; // pain points it refers to
  related: { muscleId: string; kind: "synergist" | "satellite"; note: string }[];
  sources: Source[];     // at least one; every claim above comes from these
};
```

For a tapped point, the candidates are every muscle whose `refersTo` includes it: main referrers first, then spillover, up to four. `related` drives "Also check" on each card.

## UI and body visual

One screen. Front and back bodies side by side, with the soles inset beside the back body's feet (D14). The art is a rendered image per view; pain points, highlights and tap handling are SVG on top, addressed by id.

**Body states**

| State | Pain point | Muscles | Everything else |
|---|---|---|---|
| Idle | Small faint markers on every point | Hidden | Plain body |
| Point tapped | Red marker, both sides | Candidates drawn in their true shape: accent fill, solid outline, numbered by rank | Unchanged |
| Muscle selected | Red marker | Selected muscle pulses; related muscles shown in a third, dashed style | Unchanged |

**Layout (portrait phone)**

- Top: title.
- Middle: front and back bodies, about 60% of screen height, labelled "Front" and "Back", soles inset bottom right. Pinch to zoom, drag to pan, double-tap to reset.
- Bottom panel: the selected point, then tabs: "Pain points" (every point grouped by region; the full flow works without touching the body) and, from milestone 3, the ranked muscles with their cards.
- The current point and card live in the URL hash, so Android's back gesture closes a card instead of leaving the app.

**Accessibility.** Every point is a labelled button reachable by keyboard; the list path works without the body; highlights differ from pain markers in outline style as well as colour; pulsing respects reduced-motion settings.

**Credits.** BodyParts3D (© The Database Center for Life Science, CC BY 4.0) is credited in the app.

## Tech stack and hosting

Vite + React + TypeScript, a static build deployed to GitHub Pages by a GitHub Actions workflow on every push to `main`. No backend, no accounts, no analytics: all data ships in the bundle.

| Concern | Choice | Why |
|---|---|---|
| Build | Vite, React, TypeScript | Same stack as your other projects; fast static output |
| Body | Inline SVG as React components | Paths are addressable by id for highlight states |
| Data validation | Zod, run in a build-time script | Missing sources or bad muscle ids fail the build |
| Styling | Plain CSS with CSS variables | Small app; no UI framework needed |
| Offline / home screen | `vite-plugin-pwa` (manifest + service worker) | Installs to the Android home screen, works offline |
| Tests | Vitest | Data integrity tests and state logic |
| Hosting | GitHub Pages via Actions | Free; Vite `base` is `/Massage/` |

**Repo structure**

```
src/
  data/muscles.json
  data/schema.ts        # Zod schemas + types
  body/art.json         # generated: view images, traced muscle outlines
  body/points.json      # generated: named pain points, from bone landmarks
  body/BodyView.tsx     # one view: image + highlights + point markers
  body/BodyMap.tsx      # front, back and soles, with pinch zoom
public/body/            # generated: front, back and sole images
scripts/art/            # renders the art from BodyParts3D, checks muscle attachments
  components/TargetSheet.tsx
  components/MuscleCard.tsx
  App.tsx
scripts/validate-data.ts
.github/workflows/deploy.yml
CLAUDE.md               # accuracy rules for Claude Code
SPEC.md                 # this file
PLAN.md                 # build plan and milestone status
```

## Accuracy rules

The biggest risk in this app is plausible but wrong content, not code. A made-up referral pattern looks exactly like a real one, so these rules apply to every entry. They are copied into `CLAUDE.md`.

1. Claude Code never writes muscle, referral or technique content from its own knowledge into the data files. Every entry is drafted from a page Claude Code has actually read, and cites it.
2. Any named, linkable source counts (D5). Prefer Travell & Simons, *The Trigger Point Therapy Workbook* by Clair Davies, PainScience.com and peer-reviewed papers; physio or hospital sites are fine for stretches. If no source can be found, leave the entry out (D9).
3. Text is written in our own words. No copied paragraphs or traced diagrams.
4. Every target card ends with the same one-line note: "Suggestions to try, not a diagnosis."

## Build milestones

Each milestone is a Claude Code session ending in a pull request; merging it deploys.

| # | Milestone | Done when |
|---|---|---|
| 1 | Skeleton and deploy | Done: Vite app live on GitHub Pages from Actions |
| 1b | Anatomical art and pain points | BodyParts3D art in the app, ~54 named points, pinch zoom, point list, muscle shapes verified and viewable |
| 2 | Data and first muscles | Zod schema and validator; the 11 muscles behind lower back, between the shoulder blades and back of neck, each with `refersTo`, `related` and sources; build fails on a missing source or bad reference |
| 3 | Highlights and cards | Tapping a point highlights its ranked muscles in their true shapes, opens the cards, and shows "Also check" |
| 4 | Remaining muscles | All 30 muscles filled in |
| 5 | PWA and polish | Installs to the Android home screen, works in airplane mode |

Prompt to start each milestone in Claude Code: "Read SPEC.md, CLAUDE.md and PLAN.md. Build milestone N only."

## Out of scope for v1

- Diagnosis, symptom scoring or any "you probably have X" output.
- Full trigger point coverage beyond the 10 areas.
- Accounts, sync, analytics or a backend.
- Video demos and AI chat.

**Later ideas**

- Red-flag safety screen: 3–5 yes/no questions per area before targets show, routing to a GP, physio or 000 (lists to be checked against Healthdirect).
- A log of which targets helped ("after working X, Y hurt"), so rankings adapt to you over time.
- A routine timer that steps through massage and stretch with countdowns, like cook mode.
- Left/right sides as separate zones.
- A watch or Kindle quick-view of your saved routines.
