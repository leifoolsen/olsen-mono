// @vitest-environment node

import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { renderAstro } from './render-astro.js';
import type { RenderAstroOptions, RenderAstroOptionsArgs, RenderAstroResult } from './types.js';

/**
 * Creates an Astro renderer for testing components in a Node / Happy DOM environment.
 *
 * @returns An object with `render` and `cleanup` functions.
 */
export function createAstroRenderer() {
  const activeClosers: Array<() => Promise<void>> = [];

  /**
   * Renders an Astro component in a Node / Happy DOM environment.
   *
   * @param Component The Astro component to render.
   * @param args Options for rendering the component.
   * @returns An object with the rendered HTML, container, document, window, and close functions.
   */
  async function render<T extends AstroComponentFactory>(
    Component: T,
    ...args: RenderAstroOptionsArgs<T>
  ): Promise<RenderAstroResult> {
    const options = args[0] ?? ({} as RenderAstroOptions<T>);
    const { props, slots, setup, ...containerOptions } = options;
    const result = await renderAstro(Component, props, slots, { ...containerOptions, setup });
    activeClosers.push(result.close);
    return result;
  }

  /**
   * Cleans up all active renderers. Do NOT forget to call this when you are done with the test.
   */
  async function cleanup() {
    while (activeClosers.length > 0) {
      const close = activeClosers.pop();
      await close?.();
    }
  }

  return { render, cleanup };
}
