---
"@olsen-mono/astro-forms": patch

---

Improves form validation and accessibility:

- Invalid state now sets aria-invalid="true" even when no error-message slot exists.
- Error handling consistently supports empty and populated error-message slots across form components.
- The combobox now clears field errors on ui:combobox-change events.
- Added comprehensive tests for invalid states, external descriptions, HTML error messages, and override behavior.
- Improved component documentation and textarea slot validation.
- Empty error messages no longer trigger aria-invalid or an alert.
