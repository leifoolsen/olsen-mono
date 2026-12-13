# Astro test utilities

Utilities for unit- and interaction-testing Astro components in Vitest using Astro's Container API and Happy DOM.

## Features

- **Component prop inference** via `ExtractAstroProps<T>` when the imported Astro component's type preserves its declared props.
- **Full DOM & interaction support** via an isolated Happy DOM `Window` instance per render.
- **Automatic global lifecycle management** — binds DOM element constructors (`HTMLElement`, etc.) onto `globalThis` during tests so `instanceof` checks work in Node, and restores original descriptors on cleanup.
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

### Extract client behavior

Astro's `Container` API does not execute component `<script>` tags during `renderToString()`. Extract client behavior
into testable TypeScript modules and pass them via the `setup` option.

```ts
// packages/astro-forms/src/text-input.ts
import { clearFieldError } from './clear-field-error.ts';

export function setupTextInputFields(root: ParentNode = document) {
  const inputs = root.querySelectorAll('[data-text-input]');

  for (const input of inputs) {
    if (!(input instanceof HTMLInputElement) || input.hasAttribute('data-initialized')) continue;

    input.setAttribute('data-initialized', 'true');

    const inputControl = input.closest('.form-input-control');
    if (!inputControl) continue;

    const searchIcon = inputControl.querySelector('[data-search]');
    if (searchIcon) {
      searchIcon.addEventListener('click', () => input.focus());
    }

    const clearButton = inputControl.querySelector<HTMLButtonElement>('[data-clear]');
    if (clearButton) {
      clearButton.addEventListener('click', () => {
        input.value = '';
        input.focus();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    input.addEventListener('input', clearFieldError);
    input.addEventListener('change', clearFieldError);
  }
}
```

### Recommended: `createAstroRenderer()`

Use `createAstroRenderer()` with Vitest's `afterEach(cleanup)` hook to automatically close Happy DOM windows and restore
`globalThis` after every test—even when assertions fail.

```ts
// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { afterEach, assert, describe, expect, it, vi } from 'vitest';
import TextInput from '../TextInput.astro';
import { setupTextInputFields } from '../text-input.ts';

const { render, cleanup } = createAstroRenderer();

// Use a fixture to render the component and setup the test environment
async function createFixture(props: Record<string, unknown>, slots: Record<string, string> = {}) {
  const { container, document, window } = await render(TextInput, {
    props,
    slots,
    setup: setupTextInputFields,
  });

  const input = container.querySelector<HTMLInputElement>('[data-text-input]');
  assert(input, 'Expected input element');

  const inputGroup = input.closest('.form-input-group');
  assert(inputGroup, 'Expected input group');

  const inputControl = input.closest<HTMLElement>('.form-input-control');
  assert(inputControl, 'Expected input control');

  vi.stubGlobal('Event', window.Event);

  return {
    container,
    document,
    window,
    input,
    inputControl,
    clearButton: inputGroup.querySelector<HTMLButtonElement>('[data-clear]'),
    infoButton: inputGroup.querySelector<HTMLButtonElement>('.form-tool-button'),
    alert: inputGroup.querySelector<HTMLElement>('[role="alert"]'),
    description: inputGroup.querySelector<HTMLElement>('.form-description-popover'),
    label: inputGroup.querySelector<HTMLLabelElement>('label'),
  };
}

describe('TextInput.astro', () => {
  afterEach(async () => {
    try {
      await cleanup();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('links description and error message via aria-describedby when invalid', async () => {
    const { input, description, alert, label } = await createFixture(
      {
        id: 'email',
        invalid: true,
        label: 'Name',
        value: 'test',
      },
      {
        description: '<span>Enter your work email.</span>',
        'error-message': '<span>The input is not valid.</span>',
      },
    );

    assert(description, 'Expexted description element');
    assert(alert, 'Expected alert element');
    assert(label, 'Expected label element');

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('email-error email-description');
    expect(alert.textContent).toContain('The input is not valid.');
    expect(description.textContent).toContain('Enter your work email.');
  });

  it('clears value, focuses input, hides alert, and updates aria-describedby when clear button is clicked', async () => {
    const { document, window, input, clearButton, alert } = await createFixture(
      { id: 'username', label: 'Username', invalid: true, value: 'Lorem Ipsum' },
      {
        description: '<span>Helper text</span>',
        'error-message': '<span>The input is not valid.</span>',
      },
    );

    assert(alert, 'Expected alert element');
    assert(clearButton, 'Expected clear button');

    const inputListener = vi.fn();
    const changeListener = vi.fn();
    input.addEventListener('input', inputListener);
    input.addEventListener('change', changeListener);

    clearButton.click();

    expect(inputListener).toHaveBeenCalledOnce();
    expect(changeListener).toHaveBeenCalledOnce();
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.getAttribute('aria-describedby')).toBe('username-description');
    expect(alert.hidden).toBe(true);
  });
});
```

The component can keep using the normal browser `Event` constructor. The test temporarily substitutes the rendered
window's constructor while the click synchronously dispatches DOM events, then restores it even if the click throws.
Keep this scope synchronous: native Node event APIs may fail while the stub is active. `vi.unstubAllGlobals()` also
restores any other globals stubbed with Vitest. A real-browser test avoids this mixed-realm issue entirely.

### Multiple renders in one test

You can call `render()` more than once in a test using the same renderer. Each call returns its own container and
window, and the shared `cleanup()` hook closes every window when the test finishes:

```ts
it('renders two inputs with different ids', async () => {
  const first = await render(TextInput, {
    props: { id: 'first', label: 'First' },
    setup: setupTextInputFields,
  });

  const second = await render(TextInput, {
    props: { id: 'second', label: 'Second' },
    setup: setupTextInputFields,
  });

  expect(first.container.querySelector('input')?.getAttribute('id')).toBe('first');
  expect(second.container.querySelector('input')?.getAttribute('id')).toBe('second');
});
```

The first container remains available after the second render, but `globalThis` DOM constructors and `document` refer to
the most recently rendered window. Use each element's own window for cross-window checks and event dispatch. If your
fixture stubs the global `Event`, rendering another fixture replaces that stub with the later fixture's window; use the
appropriate window constructor when dispatching events on an earlier fixture. Splitting independent cases into separate
tests is optional, **but strongly recommended** - it can make failures easier to identify.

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

- **Separate API realms:** The helper binds DOM element constructors and `MutationObserver` to `globalThis`. Node's event and fetch APIs, including `Event`, `EventTarget`, `AbortSignal`, `FormData`, `Request`, and `fetch`, remain native. For DOM event dispatch and form serialization in tests, use the active window's constructors (for example, `window.Event` and `window.FormData`); if component code uses the global `Event`, temporarily stub it as shown above. Use Node's `FormData` when constructing a native `Request` or calling `fetch`.

- **Client `<script>` tags:** Astro's `Container` API does not execute component `<script>` tags during `renderToString()`. Extract client behavior into testable TypeScript modules and pass them via the `setup` option.
- **SVG elements:** In DOM / Happy DOM, `.click()` is only defined on `HTMLElement`. To simulate clicking an `<svg>` element in tests, dispatch a `MouseEvent` from its window (`svg.dispatchEvent(new svg.ownerDocument.defaultView!.MouseEvent('click', { bubbles: true }))`).
- **Prop inference:** Some workspace `*.astro` declarations type components as `any`; in those cases TypeScript cannot check component props, even though the helper preserves typed props when available.
- **Concurrency:** Because rendering temporarily binds DOM constructors onto `globalThis`, avoid running tests that share a worker thread with `it.concurrent`.
