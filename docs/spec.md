# Spec: Nudge Learn website, pilot release

- **Status:** Built and tested, 10 December 2026
- **Owner:** Christopher Mensah, Black Rose Digital

## Intent

Give parents a clear, trustworthy first look at Nudge Learn, and collect applications from 10 to 20 families for a free Maths and English pilot starting in January 2027.

## What we learned from the market

Medly AI won Best AI Tutor or Personalised Learning Agent at the ETIH Innovation Awards 2026. Its strongest capabilities are a conversational tutor, adaptive practice, instant marking, exam-board mock papers, a "photograph your question" feature and a visual map of the curriculum. Public comparisons note it has no modern foreign languages and no parent-facing features.

Nudge Learn takes the same kinds of capability and makes them its own:

| Capability | Nudge Learn's version |
| --- | --- |
| Conversational tutor | Asks for an attempt first, then a three-step hint ladder (never the answer to copy) |
| Adaptive practice and instant marking | Practise mode with mark-scheme feedback, plus printable worksheets |
| Mock papers | Exam mode: timed, hints off, marked on finish, starting with Pearson Edexcel Maths and AQA English |
| Photo of a question | Snap a question, answered with hints rather than solutions, and visible to parents |
| Curriculum map | The Nudge Map: stepping stones from Year 7 to 11, marked secure, growing or revisit |
| Gaps we fill | Parent dashboard and safeguarding alerts; Spanish, French and Portuguese with speaking practice; built to the DfE generative AI product safety standards |

## Acceptance criteria (all covered by `npm test`)

- [x] Hero demo: three hints then stops; targeted feedback for common wrong answers; correct answer marked; typed text never rendered as HTML
- [x] Study modes: four tabs, keyboard operable (arrow keys, Home, End)
- [x] Learn mode marks a multiple-choice step; Exam mode timer starts, pauses and resets
- [x] Snap a question previews the photo on the device only, accepts PNG, JPEG and WebP up to 8 MB, and uploads nothing
- [x] Nudge Map shows 21 Maths units across five years with details on tap
- [x] Pilot form validates name, email and consent; sends only the listed fields; handles server errors with an email fallback; drops bot submissions; throttles repeats
- [x] Strict CSP on every page; no inline code; no third-party resources; no secrets
- [x] No console errors or broken assets; all internal links and anchors resolve
- [x] axe WCAG 2.2 AA passes at 1280 px and 390 px; no horizontal scroll at 360 px

## Out of scope for this release

The tutor app itself (accounts, AI, content library, parent dashboard), payments, and analytics. Those follow the AI Tutor Plan, phase by phase.
