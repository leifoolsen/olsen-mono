# Astro test utilities

Utilities for unit- and interaction-testing Astro components in Vitest using Astro's Container API and Happy DOM.

## Features

- **Component prop inference** via `ExtractAstroProps<T>` when the imported Astro component's type preserves its declared props.
- **Full DOM & interaction support** via an isolated Happy DOM `Window` instance per render.
- **Automatic global lifecycle management** — binds DOM constructors (`HTMLElement`, `Event`, etc.) onto `globalThis` during tests so `instanceof` checks and event dispatching work in Node, and restores original descriptors on cleanup.
- **Leak-free cleanup** via `createAstroRenderer()` + `afterEach(cleanup)`.

## Installation

Add the workspace package to `devDependencies` in your package's `package.json`:

```json
{
  "devDependencies": {
    "@olsen-mono/astro-test-utils": "workspace:*",
    "@olsen-mono/astro-forms": "workspace:*"
  }
}
```

Ensure your Vitest configuration uses the `node` environment (either globally or per test file via `// @vitest-environment node`) and resolves workspace `"development"` export conditions.

## Usage

### Recommended: `createAstroRenderer()`

Use `createAstroRenderer()` with Vitest's `afterEach(cleanup)` hook to automatically close Happy DOM windows and restore `globalThis` after every test—even when assertions fail.

```ts
// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { afterEach, assert, describe, expect, it } from 'vitest';
import TextInput from '@olsen-mono/astro-forms/TextInput.astro';

const { render, cleanup } = createAstroRenderer();
afterEach(cleanup);

function setupTextInputFields(document: Document) {
  const input = document.querySelector<HTMLInputElement>('[data-text-input]');
  const clearButton = document.querySelector<HTMLButtonElement>('[data-clear]');

  if (!input || !clearButton) return;
  clearButton.addEventListener('click', () => {
    input.value = '';
    input.focus();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('TextInput.astro', () => {
  it('renders label, description, and error state', async () => {
    const { container } = await render(TextInput, {
      props: {
        id: 'email',
        label: 'Email',
        invalid: true,
        value: 'invalid-email',
      },
      slots: {
        description: '<span>Enter your work email</span>',
        'error-message': '<span>Please enter a valid email address.</span>',
      },
      setup: setupTextInputFields,
    });

    const input = container.querySelector('input');
    const alert = container.querySelector<HTMLElement>('[role="alert"]');

    assert(input, 'Expected input element');
    assert(alert, 'Expected alert element');

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('email-error email-description');
    expect(alert.textContent).toContain('Please enter a valid email address.');
  });

  it('clears the input value when the clear button is clicked', async () => {
    const { container } = await render(TextInput, {
      props: { id: 'username', label: 'Username', invalid: true, value: 'Alice' },
      slots: { 'error-message': '<span>Invalid username</span>' },
      setup: setupTextInputFields,
    });

    const input = container.querySelector<HTMLInputElement>('input');
    const clearButton = container.querySelector<HTMLButtonElement>('[data-clear]');

    assert(input && clearButton);

    clearButton.click();

    expect(input.value).toBe('');
  });
});
```

### Standalone: `renderAstro()`

For one-off renders without `createAstroRenderer()`, call `close()` manually in a `try / finally` block:

```ts
import { renderAstro } from '@olsen-mono/astro-test-utils';
import { expect, it } from 'vitest';
import MyComponent from '../MyComponent.astro';

it('renders static markup', async () => {
  const { container, close } = await renderAstro(MyComponent, { title: 'Hello' });

  try {
    expect(container.querySelector('h1')?.textContent).toBe('Hello');
  } finally {
    await close();
  }
});
```

## API Reference

### `createAstroRenderer()`

Creates a scoped renderer instance that tracks open Happy DOM windows and closes them in LIFO order when `cleanup()` is called.

Returns `{ render, cleanup }`:

- `render(Component, options?)`: Renders with Astro container options plus the `setup` callback; props are required when the component declares required props.
- `cleanup()`: Closes all active windows created by this renderer and restores `globalThis`.

#### Render options

`render(Component, options)` accepts Astro's `ContainerRenderOptions` together with these utility options:

| Property                                              | Type                           | Description                                                                                  |
| :---------------------------------------------------- | :----------------------------- | :------------------------------------------------------------------------------------------- |
| `props`                                               | `ExtractAstroProps<T>`         | Props passed to the component; required when its preserved prop type contains required keys. |
| `slots`                                               | `Record<string, string>`       | Named/default slot HTML strings passed to the component.                                     |
| `setup`                                               | `(document: Document) => void` | Runs after mounting the rendered HTML into the live Happy DOM document.                      |
| `request`, `params`, `locals`, `routeType`, `partial` | Astro container option types   | Context forwarded to `AstroContainer.renderToString()`.                                      |

### `renderAstro(Component, props?, slots?, options?)`

The standalone function accepts positional component props and optional slots, followed by optional Astro container context and a `setup` callback. Props are required when the component's preserved type has required keys. It renders via `AstroContainer.renderToString()` and mounts the result into a fresh Happy DOM `Window`; call the returned `close()` in a `finally` block.

For example, `renderAstro(Component, props, slots, { request, params, locals, routeType, partial, setup })` forwards the context options and runs `setup` after mounting. To omit props or slots while passing the fourth argument, use `undefined` in those positions. The options-object form is provided by `createAstroRenderer().render(Component, options)`.

#### Return Value (`RenderAstroResult`)

| Property    | Type                  | Description                                                                             |
| :---------- | :-------------------- | :-------------------------------------------------------------------------------------- |
| `html`      | `string`              | Raw HTML string produced by `AstroContainer`.                                           |
| `container` | `HTMLElement`         | The live `document.body` containing the rendered markup, including setup mutations.     |
| `document`  | `Document`            | Live Happy DOM `Document` typed to standard `lib.dom.d.ts` `Document`.                  |
| `window`    | `Window`              | Underlying Happy DOM `Window` instance.                                                 |
| `close`     | `() => Promise<void>` | Idempotent cleanup function that restores `globalThis` and closes the Happy DOM window. |

## Caveats

- **Client `<script>` tags:** Astro's `Container` API does not execute component `<script>` tags during `renderToString()`. Extract client behavior into testable TypeScript modules and pass them via the `setup` option.
- **SVG elements:** In DOM / Happy DOM, `.click()` is only defined on `HTMLElement`. To simulate clicking an `<svg>` element in tests, dispatch a `MouseEvent` (`svg.dispatchEvent(new MouseEvent('click', { bubbles: true }))`).
- **Prop inference:** Some workspace `*.astro` declarations type components as `any`; in those cases TypeScript cannot check component props, even though the helper preserves typed props when available.
- **Concurrency:** Because rendering temporarily binds DOM constructors onto `globalThis`, avoid running tests that share a worker thread with `it.concurrent`.
