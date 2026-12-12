---
"@olsen-mono/astro-forms": patch
"@olsen-mono/astro-svg": patch
"@olsen-mono/astro-test-utils": patch
"@olsen-mono/tooling": patch

---

- Added createAstroRenderer() to centralize Astro component rendering, Happy DOM setup, and cleanup.
- Updated Astro form and SVG tests to use the factory and fixture-based props.
- Improved test utility documentation and prevented happy-dom from being bundled by tsdown.
