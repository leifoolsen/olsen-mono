---
"@olsen-mono/astro-forms": patch
"@olsen-mono/tooling": patch
astro-design-system: patch

---

* Added required marker to SelectField
* Initial test for TextInput
* Lint script should call typecheck-tsc and typecheck-astro
* Improved handling of error messages in inputs: 'aria-invalid' should not be true if error message is empty
* vitest.base.ts: Replaced 'packageAliases' with resolve: { conditions: ['development'] }
