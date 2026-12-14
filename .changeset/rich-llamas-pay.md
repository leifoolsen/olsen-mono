---
"@olsen-mono/astro-forms": patch
"@olsen-mono/astro-test-utils": patch

---

- astro-test-utils now automatically exposes Happy DOM event and form constructors (Event, MouseEvent, FormData, etc.) through globalThis.
- Cleanup restores original globals and correctly handles multiple rendered windows.
- Tests and README examples remove manual vi.stubGlobal/unstubAllGlobals setup.
- Unused dependencies were removed from astro-forms.
