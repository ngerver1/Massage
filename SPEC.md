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
| D12 | *Superseded by D18.* **~54 named pain points** (`src/body/points.json`), each anchored to a bone landmark (for example "Outer elbow" = lateral epicondyle) and mirrored to both sides. Tapping picks the nearest point. Pinch-to-zoom is on. | Specificity, while keeping two taps. |
| D13 | **Muscle systems.** Each muscle lists related muscles: synergists (share its job, can take the load) and satellite trigger points. Cards show them as "Also check", sourced like everything else. | Massaging one muscle can leave another overloaded. |
| D14 | **Art from BodyParts3D** (© DBCLS, CC BY 4.0, via the `@dagno/anatomy-model` npm package), rendered by `scripts/art/`. The skin is the base illustration; each muscle's true outline is projected onto the same view. Genitals are smoothed out; muscle borders are not drawn until a muscle is highlighted. Supersedes D1's simple silhouette and D2's drawn sole: front and back stay side by side, with a rendered soles inset. | The first two art sources (a stylised mannequin, then the ecorche-body model) were too vague or mislabelled most trunk and neck muscles. |
| D15 | **Every muscle shape is verified**: `scripts/art/check_attachments.py` confirms each muscle reaches its origin and insertion bones (28 of 28 within 12 mm). Quadratus lumborum and temporalis are not in BodyParts3D; they are drawn from their bony attachments and marked as drawn. | The shapes carry the app's accuracy as much as the text does. |
| D16 | **Area list brought forward** from milestone 5: the bottom panel lists every pain point by region, and a Muscles tab shows each muscle's shape for checking. | The list labels the points before you tap. |
| D17 | *Superseded by D23.* Logging which targets helped is **later**, not v1. | Nick's call. |
| D18 | **Regions replace points.** About 40–50 named regions, each a shaded area anchored to bone landmarks (for example "Outer knee" or "Between the shoulder blades"). Tapping anywhere inside selects it. Regions don't overlap and are bilateral. | A point implies a 1 cm spot; pain is felt over an area. |
| D19 | **The app works like a physio.** Flow: where does it hurt → likely muscles → press test → treat → remember. | Find the source muscle, not just the sore spot. |
| D20 | **Three link types:** "refers pain to" (trigger point referral), "pulls on" (tension through a band or tendon, for example TFL → outer knee via the IT band), "works with" (neighbouring or complementary muscle). All are sourced. | Most of Nick's pain has come from neighbouring or complementary muscles, not the sore one. |
| D21 | **One ranked muscle list.** Order: muscles that helped you before → main referrers and "pulls on" → spillover referrers → "works with" neighbours of those likely muscles, which move up if several likely muscles share them. Usually 2–5 likely muscles. | Keep it simple: one list, test in order. |
| D22 | **Press test on every card:** "Press here ~10 s. Does it bring on your familiar pain?" Yes → treat; no → next likely muscle. | That's how a physio confirms the source. |
| D23 | **Remember what helped** (brought forward from "Later ideas"). "This helped" and "Didn't help" buttons are stored on the phone only, and helped muscles rank first next time for that region. | Personal history is the strongest signal. |
| D24 | **"Outer knee" region added.** | Nick's knee pain came from TFL, and there was no outer-knee spot. |
| D25 | **Systems first.** A system is a group of muscles that share a job (for example the hip abductors: gluteus medius, gluteus minimus, TFL). Tapping a region shows what to check as systems, most likely first: the whole system is shaded on the body, the muscle being checked is drawn strongest, and members that don't send pain there themselves are listed as "shares the load". A likely muscle with no system mapped yet stands on its own in its ranked place. | When one muscle in a system is tight or released, the others take more load; that's how Nick's pain has behaved. |
| D26 | **Systems are sourced.** `src/data/systems.json` lists each system's name, job and members; a muscle can only be a member if a sourced "works with" link joins it to another member (checked at build time). Fascial chains are out (D20/3A). | Keeps systems to established anatomy. |
| D27 | **Knee first.** The next content is Nick's case: outer knee pain from TFL pulling through the IT band, inside a hip abductor system (gluteus medius, gluteus minimus, TFL), plus vastus lateralis. | His real pain drives the order. |

## Overview

Pain Map is a phone-first web app: tap where it hurts, and a body diagram lights up the 2–4 muscles most likely to be referring pain there, each with a self-massage cue and a stretch. It is built in Claude Code and hosted on GitHub Pages, for personal use on an Android phone.

**Goals**

- Find the source muscle, not just the sore spot. Referred pain and neighbouring muscles are the core.
- Simple flow: tap where it hurts, test the likely muscles in order, treat the one that reproduces your pain.
- Learn from what works for you.
- Work offline from the home screen.

**Non-goals**

- Diagnosis. The app suggests where to massage; it never says what is wrong.
- Complete trigger point coverage (150+ points). v1 is deliberately small.

The model behind it is myofascial referred pain: a tight spot in one muscle is felt somewhere else. The referral maps are well established clinically, but the underlying trigger point theory is still debated, so the app presents suggestions to try, not answers.

## User flow

1. **Where does it hurt?** Tap a region (or pick from the list). It tints red.
2. **Likely muscles.** One numbered list, most likely first, each highlighted on the body.
3. **Test.** Each card starts with a press test. Yes → treat. No → next. Not sure → treat gently.
4. **Treat.** Massage (tool, cue, time), then stretch (hold). Gentle-only muscles: warning, stretch first.
5. **Remember.** "This helped" moves the muscle to the top for that region next time, labelled "Helped you before".

A red-flag safety screen before the likely muscles is deferred to v2.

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

Content lives in `src/data/muscles.json`, validated with a Zod schema at build time so a missing source or a bad reference fails the build. Regions and muscle shapes come from the art pipeline (`src/body/regions.json`, `src/body/art.json`), and the validator checks every reference against them. History lives only in the phone's local storage.

```ts
type Source = { title: string; url: string };

type Region = { id: string; label: string; group: string; view: "front" | "back" | "sole"; shape: string };

type Muscle = {
  id: string; name: string; plainName: string;
  findIt: string;
  pressTest: string;                         // NEW: where to press, what a positive feels like
  massage: { tool: "fingers" | "ball" | "roller"; cue: string; duration: string };
  stretch: { name: string; cue: string; hold: string };
  gentleOnly: boolean;
  refersTo: { regionId: string; strength: "main" | "spillover" }[];   // was pointId
  pullsOn: { regionId: string; via: string }[];                       // NEW
  worksWith: { muscleId: string; note: string }[];                    // replaces related (synergist/satellite)
  sources: Source[];
};

type HistoryEntry = { regionId: string; muscleId: string; result: "helped" | "didnt"; date: string };  // NEW, local storage only
```

**Ranking (D21).** One ranked muscle list. Order: muscles that helped you before → main referrers and "pulls on" → spillover referrers → "works with" neighbours of those likely muscles, which move up if several likely muscles share them. Usually 2–5 likely muscles.

## UI and body visual

One screen. Front and back bodies side by side, with the soles inset beside the back body's feet (D14). The art is a rendered image per view; regions, highlights and tap handling are SVG on top, addressed by id.

**Body states**

| State | Region | Muscles | Everything else |
|---|---|---|---|
| Idle | Faint outline | Hidden | Plain body |
| Region tapped | Red tint, both sides | Likely muscles: blue, in their true shape, with rank numbers; "works with" likely muscles dashed | Unchanged |
| Muscle selected | Red tint | Selected muscle pulses; others stay as above | Unchanged |

**Layout (portrait phone)**

- Top: title.
- Middle: front and back bodies, about 60% of screen height, labelled "Front" and "Back", soles inset bottom right. Pinch to zoom, drag to pan, double-tap to reset.
- Bottom panel: lists the regions grouped by body area (the full flow works without touching the body). After a tap, the muscle list, with a "works with [muscle]" line under neighbours and "Helped you before" where it applies.
- Card order: name and plain name → press test → find it → massage → stretch (stretch first if gentle-only) → works with → This helped / Didn't help → sources → "Suggestions to try, not a diagnosis."
- The current region and card live in the URL hash, so Android's back gesture closes a card instead of leaving the app.

**Accessibility.** Every region is a labelled button reachable by keyboard; the list path works without the body; highlights differ from the red region tint in outline style as well as colour; pulsing respects reduced-motion settings.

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
  data/history.ts       # local-storage log of what helped
  body/art.json         # generated: view images, traced muscle outlines
  body/regions.json     # generated: region outlines from bone landmarks
  body/BodyView.tsx     # one view: image + highlights + regions
  body/BodyMap.tsx      # front, back and soles, with pinch zoom
  components/MuscleCard.tsx
  App.tsx
public/body/            # generated: front, back and sole images
scripts/art/            # renders the art from BodyParts3D, checks muscle attachments
scripts/validate-data.ts
.github/workflows/deploy.yml
CLAUDE.md               # accuracy rules for Claude Code
SPEC.md                 # this file
PLAN.md                 # build plan and milestone status
```

## Accuracy rules

The biggest risk in this app is plausible but wrong content, not code. A made-up referral pattern looks exactly like a real one, so these rules apply to every entry. They are copied into `CLAUDE.md`.

1. Claude Code never writes muscle, referral, pulls on, works with, press test or technique content from its own knowledge into the data files. Every entry is drafted from a page Claude Code has actually read, and cites it.
2. Any named, linkable source counts (D5). Prefer Travell & Simons, *The Trigger Point Therapy Workbook* by Clair Davies, PainScience.com and peer-reviewed papers; physio or hospital sites are fine for stretches. If no source can be found, leave the entry out (D9).
3. Text is written in our own words. No copied paragraphs or traced diagrams.
4. Every target card ends with the same one-line note: "Suggestions to try, not a diagnosis."
5. "Works with" links are labelled "worth checking", because their evidence is thinner than for referral maps.

## Build milestones

Each milestone is a Claude Code session ending in a pull request; merging it deploys.

| # | Milestone | Status |
|---|---|---|
| 1, 1b, 2, 3, 4 | Skeleton, art, first 11 muscles, cards, regions | Done |
| 4b | Systems first (D25, D26) with the four systems the existing sources support | Built |
| 5 | Knee and hip system (D27): TFL, gluteus minimus, vastus lateralis; IT band "pulls on" the outer knee; hip abductor system with gluteus medius | Needs sources: local |
| 6 | Press test on every card; this helped / didn't help; history ranking | Needs sources: local |
| 7 | Remaining muscles, with their systems | Needs sources: local |
| 8 | Installable, offline, polish | |

Prompt to start each milestone in Claude Code: "Read SPEC.md, CLAUDE.md and PLAN.md. Build milestone N only."

## Out of scope for v1

- Diagnosis, symptom scoring or any "you probably have X" output.
- Full trigger point coverage beyond the 10 areas.
- Accounts, sync, analytics or a backend.
- Video demos and AI chat.

**Later ideas**

- Red-flag safety screen: 3–5 yes/no questions per area before targets show, routing to a GP, physio or 000 (lists to be checked against Healthdirect).
- A routine timer that steps through massage and stretch with countdowns, like cook mode.
- Left/right sides as separate zones.
- A watch or Kindle quick-view of your saved routines.
