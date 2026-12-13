// packages/astro-test-utils/src/__tests__/render-astro.test.ts
// @vitest-environment node
import { createServer } from 'node:http';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { render as astroRender, createComponent } from 'astro/runtime/server/index.js';
import type { Window as HappyDOMWindow } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { createAstroRenderer } from '../create-astro-renderer.ts';
import { renderAstro } from '../render-astro.ts';
import type { RenderAstroWindow } from '../types.js';

const DummyComponent = createComponent((_result, props: { label?: string }) => {
  return astroRender`<button type="button">${props.label ?? 'Click'}</button>`;
}, 'DummyComponent');

const RequiredPropsComponent = createComponent((_result, props: { title: string }) => {
  return astroRender`<h1>${props.title}</h1>`;
}, 'RequiredPropsComponent') as AstroComponentFactory &
  ((result: unknown, props: { title: string }, slots: unknown) => ReturnType<typeof astroRender>);

type OptionNamedProps = { props: string; slots: string; request: string; setup: string };

const OptionNamedPropsComponent = createComponent((_result, props: OptionNamedProps) => {
  return astroRender`<p>${props.props}|${props.slots}|${props.request}|${props.setup}</p>`;
}, 'OptionNamedPropsComponent') as AstroComponentFactory &
  ((result: unknown, props: OptionNamedProps, slots: unknown) => ReturnType<typeof astroRender>);

const requiredPropsTypeChecks = (renderer: ReturnType<typeof createAstroRenderer>) => {
  // @ts-expect-error Required component props must be supplied.
  void renderer.render(RequiredPropsComponent);
  // @ts-expect-error Required component props must not be empty.
  void renderer.render(RequiredPropsComponent, { props: {} });

  // @ts-expect-error Required component props must be supplied.
  void renderAstro(RequiredPropsComponent);
  // @ts-expect-error Required component props must not be empty.
  void renderAstro(RequiredPropsComponent, {});
  void renderAstro(RequiredPropsComponent, { title: 'Required' });
};

void requiredPropsTypeChecks;

function rejectCloseAfterClosing(window: RenderAstroWindow, error: Error) {
  const happyDOM = (window as unknown as HappyDOMWindow).happyDOM;
  const close = happyDOM.close.bind(happyDOM);
  return vi.spyOn(happyDOM, 'close').mockImplementation(async (...args) => {
    await close(...args);
    throw error;
  });
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('createAstroRenderer', () => {
  it('renders HTML, mounts into document, and runs setup callback', async () => {
    const { render, cleanup } = createAstroRenderer();
    const setupSpy = vi.fn();
    const clickSpy = vi.fn();

    try {
      const { html, container, document, window } = await render(DummyComponent, {
        props: { label: 'Submit' },
        setup: (mountedDocument) => {
          setupSpy(mountedDocument);
          mountedDocument.querySelector('button')?.addEventListener('click', clickSpy);
        },
      });

      expect(html).toContain('Submit');
      expect(container.querySelector('button')).toBe(document.querySelector('button'));
      expect(setupSpy).toHaveBeenCalledWith(document);
      expect(setupSpy).toHaveBeenCalledOnce();
      container.querySelector('button')?.dispatchEvent(new window.Event('click'));
      expect(clickSpy).toHaveBeenCalledOnce();
    } finally {
      await cleanup();
    }
    expect.assertions(5);
  });

  it('preserves positional props and slots while forwarding standalone context options', async () => {
    const renderToString = vi.spyOn(AstroContainer.prototype, 'renderToString');
    const setup = vi.fn();
    const props: OptionNamedProps = {
      props: 'props value',
      slots: 'slots value',
      request: 'request value',
      setup: 'setup value',
    };
    const slots = { default: '<span>default slot</span>', named: '<em>named slot</em>' };
    const request = new Request('https://example.com/standalone');
    let close: () => Promise<void> = async () => {};

    try {
      const result = await renderAstro(OptionNamedPropsComponent, props, slots, {
        request,
        params: { slug: 'standalone' },
        locals: { testValue: 'local' },
        routeType: 'page',
        partial: false,
        setup,
      });
      close = result.close;

      expect(result.html).toContain('props value|slots value|request value|setup value');
      expect(renderToString).toHaveBeenCalledWith(
        OptionNamedPropsComponent,
        expect.objectContaining({
          props,
          request,
          params: { slug: 'standalone' },
          locals: { testValue: 'local' },
          routeType: 'page',
          partial: false,
        }),
      );
      const renderOptions = renderToString.mock.calls[0]?.[1];
      expect(renderOptions).not.toHaveProperty('setup');
      expect(Object.keys(renderOptions?.slots ?? {}).sort()).toEqual(['default', 'named']);
      expect(String(renderOptions?.slots?.default)).toContain('default slot');
      expect(String(renderOptions?.slots?.named)).toContain('named slot');
      expect(setup).toHaveBeenCalledWith(result.document);
    } finally {
      await close();
      renderToString.mockRestore();
    }
  });

  it('restores original globalThis descriptors after cleanup()', async () => {
    const originalEvent = globalThis.Event;
    expect('HTMLElement' in globalThis).toBe(false);

    const { render, cleanup } = createAstroRenderer();

    try {
      const { window } = await render(DummyComponent);

      expect(globalThis.HTMLElement).toBe(window.HTMLElement);
      expect(globalThis.HTMLDivElement).toBe(window.HTMLDivElement);
      expect(globalThis.document).toBe(window.document);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      await cleanup();
    }

    expect('HTMLElement' in globalThis).toBe(false);
    expect('document' in globalThis).toBe(false);
    expect(globalThis.Event).toBe(originalEvent);
    expect.assertions(8);
  });

  it('keeps Node event and request globals native while window constructors handle DOM events and forms', async () => {
    const nativeGlobals = {
      Event: globalThis.Event,
      EventTarget: globalThis.EventTarget,
      AbortSignal: globalThis.AbortSignal,
      FormData: globalThis.FormData,
      Request: globalThis.Request,
      fetch: globalThis.fetch,
    };
    const { render, cleanup } = createAstroRenderer();
    const server = createServer((_request, response) => {
      response.end('received');
    });

    try {
      const { window, document } = await render(DummyComponent);

      expect(globalThis.Event).toBe(nativeGlobals.Event);
      expect(globalThis.EventTarget).toBe(nativeGlobals.EventTarget);
      expect(globalThis.AbortSignal).toBe(nativeGlobals.AbortSignal);
      expect(globalThis.FormData).toBe(nativeGlobals.FormData);
      expect(globalThis.Request).toBe(nativeGlobals.Request);
      expect(globalThis.fetch).toBe(nativeGlobals.fetch);

      const target = new EventTarget();
      const eventListener = vi.fn();
      target.addEventListener('native-event', eventListener);
      expect(() => target.dispatchEvent(new Event('native-event'))).not.toThrow();
      expect(eventListener).toHaveBeenCalledOnce();

      const controller = new AbortController();
      const abortListener = vi.fn();
      controller.signal.addEventListener('abort', abortListener);
      controller.abort();
      expect(abortListener).toHaveBeenCalledOnce();

      const form = document.createElement('form');
      form.innerHTML = '<input name="browserField" value="browser value">';
      const browserFormData = new window.FormData(form);
      expect(browserFormData.get('browserField')).toBe('browser value');

      const button = document.querySelector('button');
      const clickListener = vi.fn();
      button?.addEventListener('click', clickListener);
      button?.dispatchEvent(new window.Event('click'));
      expect(clickListener).toHaveBeenCalledOnce();

      const formData = new FormData();
      formData.append('field', 'value');
      const request = new Request('http://127.0.0.1/', { method: 'POST', body: formData });
      expect((await request.formData()).get('field')).toBe('value');

      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Expected an ephemeral HTTP server port');

      const response = await fetch(
        new Request(`http://127.0.0.1:${address.port}/`, { method: 'POST', body: formData }),
      );
      expect(await response.text()).toBe('received');
    } finally {
      await cleanup();
      if (server.listening) {
        await new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
    }

    expect(globalThis.Event).toBe(nativeGlobals.Event);
    expect(globalThis.FormData).toBe(nativeGlobals.FormData);
    expect(globalThis.Request).toBe(nativeGlobals.Request);
    expect(globalThis.fetch).toBe(nativeGlobals.fetch);
  });

  it('waits for an in-flight render before closing its window and restoring globals', async () => {
    const originalEvent = globalThis.Event;
    const { render, cleanup } = createAstroRenderer();
    const setupStarted = createDeferred<void>();
    const finishSetup = createDeferred<void>();
    let cleanupResolved = false;
    const renderPromise = render(DummyComponent, {
      setup: async () => {
        setupStarted.resolve();
        await finishSetup.promise;
      },
    });

    try {
      await setupStarted.promise;

      const cleanupPromise = cleanup().then(() => {
        cleanupResolved = true;
      });
      await Promise.resolve();

      expect(cleanupResolved).toBe(false);

      finishSetup.resolve();
      const result = await renderPromise;
      await cleanupPromise;

      expect(result.window.closed).toBe(true);
      expect('HTMLElement' in globalThis).toBe(false);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      finishSetup.resolve();
      const result = await renderPromise;
      await cleanup();
      await result.close();
    }
  });

  it('continues waiting for renders started while cleanup is closing windows', async () => {
    const { render, cleanup } = createAstroRenderer();
    const first = await render(DummyComponent);
    const happyDOM = (first.window as unknown as HappyDOMWindow).happyDOM;
    const close = happyDOM.close.bind(happyDOM);
    const closeStarted = createDeferred<void>();
    const finishClose = createDeferred<void>();
    const closeSpy = vi.spyOn(happyDOM, 'close').mockImplementation(async (...args) => {
      closeStarted.resolve();
      await finishClose.promise;
      await close(...args);
    });
    const setupStarted = createDeferred<void>();
    const finishSetup = createDeferred<void>();
    let secondRender: ReturnType<typeof render> | undefined;
    let cleanupResolved = false;

    try {
      const cleanupPromise = cleanup().then(() => {
        cleanupResolved = true;
      });
      await closeStarted.promise;

      secondRender = render(DummyComponent, {
        setup: async () => {
          setupStarted.resolve();
          await finishSetup.promise;
        },
      });
      await setupStarted.promise;
      finishClose.resolve();
      await Promise.resolve();

      expect(cleanupResolved).toBe(false);

      finishSetup.resolve();
      const second = await secondRender;
      await cleanupPromise;

      expect(first.window.closed).toBe(true);
      expect(second.window.closed).toBe(true);
      expect('HTMLElement' in globalThis).toBe(false);
    } finally {
      finishClose.resolve();
      finishSetup.resolve();
      const second = await secondRender?.catch(() => undefined);
      await second?.close();
      closeSpy.mockRestore();
      await cleanup();
    }
  });

  it('waits for a failed in-flight render without rejecting cleanup', async () => {
    const originalEvent = globalThis.Event;
    const { render, cleanup } = createAstroRenderer();
    const setupStarted = createDeferred<void>();
    const finishSetup = createDeferred<void>();
    const setupError = new Error('setup failed');
    let failedWindow: RenderAstroWindow | undefined;
    let cleanupResolved = false;
    const renderPromise = render(DummyComponent, {
      setup: async () => {
        failedWindow = globalThis.window as unknown as RenderAstroWindow;
        setupStarted.resolve();
        await finishSetup.promise;
        throw setupError;
      },
    });

    try {
      await setupStarted.promise;

      const cleanupPromise = cleanup().then(() => {
        cleanupResolved = true;
      });
      await Promise.resolve();

      expect(cleanupResolved).toBe(false);

      finishSetup.resolve();
      await expect(renderPromise).rejects.toBe(setupError);
      await expect(cleanupPromise).resolves.toBeUndefined();

      expect(failedWindow?.closed).toBe(true);
      expect('HTMLElement' in globalThis).toBe(false);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      finishSetup.resolve();
      await renderPromise.catch(() => undefined);
      await cleanup();
    }
  });

  it('forwards Astro container options', async () => {
    const renderToString = vi.spyOn(AstroContainer.prototype, 'renderToString');
    const { render, cleanup } = createAstroRenderer();
    const request = new Request('https://example.com/forms?source=test');
    const setup = vi.fn();

    try {
      await render(DummyComponent, {
        props: { label: 'Context' },
        request,
        params: { slug: 'form' },
        locals: { testValue: 'local' },
        routeType: 'page',
        partial: false,
        setup,
      });

      expect(renderToString).toHaveBeenCalledWith(
        DummyComponent,
        expect.objectContaining({
          request,
          params: { slug: 'form' },
          locals: { testValue: 'local' },
          routeType: 'page',
          partial: false,
        }),
      );
      expect(renderToString.mock.calls[0]?.[1]).not.toHaveProperty('setup');
      expect(setup).toHaveBeenCalledOnce();
    } finally {
      renderToString.mockRestore();
      await cleanup();
    }
    expect.assertions(3);
  });

  it('restores the previous active window and closes the window when setup throws', async () => {
    const { render, cleanup } = createAstroRenderer();
    const activeRender = await render(DummyComponent);
    const setupError = new Error('setup failed');
    let failedWindow: Window | undefined;

    try {
      await expect(
        render(DummyComponent, {
          setup: () => {
            failedWindow = globalThis.window;
            throw setupError;
          },
        }),
      ).rejects.toBe(setupError);

      expect(failedWindow?.closed).toBe(true);
      expect(globalThis.window).toBe(activeRender.window);
      expect(globalThis.document).toBe(activeRender.document);
    } finally {
      await cleanup();
    }

    expect(activeRender.window.closed).toBe(true);
    expect('HTMLElement' in globalThis).toBe(false);
    expect('document' in globalThis).toBe(false);
    expect.assertions(7);
  });

  it('preserves the newest active globals when cleanup follows an out-of-order close', async () => {
    const originalEvent = globalThis.Event;
    const { render, cleanup } = createAstroRenderer();
    try {
      const first = await render(DummyComponent);
      const second = await render(DummyComponent);

      await first.close();

      expect(globalThis.HTMLElement).toBe(second.window.HTMLElement);

      await cleanup();

      expect(first.window.closed).toBe(true);
      expect(second.window.closed).toBe(true);

      expect('HTMLElement' in globalThis).toBe(false);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      await cleanup();
    }
  });

  it('closes multiple rendered windows in LIFO order and restores globals', async () => {
    const originalEvent = globalThis.Event;
    const { render, cleanup } = createAstroRenderer();
    try {
      const first = await render(DummyComponent, { props: { label: 'First' } });
      const second = await render(DummyComponent, { props: { label: 'Second' } });

      expect(globalThis.HTMLElement).toBe(second.window.HTMLElement);

      await cleanup();

      expect(first.window.closed).toBe(true);
      expect(second.window.closed).toBe(true);
      expect('HTMLElement' in globalThis).toBe(false);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      await cleanup();
    }
  });

  it('continues closing windows after one close fails and restores globals', async () => {
    const originalEvent = globalThis.Event;
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const { render, cleanup } = createAstroRenderer();
    let closeSpy: ReturnType<typeof rejectCloseAfterClosing> | undefined;

    try {
      const first = await render(DummyComponent);
      const second = await render(DummyComponent);
      const closeError = new Error('second close failed');
      closeSpy = rejectCloseAfterClosing(second.window, closeError);

      await expect(cleanup()).rejects.toBe(closeError);

      expect(first.window.closed).toBe(true);
      expect(second.window.closed).toBe(true);
      expect(Object.getOwnPropertyDescriptor(globalThis, 'window')).toEqual(originalWindow);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      closeSpy?.mockRestore();
      await cleanup();
    }
  });

  it('aggregates multiple close failures after attempting every close', async () => {
    const originalEvent = globalThis.Event;
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const { render, cleanup } = createAstroRenderer();
    const closeSpies: Array<ReturnType<typeof rejectCloseAfterClosing>> = [];

    try {
      const first = await render(DummyComponent);
      const second = await render(DummyComponent);
      const firstError = new Error('first close failed');
      const secondError = new Error('second close failed');
      closeSpies.push(rejectCloseAfterClosing(first.window, firstError));
      closeSpies.push(rejectCloseAfterClosing(second.window, secondError));

      let cleanupError: unknown;
      try {
        await cleanup();
      } catch (error) {
        cleanupError = error;
      }

      expect(cleanupError).toBeInstanceOf(AggregateError);
      expect((cleanupError as AggregateError).errors).toEqual([secondError, firstError]);
      expect(first.window.closed).toBe(true);
      expect(second.window.closed).toBe(true);
      expect(Object.getOwnPropertyDescriptor(globalThis, 'window')).toEqual(originalWindow);
      expect(globalThis.Event).toBe(originalEvent);
    } finally {
      // biome-ignore lint/suspicious/useIterableCallbackReturn: Accepting the iterable callback return is intentional here.
      closeSpies.forEach((closeSpy) => closeSpy.mockRestore());
      await cleanup();
    }
  });

  it('is idempotent when close() and cleanup() are both called', async () => {
    const { render, cleanup } = createAstroRenderer();
    try {
      const { close } = await render(DummyComponent);

      await expect(close()).resolves.toBeUndefined();
      await expect(close()).resolves.toBeUndefined();
      await expect(cleanup()).resolves.toBeUndefined();
    } finally {
      await cleanup();
    }
  });
});
