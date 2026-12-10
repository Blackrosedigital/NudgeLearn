# Compliance annex: Nudge Learn

The product-specific rules the `compliance` agent checks at every gate.

## Applies now (website and pilot sign-up)

- **UK GDPR and the Data Protection Act 2018:** lawful basis (consent) for pilot contact; privacy notice names every processor (GitHub Pages, FormSubmit); data minimisation (no child's name collected).
- **PECR:** no cookies or similar technologies, so no cookie banner is needed. Adding any must go through an ADR and a consent mechanism.
- **Accessibility:** WCAG 2.2 AA, checked by axe in `npm test`.

## Applies before the tutor handles children's data (Gate 3)

- **ICO Age Appropriate Design Code (Children's Code):** high-privacy defaults, child-friendly privacy information, no nudge techniques that weaken privacy, parental controls explained to the child.
- **DfE Generative AI: product safety standards (January 2026):** filtering, monitoring and reporting, security, privacy, no final answers by default, emotional and social development, mental health escalation, no manipulation.
- **Data Protection Impact Assessment** completed and signed off.
- **Parental consent** for under-13s, and recorded consent for voice.
- **Consumer Contracts Regulations:** 14-day cancellation wording for paid plans, reviewed by a solicitor.
