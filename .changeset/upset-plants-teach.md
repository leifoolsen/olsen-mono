---
'@olsen-mono/astro-forms': patch
'@olsen-mono/astro-svg': patch
'@olsen-mono/css-foundation': patch
'astro-design-system': patch
---

Replaced isomorfic-dompurify with sanitize-htnl package and improved code and tests for SVG Edge Cases.

- nonTextTags: By default, sanitize-html strips unknown tags like <foreignObject> or <iframe> but leaves their inner text/content behind. Adding 'foreignObject', 'iframe', 'object', and 'embed' to nonTextTags strips both the tag and everything inside it—matching DOMPurify's FORBID_TAGS behavior.
- Same-document <use href="#icon-id"> fragments: sanitize-html allows relative fragment URLs (#icon-id) on href by default while blocking javascript: and data: schemes via allowedSchemes: ['http', 'https'].
- Better handling of edge cases in SvgIcon.astro.
- Handle duplicate attribute collision When rawSvg Already Has class, style, or role
- Added tests for regex injection edge case.
- scaleLines: Improved lines scaling with guards for finite and NaN
- turbo: test and test-coverage should depend on ["^compile", "compile"]
- morph-lines-utils: Implemented O(n³) Hungarian algorithm for best assignement function
- updated dependencies and added '@emnapi/runtime': 1.11.3 to pnpm-workspace.taml overrides
