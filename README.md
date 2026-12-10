# Nudge Learn

The website for **Nudge Learn**, the AI tutor for Years 7 to 11 that nudges, not tells. A Black Rose Digital product.

This repo holds the public site: the landing page with an interactive tutor demo, the pilot sign-up, the privacy notice and the terms of use. The tutor app itself is a later build (see `docs/spec.md`).

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | Landing page: hint-ladder demo, the four study modes, the Nudge Map, parents, pricing, pilot sign-up and FAQ |
| `privacy.html`, `terms.html` | Pilot versions of the privacy notice and terms of use |
| `404.html` | Not-found page for GitHub Pages |
| `assets/` | Styles, script, logo and self-hosted fonts |
| `tests/` | End-to-end checks (Playwright and axe) and a local server |
| `docs/` | Spec, architecture decisions, threat model and compliance annex |
| `.claude/agents/` | The product engineering agents (architect, security, code review, testing, DevOps, compliance) |

## Run it locally

```bash
npm install
npx playwright install chromium   # first time only
npm run serve                     # http://127.0.0.1:8080
npm test                          # runs all checks
```

There is no build step. The site is plain HTML, CSS and JavaScript.

## Publish

GitHub Pages serves the `main` branch from the repo root. In the repo: **Settings › Pages › Build and deployment › Deploy from a branch › `main` / root**. To use your own domain, add it under **Custom domain** and tick **Enforce HTTPS**.

## Pilot sign-ups

The form sends applications to `christopher@blackrosedigital.com` through [FormSubmit](https://formsubmit.co). **The first application triggers a one-time activation email to that inbox: click the link in it, or later applications won't be forwarded.** Submit one test application yourself after the site goes live to trigger it.

To change the inbox, update `CONFIG` at the top of `assets/app.js`, the `connect-src`/`form-action` lines of the Content Security Policy in `index.html`, and the address in `tests/run.js`.

## How we build

This repo follows the Product Engineering Agents playbook: every change starts from a spec, significant choices get an ADR, each feature gets a threat model, and nothing merges to `main` without a green CI run and the owner's approval. See `CLAUDE.md`.
