// @vitest-environment node

import { experimental_AstroContainer as AstroContainer, type ContainerRenderOptions } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { Window } from 'happy-dom';

// biome-ignore lint/suspicious/noExplicitAny: any is ok here
type ExtractAstroProps<T> = T extends (result: any, props: infer P, ...args: any[]) => any ? P : never;

type RenderAstroOptions<T extends AstroComponentFactory> = Omit<ContainerRenderOptions, 'props'> & {
  props?: ExtractAstroProps<T>;
  /** Keep Happy DOM open for interactive script testing and bind DOM globals */
  interactive?: boolean;
};

/**
 * Represents the result of rendering an Astro component in a Node / Happy DOM environment.
 *
 * @property html - The rendered HTML string of the component.
 * @property container - The `DocumentFragment` containing the rendered component.
 * @property document - Represents any web page loaded in the browser.
 * @property window - The Window interface represents a window containing a DOM document.
 */
type RenderAstroResult = {
  html: string;
  container: DocumentFragment;
  document: Document;
  window: Window;
};

const DOM_GLOBALS = ['HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Event', 'CustomEvent'] as const;

/**
 * A factory for the Astro test renderer.
 */
export function createAstroRenderer() {
  const activeWindows: Window[] = [];
  let savedGlobals: Record<string, unknown> | null = null;

  /**
   * Renders an Astro component in a Node / Happy DOM environment and returns the rendered HTML along with the container.
   * The function tracks all open Happy DOM windows and globalThis overrides internally, exposing a single cleanup()
   * method to call once in afterEach.
   *
   * @param Component - The Astro component to be rendered. This must extend the `AstroComponentFactory`.
   * @param options - The options to be passed to the Astro component.
   * @return A promise that resolves to an object containing the rendered HTML as a string,
   *         the container as a `DocumentFragment`, the document object and the window object.
   * @see {@link https://angelika.me/2025/02/01/astro-component-unit-tests/ How to set up unit tests for Astro components}
   *  - which was the original source of inspiration for this implementation.
   */
  async function renderAstro<T extends AstroComponentFactory>(
    Component: T,
    options: RenderAstroOptions<T> = {},
  ): Promise<RenderAstroResult> {
    const { interactive = false, ...containerOptions } = options;
    const containerInstance = await AstroContainer.create();

    // biome-ignore lint/suspicious/noExplicitAny: any is ok here
    const html = await containerInstance.renderToString(Component, containerOptions as any);

    const window = new Window({ url: 'http://localhost:4321' });
    window.document.write(`<html lang="en"><body>${html}</body></html>`);
    await window.happyDOM.waitUntilComplete();

    const doc = window.document as unknown as Document;
    const template = doc.createElement('template');
    template.innerHTML = html;

    if (interactive) {
      if (!savedGlobals) {
        savedGlobals = Object.fromEntries(
          DOM_GLOBALS.map((key) => [key, (globalThis as Record<string, unknown>)[key]]),
        );
      }

      for (const key of DOM_GLOBALS) {
        (globalThis as Record<string, unknown>)[key] = (window as unknown as Record<string, unknown>)[key];
      }

      activeWindows.push(window);
    } else {
      await window.happyDOM.close();
    }

    return {
      html,
      container: template.content,
      document: doc,
      window,
    };
  }

  /**
   * Clea up after test.
   */
  async function cleanup() {
    if (savedGlobals) {
      Object.assign(globalThis, savedGlobals);
      savedGlobals = null;
    }

    while (activeWindows.length > 0) {
      const win = activeWindows.pop();
      await win?.happyDOM.close();
    }
  }

  return { renderAstro, cleanup };
}
