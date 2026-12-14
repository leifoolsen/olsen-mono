# astro-tags

"Tags" is a collective term for **Badges** and **Chips**.

We distinguish between static and interactive UI components. Some communicate and visualize data, while others prompt actions — from navigation and selection to input and filtering. While they often appear visually similar, they serve distinct semantic and interactive roles.

---

## Badge vs. Chip

- **Badge** is a non-interactive (static) component. Badges relay status, metadata, and updates (e.g. `Draft`, `New`, `Pending`, `-7% ↘`). They highlight changes and act as subtle indicators alongside main content, and are never used for navigation or actions.
- **Chip** (also known as a Pill or Interactive Tag) is a small, interactive component that allows users to trigger actions, navigate, filter content, or manage selections/inputs.

| Component | Interaction                   | Semantic Elements                                               | States                                            | Modifiers & Slots                                                                             |
| :-------- | :---------------------------- | :-------------------------------------------------------------- | :------------------------------------------------ | :-------------------------------------------------------------------------------------------- |
| **Badge** | None (static)                 | `<span>`                                                        | Default                                           | Label (`default` slot), `icon` slot, `bordered`, `ghost`, `rectangular`, `size`               |
| **Chip**  | Default, hover, focus-visible | `<button>`, `<a>`, `<label>` + `<input>`, `<span>` + `<button>` | Disabled, checked (`checkbox` / `radio`), pressed | Label (`default` slot), `icon` slot, `close` slot, `bordered`, `ghost`, `rectangular`, `size` |

---

## Installation & Setup

Both components share a base stylesheet (`tags.css`) layered under `@layer components` and rely on your design system's color and spacing tokens (`--swatch-color`, `--space-*`, `light-dark()`, and contrast formulas).

```astro
---
import Badge from '@olsen-mono/astro-tags/Badge.astro';
import Chip from '@olsen-mono/astro-tags/Chip.astro';
---
```

---

## `Badge`

### Props

`Badge` extends standard `HTMLAttributes<'span'>`.

| Prop          | Type                | Default     | Description                                                                                                           |
| :------------ | :------------------ | :---------- | :-------------------------------------------------------------------------------------------------------------------- |
| `variant`     | `string`            | `'neutral'` | Color variant (`'neutral'`, `'primary'`, `'secondary'`, `'tertiary'`, `'success'`, `'info'`, `'warning'`, `'error'`). |
| `ghost`       | `boolean`           | `false`     | Renders a transparent background that inherits contrast tokens from the parent container (`data-ghost`).              |
| `bordered`    | `boolean`           | `false`     | Adds a `1px` inset border matching the variant or ghost contrast color.                                               |
| `rectangular` | `boolean`           | `false`     | Uses `--space-2xs` border radius instead of a full pill shape.                                                        |
| `size`        | `'s' \| 'm' \| 'l'` | `'s'`       | Controls height (`s` = `1lh`, `m` = `1.5lh`, `l` = `2lh`) and proportional padding/font scaling.                      |

### Slots

| Slot      | Description                                                                                                |
| :-------- | :--------------------------------------------------------------------------------------------------------- |
| `default` | Text label rendered inside `<small>` with `text-box: trim-both cap alphabetic`. Omit for icon-only badges. |
| `icon`    | Leading `<svg>` or `<img>` icon. Automatically scales down when rendered without a default text label.     |

### Examples

```astro
<!-- Basic & semantic variants -->
<Badge>Neutral</Badge>
<Badge variant="success">Published</Badge>
<Badge variant="error" bordered>
  Failed
</Badge>

<!-- Ghost variants (adapts to parent surface) -->
<Badge variant="primary" ghost bordered>
  Featured
</Badge>
<Badge variant="warning" ghost>
  Pending
</Badge>

<!-- With icon & icon-only -->
<Badge variant="info">
  <svg slot="icon" viewBox="0 0 24 24">
    ...
  </svg>
  Updated
</Badge>

<Badge variant="success" aria-label="Verified">
  <svg slot="icon" viewBox="0 0 24 24">
    ...
  </svg>
</Badge>

<!-- Sizing & shape -->
<Badge size="m" rectangular>
  Medium Tag
</Badge>
<Badge size="l">Large Tag</Badge>
```

---

## `Chip`

`Chip` uses a discriminated union for `Props` based on `type` (or the presence of `href`), rendering the appropriate semantic HTML element automatically.

### Shared Props

Available across all chip types:

| Prop          | Type                                                           | Default                                   | Description                                                                                                           |
| :------------ | :------------------------------------------------------------- | :---------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| `type`        | `'button' \| 'link' \| 'checkbox' \| 'radio' \| 'dismissible'` | `'button'` (or `'link'` if `href` is set) | Determines the rendered element and interactive behavior.                                                             |
| `variant`     | `string`                                                       | `'neutral'`                               | Color variant (`'neutral'`, `'primary'`, `'secondary'`, `'tertiary'`, `'success'`, `'info'`, `'warning'`, `'error'`). |
| `ghost`       | `boolean`                                                      | `false`                                   | Renders a transparent background inheriting parent contrast tokens (`data-ghost`).                                    |
| `bordered`    | `boolean`                                                      | `false`                                   | Adds a `1px` inset border.                                                                                            |
| `rectangular` | `boolean`                                                      | `false`                                   | Uses `--space-2xs` border radius instead of a full pill shape.                                                        |
| `size`        | `'s' \| 'm' \| 'l'`                                            | `'s'`                                     | Controls height (`s` = `1lh`, `m` = `1.5lh`, `l` = `2lh`).                                                            |
| `disabled`    | `boolean`                                                      | `false`                                   | Disables interaction and applies muted grayscale styling.                                                             |
| `name`        | `string`                                                       | —                                         | Form `name` attribute applied to the underlying `<button>` or `<input>`.                                              |

### Type-Specific Props

- **Button Chip (`type="button"`, default):** Accepts standard `<button>` attributes plus `value?: string | number`.
- **Link Chip (`type="link"` or `href` provided):** Requires `href: string` and accepts `<a>` attributes (`target`, `rel`, etc.). Automatically appends `rel="noopener noreferrer"` and an external-link icon when `target="_blank"`. When `disabled` is `true`, `href` is omitted and `aria-disabled="true"` / `tabindex="-1"` are applied.
- **Input Chip (`type="checkbox" | "radio"`):** Renders a `<label>` wrapping a visually hidden `.sr-only` `<input>` and an animated `.chip-mark` indicator. Accepts `checked?: boolean` and `value?: string | number`.
- **Dismissible Chip (`type="dismissible"`):** Renders a `<span>` with an inner `<button type="button" class="chip-close" aria-label="Dismiss">`. Accepts `value?: string | number` (forwarded to the dismiss button).

### Slots

| Slot      | Description                                                                    |
| :-------- | :----------------------------------------------------------------------------- |
| `default` | Chip label text.                                                               |
| `icon`    | Optional icon (`<svg>` or `<img>`).                                            |
| `close`   | _(Dismissible only)_ Overrides the default `×` close SVG inside `.chip-close`. |

### Examples

```astro
<!-- Action button chip -->
<Chip name="action" value="refresh">
  Refresh
</Chip>

<!-- Navigation link chip -->
<Chip type="link" href="/tags/astro">
  Astro
</Chip>
<Chip href="https://astro.build" target="_blank" ghost bordered>
  External Docs
</Chip>

<!-- Filter / choice chips (Checkbox & Radio) -->
<Chip type="checkbox" name="status" value="open" checked>
  Open
</Chip>
<Chip type="radio" name="sort" value="newest">
  Newest
</Chip>
<Chip type="radio" name="sort" value="oldest" ghost bordered>
  Oldest
</Chip>

<!-- Dismissible chip -->
<Chip type="dismissible" name="filter" value="design-system">
  Design System
</Chip>
```

### Handling Dismissible Chips

When the close button inside a `type="dismissible"` chip is clicked, the component removes the chip from the DOM unless a parent listener intercepts the `click` event first and calls `event.preventDefault()`.

```js
// Read dismissed tag value via standard bubbling click event
document.querySelector('.filter-bar')?.addEventListener('click', (event) => {
  const closeBtn = event.target.closest('button.chip-close');
  if (!closeBtn) return;

  console.log('Dismissed:', closeBtn.name, closeBtn.value);
});
```
