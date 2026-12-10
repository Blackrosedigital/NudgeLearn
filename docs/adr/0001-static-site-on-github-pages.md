# ADR 0001: A static site on GitHub Pages, with FormSubmit for pilot sign-ups

- **Status:** Accepted, 10 December 2026
- **Deciders:** Christopher Mensah

## Context

The pilot needs a public website and a working sign-up form within days, at no running cost, with nothing to patch. The audience is parents of children aged 11 to 16, so privacy and security matter more than usual.

## Options

| Option | For | Against |
| --- | --- | --- |
| **Static HTML on GitHub Pages + form-forwarding service** | Free, HTTPS by default, no server to secure, deploys on push | Pages can't set custom HTTP headers; sign-ups pass through a third party |
| Next.js app on Vercel with our own API route | Full control of headers and data | More moving parts to secure; overkill before the tutor exists |
| Website builder (Squarespace, Wix) | Quick to edit | Trackers and cookies by default; weak control over privacy and CSP |

## Decision

Plain HTML, CSS and JavaScript on GitHub Pages, with no build step. Pilot applications are posted to FormSubmit's AJAX endpoint, which forwards them to the Black Rose Digital inbox.

## Consequences

- Security headers that Pages can't send are covered with `<meta>` tags: a strict Content Security Policy and a referrer policy. `frame-ancestors` can't be set this way, so clickjacking protection waits for a host with header control (see the threat model).
- FormSubmit is named in the privacy notice as a processor for pilot applications. Only parent name, email, year group, subject and consent are sent.
- When the tutor app is built, move the site to a host with header control (for example Cloudflare Pages or Vercel) and replace FormSubmit with our own endpoint in the UK hosting region. That will be ADR 0002.
