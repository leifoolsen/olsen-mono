// packages/astro-forms/src/text-inputs.ts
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
