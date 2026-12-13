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

  describe('WCAG & ARIA rendering', () => {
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

    it('omits aria-invalid and alert when invalid is true without an error-message slot', async () => {
      const { input, alert } = await createFixture({
        id: 'name',
        label: 'Name',
        invalid: true,
      });

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(alert).toBeNull();
    });
  });

  describe('Client interactions', () => {
    it('clears value, focuses input, hides alert, and updates aria-describedby when clear button is clicked', async () => {
      const { document, input, clearButton, alert } = await createFixture(
        { id: 'username', label: 'Username', invalid: true, value: 'Lorem Ipsum' },
        {
          description: '<span>Helper text</span>',
          'error-message': '<span>The input is not valid.</span>',
        },
      );

      assert(alert, 'Expected alert element');
      assert(clearButton, 'Expected clear button');

      clearButton.click();

      expect(input.value).toBe('');
      expect(document.activeElement).toBe(input);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBe('username-description');
      expect(alert.hidden).toBe(true);
    });

    it('clears error state as soon as the user modifies the input value', async () => {
      const { input, alert } = await createFixture(
        { id: 'city', label: 'City', invalid: true, value: 'Oslo' },
        { 'error-message': '<span>Invalid city</span>' },
      );

      assert(alert, 'Expected alert element');

      input.value = 'Arendal';

      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
      expect(alert.hidden).toBe(true);
    });

    it('focuses the search input when clicking the search icon', async () => {
      const { input, inputControl } = await createFixture({
        id: 'query',
        label: 'Search',
        type: 'search',
      });

      const searchIcon = inputControl.querySelector<HTMLElement>('[data-search]');

      assert(searchIcon, 'No search icon');

      searchIcon.dispatchEvent(new Event('click', { bubbles: true }));

      expect(document.activeElement).toBe(input);
    });
  });
});
