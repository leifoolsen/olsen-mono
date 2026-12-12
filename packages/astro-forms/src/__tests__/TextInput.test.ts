// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';
import { afterEach, assert, describe, expect, it } from 'vitest';
import TextInput from '../TextInput.astro';
import { setupTextInputFields } from '../text-input.ts';

const { render, cleanup } = createAstroRenderer();

const originalDomGlobals = {
  HTMLElement: globalThis.HTMLElement,
  HTMLInputElement: globalThis.HTMLInputElement,
  Event: globalThis.Event,
};

async function renderInteractiveTextInput(props: Record<string, unknown>, slots: Record<string, string> = {}) {
  const container = await AstroContainer.create();
  const html = await container.renderToString(TextInput, { props, slots });

  const window = new Window({ url: 'http://localhost:4321' });
  window.document.write(`<html lang="en"><body>${html}</body></html>`);
  await window.happyDOM.waitUntilComplete();

  // Bridge Happy DOM's custom types to TypeScript's standard lib.dom.d.ts Document
  const doc = window.document as unknown as Document;

  Object.assign(globalThis, {
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    Event: window.Event,
  });

  setupTextInputFields(doc);

  return {
    window,
    document: doc,
    input: doc.querySelector('input'),
    clearButton: doc.querySelector<HTMLButtonElement>('[data-clear]'),
    alert: doc.querySelector<HTMLElement>('[role="alert"]'),
  };
}

afterEach(() => {
  Object.assign(globalThis, originalDomGlobals);
});

function createFixture(document: Document) {
  const input = document.querySelector<HTMLInputElement>('[data-text-input]');
  assert(input, 'No input');

  const inputGroup = input.closest('.form-input-group');
  assert(inputGroup, 'No input group');

  const inputControl = input.closest('.form-input-control');
  assert(inputControl, 'No input control');

  // const clearButton = inputGroup.querySelector<HTMLButtonElement>('[data-clear]');
  // const infoButton = inputGroup.querySelector<HTMLButtonElement>('.form-tool-button');
  // const alert = inputGroup.querySelector<HTMLElement>('[role="alert"]');

  setupTextInputFields(document);
}

describe('TextInput.astro', () => {
  afterEach(async () => {
    await cleanup();
  });

  describe('WCAG & ARIA rendering', () => {
    it('links description and error message via aria-describedby when invalid', async () => {
      const { container } = await render(TextInput, {
        props: {
          id: 'email',
          invalid: true,
          label: 'Name',
          value: 'test',
        },
        slots: {
          description: '<span>Enter your work email</span>',
          'error-message': '<span>The input is not valid.</span>',
        },
        setup: createFixture,
      });

      const input = container.querySelector('input');
      const desc = container.querySelector('.form-description-popover');
      const alert = container.querySelector<HTMLElement>('[role="alert"]');

      assert(input, 'No input');
      assert(desc, 'No input');
      assert(alert, 'No alert');

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('email-error email-description');
      expect(alert.textContent).toContain('The input is not valid.');
    });

    it('omits aria-invalid and alert when invalid is true without an error-message slot', async () => {
      const { input, alert, window } = await renderInteractiveTextInput({
        id: 'name',
        label: 'Name',
        invalid: true,
      });

      assert(input, 'No input');

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(alert).toBeNull();

      await window.happyDOM.close();
    });
  });

  describe('Client interactions', () => {
    it('clears value, focuses input, hides alert, and updates aria-describedby when clear button is clicked', async () => {
      const { input, clearButton, alert, document, window } = await renderInteractiveTextInput(
        { id: 'username', label: 'Username', invalid: true, value: 'Lorem Ipsum' },
        {
          description: '<span>Helper text</span>',
          'error-message': '<span>The input is not valid.</span>',
        },
      );

      assert(input, 'No input');
      assert(alert, 'No alert');
      assert(clearButton, 'No clear button');

      clearButton.click();

      expect(input.value).toBe('');
      expect(document.activeElement).toBe(input);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBe('username-description');
      expect(alert.hidden).toBe(true);

      await window.happyDOM.close();
    });

    it('clears error state as soon as the user modifies the input value', async () => {
      const { input, alert, window } = await renderInteractiveTextInput(
        { id: 'city', label: 'City', invalid: true, value: 'Oslo' },
        { 'error-message': '<span>Invalid city</span>' },
      );

      assert(input, 'No input');
      assert(alert, 'No alert');

      input.value = 'Arendal';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
      expect(alert.hidden).toBe(true);

      await window.happyDOM.close();
    });

    it('focuses the search input when clicking the search icon', async () => {
      const { input, document, window } = await renderInteractiveTextInput({
        id: 'query',
        label: 'Search',
        type: 'search',
      });

      const searchIcon = document.querySelector<HTMLElement>('[data-search]');

      assert(searchIcon, 'No search icon');

      searchIcon.dispatchEvent(new Event('click', { bubbles: true }));

      expect(document.activeElement).toBe(input);

      await window.happyDOM.close();
    });
  });
});
