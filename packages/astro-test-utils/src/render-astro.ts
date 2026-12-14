// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { Window } from 'happy-dom';
import type { RenderAstroArgs, RenderAstroResult, RenderAstroWindow } from './types.js';

const GLOBAL_KEYS = [
  'window',
  'document',
  'Node',
  'Element',
  'HTMLElement',
  'HTMLDivElement',
  'HTMLFormElement',
  'HTMLInputElement',
  'HTMLSelectElement',
  'HTMLTextAreaElement',
  'HTMLButtonElement',
  'HTMLAnchorElement',
  'HTMLLabelElement',
  'SVGElement',
  'SVGSVGElement',
  'Event',
  'MouseEvent',
  'KeyboardEvent',
  'CustomEvent',
  'FocusEvent',
  'InputEvent',
  'SubmitEvent',
  'FormData',
  'MutationObserver',
] as const satisfies ReadonlyArray<keyof Window>;

const activeWindows: Window[] = [];
let previousGlobals: Map<string, PropertyDescriptor | undefined> | undefined;

function installGlobals(window: Window) {
  for (const key of GLOBAL_KEYS) {
    Object.defineProperty(globalThis, key, {
      value: window[key],
      configurable: true,
      writable: true,
    });
  }
}

function activateWindow(window: Window) {
  if (activeWindows.length === 0) {
    previousGlobals = new Map(GLOBAL_KEYS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  }

  activeWindows.push(window);
  installGlobals(window);
}

async function closeWindow(window: Window) {
  const activeIndex = activeWindows.lastIndexOf(window);
  if (activeIndex !== -1) {
    activeWindows.splice(activeIndex, 1);

    const newestWindow = activeWindows.at(-1);
    if (newestWindow) {
      installGlobals(newestWindow);
    } else if (previousGlobals) {
      for (const [key, descriptor] of previousGlobals) {
        if (descriptor) {
          Object.defineProperty(globalThis, key, descriptor);
        } else {
          Reflect.deleteProperty(globalThis, key);
        }
      }
      previousGlobals = undefined;
    }
  }

  await window.happyDOM.close();
}

/**
 * Renders an Astro component in a Node / Happy DOM environment using positional props and optional slots.
 * The returned result exposes a live container and a close() method for restoring globalThis and closing its window.
 *
 * @param Component - The Astro component to be rendered. This must extend the `AstroComponentFactory`.
 * @param args - Props to pass to the Astro component.
 * @return A promise that resolves to the rendered HTML, live container, document, window and close() method.
 * @see {@link https://angelika.me/2025/02/01/astro-component-unit-tests/ How to set up unit tests for Astro components}
 *  - which was the original source of inspiration for this implementation.
 */
export async function renderAstro<T extends AstroComponentFactory>(
  Component: T,
  ...args: RenderAstroArgs<T>
): Promise<RenderAstroResult> {
  const [props, slots, options = {}] = args;
  const { setup, ...containerOptions } = options;

  const containerInstance = await AstroContainer.create();
  const html = await containerInstance.renderToString(Component, {
    ...containerOptions,
    // biome-ignore lint/suspicious/noExplicitAny: AstroContainer expects generic Record props
    props: props as any,
    slots,
  });

  const window = new Window({ url: 'http://localhost:4321' });
  try {
    window.document.write(`<html lang="en"><body>${html}</body></html>`);
    await window.happyDOM.waitUntilComplete();

    const document = window.document as unknown as Document;
    activateWindow(window);
    await setup?.(document);

    let closePromise: Promise<void> | undefined;
    const close = () => {
      closePromise ??= closeWindow(window);
      return closePromise;
    };

    return {
      html,
      container: document.body as unknown as HTMLElement,
      document,
      window: window as unknown as RenderAstroWindow,
      close,
    };
  } catch (error) {
    try {
      await closeWindow(window);
    } catch (closeError) {
      throw new AggregateError([error, closeError], 'Failed to render Astro component and close its window');
    }
    throw error;
  }
}
