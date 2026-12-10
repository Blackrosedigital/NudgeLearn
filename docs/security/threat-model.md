# Threat model: Nudge Learn website, pilot release

STRIDE review of the public site and pilot sign-up form. Updated 10 December 2026.

## What we're protecting

- Parents' names and email addresses submitted through the pilot form
- Visitors' privacy (many are children)
- The integrity and reputation of the Nudge Learn brand

## Data flow

Visitor's browser → GitHub Pages (static files, HTTPS) → on sign-up only: FormSubmit AJAX endpoint (HTTPS) → Black Rose Digital inbox.

## Threats and controls

| STRIDE | Threat | Control | Status |
| --- | --- | --- | --- |
| Spoofing | A fake copy of the site collects parents' details | HTTPS on the official domain; consistent contact address on every page | Accepted risk; monitor |
| Tampering | Injected script via typed demo answers or form fields | All user text written with `textContent`; strict CSP (`script-src 'self'`, no inline code); tested in `npm test` | Done |
| Tampering | Compromised third-party script or font | No third-party scripts or fonts; everything self-hosted; CSP blocks other origins | Done |
| Repudiation | Disputed consent to be contacted | Consent checkbox is required and its confirmation is sent with each application | Done |
| Information disclosure | Over-collection of children's data | The form asks for no child's name or date of birth; only five fields are sent | Done |
| Information disclosure | Photo uploaded by the "Snap a question" demo | Preview uses a local object URL; tests confirm no upload request is made | Done |
| Information disclosure | Referrer leaks to other sites | `strict-origin-when-cross-origin` referrer policy; external links use `rel="noopener noreferrer"` | Done |
| Information disclosure | Tracking of visitors | No cookies, analytics or ad scripts | Done |
| Denial of service | Spam floods the inbox | Hidden honeypot field; client-side throttle; FormSubmit's own spam filtering | Done |
| Elevation of privilege | Clickjacking by framing the site | Needs a `frame-ancestors` header, which GitHub Pages can't send | Open: fix when moving host (ADR 0001) |
| Elevation of privilege | Secrets committed to the repo | No secrets needed; secret pattern check in `npm test` | Done |

## Open items

1. Add `frame-ancestors 'none'`, `X-Content-Type-Options` and HSTS headers when the site moves to a host with header control.
2. Click the FormSubmit activation email once the site is live, so applications are forwarded.
