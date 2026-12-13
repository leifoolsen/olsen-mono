import type { ContainerRenderOptions } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

// biome-ignore lint/suspicious/noExplicitAny: Required for conditional type inference on Astro component props
export type ExtractAstroProps<T> = T extends (result: any, props: infer P, ...args: any[]) => any ? P : never;

type RequiredKeys<T> = {
  [K in keyof T]-?: Record<never, never> extends Pick<T, K> ? never : K;
}[keyof T];

type HasRequiredProps<T> = [RequiredKeys<T>] extends [never] ? false : true;

type PropsOption<T extends AstroComponentFactory> =
  HasRequiredProps<ExtractAstroProps<T>> extends true
    ? { props: ExtractAstroProps<T> }
    : { props?: ExtractAstroProps<T> };

type HappyDOMWindowGlobals = Pick<
  typeof globalThis,
  | 'HTMLElement'
  | 'HTMLDivElement'
  | 'HTMLFormElement'
  | 'HTMLInputElement'
  | 'HTMLSelectElement'
  | 'HTMLTextAreaElement'
  | 'HTMLButtonElement'
  | 'HTMLAnchorElement'
  | 'HTMLLabelElement'
  | 'SVGElement'
  | 'SVGSVGElement'
  | 'Event'
  | 'MouseEvent'
  | 'KeyboardEvent'
  | 'CustomEvent'
  | 'FocusEvent'
  | 'InputEvent'
  | 'SubmitEvent'
  | 'FormData'
  | 'MutationObserver'
>;

export type RenderAstroWindow = Window & HappyDOMWindowGlobals;

/**
 * Represents options for rendering an Astro component in a Node / Happy DOM environment.
 *
 * @property props - The props to pass to the component.
 * @property slots - The slots to pass to the component.
 * @property setup - A function to run after the component is rendered.
 */
export type RenderAstroOptions<T extends AstroComponentFactory> = Omit<ContainerRenderOptions, 'props' | 'slots'> &
  PropsOption<T> & {
    slots?: Record<string, string>;
    setup?: (document: Document) => void | Promise<void>;
  };

export type RenderAstroContextOptions = Omit<ContainerRenderOptions, 'props' | 'slots'> & {
  setup?: (document: Document) => void | Promise<void>;
};

export type RenderAstroArgs<T extends AstroComponentFactory> =
  HasRequiredProps<ExtractAstroProps<T>> extends true
    ? [props: ExtractAstroProps<T>, slots?: Record<string, string>, options?: RenderAstroContextOptions]
    : [props?: ExtractAstroProps<T>, slots?: Record<string, string>, options?: RenderAstroContextOptions];

export type RenderAstroOptionsArgs<T extends AstroComponentFactory> =
  HasRequiredProps<ExtractAstroProps<T>> extends true
    ? [options: RenderAstroOptions<T>]
    : [options?: RenderAstroOptions<T>];

/**
 * Represents the result of rendering an Astro component in a Node / Happy DOM environment.
 *
 * @property html - The rendered HTML string of the component.
 * @property container - The live body element containing the rendered component.
 * @property document - Represents any web page loaded in the browser.
 * @property window - The Window interface represents a window containing a DOM document.
 * @property close - Closes the Happy DOM window and restores globalThis overrides. Do NOT forget to call this when
 *                   you are done with the test.
 */
export type RenderAstroResult = {
  html: string;
  container: HTMLElement;
  document: Document;
  window: RenderAstroWindow;
  close: () => Promise<void>;
};
