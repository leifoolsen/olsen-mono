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
  const pendingRenders = new Set<Promise<RenderAstroResult>>();

  /**
   * Renders an Astro component in a Node / Happy DOM environment.
   *
   * @param Component The Astro component to render.
   * @param args Options for rendering the component.
   * @returns An object with the rendered HTML, container, document, window, and close functions.
   */
  function render<T extends AstroComponentFactory>(
    Component: T,
    ...args: RenderAstroOptionsArgs<T>
  ): Promise<RenderAstroResult> {
    const options = args[0] ?? ({} as RenderAstroOptions<T>);
    const { props, slots, setup, ...containerOptions } = options;
    const renderPromise = renderAstro(
      Component,
      ...([props, slots, { ...containerOptions, setup }] as import('./types.js').RenderAstroArgs<T>),
    ).then((result) => {
      activeClosers.push(result.close);
      return result;
    });
    pendingRenders.add(renderPromise);
    void renderPromise.then(
      () => pendingRenders.delete(renderPromise),
      () => pendingRenders.delete(renderPromise),
    );
    return renderPromise;
  }

  /**
   * Cleans up all active renderers in LIFO order. Throws the close error or an AggregateError if multiple closes fail.
   * Do NOT forget to call this when you are done with the test.
   */
  async function cleanup() {
    const errors: unknown[] = [];

    while (pendingRenders.size > 0 || activeClosers.length > 0) {
      if (pendingRenders.size > 0) {
        await Promise.allSettled([...pendingRenders]);
        continue;
      }

      const close = activeClosers.pop();
      try {
        await close?.();
      } catch (error) {
        errors.push(error);
      }
    }

    if (errors.length === 1) {
      throw errors[0];
    }
    if (errors.length > 1) {
      throw new AggregateError(errors, 'Failed to close one or more Astro renderers');
    }
  }

  return { render, cleanup };
}
