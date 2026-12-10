# Nudge Learn: working rules

This repo follows the Black Rose Digital **Product Engineering Agents playbook**. Read this before changing anything.

## Commands

- Install: `npm install` then `npx playwright install chromium`
- Serve locally: `npm run serve` (http://127.0.0.1:8080)
- Test everything: `npm test` (must pass before any commit)

## The flow for every change

1. **Spec.** Start from `docs/spec.md` or an issue with testable acceptance criteria.
2. **Design gate (Gate 1).** For a new service, datastore, third party or significant UI pattern, the `architect` agent writes an ADR in `docs/adr/`, and the `security` agent updates `docs/security/threat-model.md`. The owner approves before the build starts.
3. **Build.** Small pull requests. The `testing` agent adds checks in `tests/run.js` for every new behaviour.
4. **Merge gate (Gate 2).** CI must be green, and the `code-review` and `security` agents report no open high or critical findings. The owner approves the merge.
5. **Release gate (Gate 3).** The owner approves before anything handles real children's data or payments. The `compliance` agent checks `docs/compliance/annex.md`.

## House rules for this site

- **Strict Content Security Policy.** No inline scripts, `<style>` blocks, `style=""` attributes or `on*=` handlers. Set dynamic styles from JavaScript (`el.style.x`), which CSP allows.
- **No third parties without an ADR.** Fonts and scripts are self-hosted. No analytics, ads, cookies or trackers. The only allowed outside call is the pilot form endpoint.
- **Never use `innerHTML` with user input.** Use `textContent`.
- **Children's data.** Collect the minimum. Never ask for a child's name on the public site. Every new data field needs a privacy notice update and a compliance check.
- **Accessibility.** WCAG 2.2 AA: axe must pass at desktop and phone widths, touch targets at least 44 px, visible focus, reduced motion respected.
- **Plain English** in all copy: short sentences, sentence case, UK spelling.
- **No secrets in the repo.** Keys go in GitHub secrets or the host's secret store.

## Agents

Role definitions live in `.claude/agents/`. Review agents are read-only; only `testing` and `devops` may write files.
