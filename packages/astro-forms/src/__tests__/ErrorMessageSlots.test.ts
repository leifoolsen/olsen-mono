// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { afterEach, assert, describe, expect, it } from 'vitest';
import Checkbox from '../Checkbox.astro';
import Combobox from '../Combobox.astro';
import InputSet from '../InputSet.astro';
import RadioSet from '../RadioSet.astro';
import SelectInput from '../SelectInput.astro';
import TextAreaInput from '../TextAreaInput.astro';
import TextInput from '../TextInput.astro';

const { render, cleanup } = createAstroRenderer();

const componentCases: {
  name: string;
  component: AstroComponentFactory;
  controlSelector: string;
  additionalProps?: Record<string, unknown>;
}[] = [
  { name: 'TextInput', component: TextInput, controlSelector: '[data-text-input]' },
  { name: 'TextAreaInput', component: TextAreaInput, controlSelector: '[data-textarea-input]' },
  { name: 'SelectInput', component: SelectInput, controlSelector: '[data-select-input]' },
  { name: 'Checkbox', component: Checkbox, controlSelector: '[data-checkbox-input]' },
  { name: 'Combobox', component: Combobox, controlSelector: '[data-combobox-input]' },
  {
    name: 'RadioSet',
    component: RadioSet,
    controlSelector: '[data-radio-set]',
    additionalProps: { name: 'choices' },
  },
  { name: 'InputSet', component: InputSet, controlSelector: '.form-input-set' },
];

describe.each(componentCases)('$name error-message slot', ({ component, controlSelector, additionalProps }) => {
  afterEach(async () => {
    await cleanup();
  });

  it('keeps invalid state when the provided error-message slot is empty', async () => {
    const { container } = await render(component, {
      props: {
        id: 'field',
        invalid: true,
        'aria-describedby': 'external-description',
        ...additionalProps,
      } as never,
      slots: { 'error-message': '<span><!-- empty --></span>' },
    });
    const control = container.querySelector<HTMLElement>(controlSelector);
    assert(control, 'Expected component control');

    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe('field-error external-description');
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('keeps invalid state when there is no error-message slot', async () => {
    const { container } = await render(component, {
      props: {
        id: 'field',
        invalid: true,
        'aria-describedby': 'external-description',
        ...additionalProps,
      } as never,
    });
    const control = container.querySelector<HTMLElement>(controlSelector);
    assert(control, 'Expected component control');

    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe('external-description');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it('renders meaningful error HTML unchanged and preserves external descriptions', async () => {
    const { container } = await render(component, {
      props: {
        id: 'field',
        'aria-invalid': 'true',
        'aria-describedby': 'external-description',
        ...additionalProps,
      } as never,
      slots: {
        'error-message': '<span data-state="error" title="a > b">Invalid <strong>entry</strong>.</span>',
      },
    });
    const control = container.querySelector<HTMLElement>(controlSelector);
    const alert = container.querySelector<HTMLElement>('[role="alert"]');
    assert(control, 'Expected component control');
    assert(alert, 'Expected error alert');
    const renderedMessage = alert.querySelector('span');
    assert(renderedMessage, 'Expected original message markup');

    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe('field-error external-description');
    expect(renderedMessage.getAttribute('title')).toBe('a > b');
    expect(alert.textContent?.trim()).toBe('Invalid entry.');
  });

  it('lets invalid=false override aria-invalid=true', async () => {
    const { container } = await render(component, {
      props: {
        id: 'field',
        invalid: false,
        'aria-invalid': 'true',
        ...additionalProps,
      } as never,
      slots: { 'error-message': '<span>Invalid entry</span>' },
    });
    const control = container.querySelector<HTMLElement>(controlSelector);
    assert(control, 'Expected component control');

    expect(control.getAttribute('aria-invalid')).not.toBe('true');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
