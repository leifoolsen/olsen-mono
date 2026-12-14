// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import Chip from '../Chip.astro';

const { render, cleanup } = createAstroRenderer();

describe('Chip.astro', () => {
  afterEach(async () => {
    await cleanup();
  });

  describe('Button chip (default)', () => {
    it('renders a <button type="button"> by default', async () => {
      const { container } = await render(Chip, {
        props: {
          name: 'filter',
          value: 'active',
        },
      });
      const chip = container.querySelector('[data-tag="button"]');

      expect(chip).not.toBeNull();
      expect(chip?.tagName).toBe('BUTTON');
      expect(chip?.getAttribute('type')).toBe('button');
      expect(chip?.getAttribute('name')).toBe('filter');
      expect(chip?.getAttribute('value')).toBe('active');
      expect(chip?.getAttribute('data-variant')).toBe('neutral');
    });

    it('sets disabled attribute and preserves an icon-only accessible name', async () => {
      const { container } = await render(Chip, {
        props: {
          'aria-label': 'Refresh filters',
          disabled: true,
        },
      });
      const chip = container.querySelector<HTMLButtonElement>('[data-tag="button"]');

      expect(chip?.hasAttribute('disabled')).toBe(true);
      expect(chip?.getAttribute('aria-label')).toBe('Refresh filters');
    });

    it('supports an explicit button type', async () => {
      const { container } = await render(Chip, {
        props: {
          type: 'button',
        },
      });
      expect(container.querySelector('[data-tag="button"]')?.tagName).toBe('BUTTON');
    });
  });

  describe('Link chip', () => {
    it('renders an <a> tag when type=link', async () => {
      const { container } = await render(Chip, {
        props: {
          href: '/tags/astro',
          type: 'link',
        },
      });
      const chip = container.querySelector('[data-tag="link"]');

      expect(chip).not.toBeNull();
      expect(chip?.tagName).toBe('A');
      expect(chip?.getAttribute('href')).toBe('/tags/astro');
      expect(chip?.hasAttribute('rel')).toBe(false);
    });

    it('adds rel="noopener noreferrer" and an external icon when target="_blank"', async () => {
      const { container } = await render(Chip, {
        props: {
          href: 'https://astro.build',
          target: '_blank',
          type: 'link',
        },
      });
      const chip = container.querySelector('[data-tag="link"]');

      expect(chip?.getHTML()).toContain('(opens in a new window)');
      expect(chip?.getAttribute('target')).toBe('_blank');
      expect(chip?.getAttribute('rel')).toBe('noopener noreferrer');
      expect(chip?.querySelector('svg')).not.toBeNull();
    });

    it('preserves custom rel tokens and always adds both safe tokens', async () => {
      const { container } = await render(Chip, {
        props: {
          href: 'https://astro.build',
          rel: 'author opener nofollow',
          target: '_blank',
          type: 'link',
        },
      });
      const chip = container.querySelector('[data-tag="link"]');
      const tokens = chip?.getAttribute('rel')?.split(/\s+/);

      expect(tokens).toContain('author');
      expect(tokens).toContain('opener');
      expect(tokens).toContain('nofollow');
      expect(tokens).toContain('noopener');
      expect(tokens).toContain('noreferrer');
    });

    it('removes href and sets aria-disabled and tabindex="-1" when disabled', async () => {
      const { container } = await render(Chip, {
        props: {
          disabled: true,
          href: '/tags/astro',
          type: 'link',
        },
      });
      const chip = container.querySelector('[data-tag="link"]');

      expect(chip?.hasAttribute('href')).toBe(false);
      expect(chip?.getAttribute('aria-disabled')).toBe('true');
      expect(chip?.getAttribute('tabindex')).toBe('-1');
    });

    it('renders ghost links with ghost styling attributes', async () => {
      const { container } = await render(Chip, {
        props: {
          ghost: true,
          href: '/tags/astro',
          type: 'link',
        },
      });
      const chip = container.querySelector('[data-tag="link"]');

      expect(chip?.hasAttribute('data-ghost')).toBe(true);
    });
  });

  describe('Input chips (checkbox & radio)', () => {
    it('renders a <label> wrapping a visually hidden checkbox input', async () => {
      const { container } = await render(Chip, {
        props: {
          checked: true,
          name: 'category',
          type: 'checkbox',
          value: 'news',
        },
      });
      const label = container.querySelector('[data-tag="checkbox"]');
      const input = label?.querySelector<HTMLInputElement>('input[type="checkbox"]');

      expect(label?.tagName).toBe('LABEL');
      expect(input).not.toBeNull();
      expect(input?.classList.contains('sr-only')).toBe(true);
      expect(input?.getAttribute('name')).toBe('category');
      expect(input?.getAttribute('value')).toBe('news');
      expect(input?.hasAttribute('checked')).toBe(true);
      expect(label?.querySelector('.chip-mark')).not.toBeNull();
    });

    it('renders a radio chip and propagates disabled to the inner input', async () => {
      const { container } = await render(Chip, {
        props: {
          disabled: true,
          name: 'sort',
          type: 'radio',
          value: 'asc',
        },
      });
      const label = container.querySelector('[data-tag="radio"]');
      const input = label?.querySelector<HTMLInputElement>('input[type="radio"]');

      expect(label?.tagName).toBe('LABEL');
      expect(input?.hasAttribute('disabled')).toBe(true);
    });

    it('forwards aria-label, aria-describedby, and aria-invalid to the inner input', async () => {
      const { container } = await render(Chip, {
        props: {
          'aria-label': 'Choose news',
          'aria-describedby': 'category-help',
          'aria-invalid': 'true',
          type: 'checkbox',
        },
      });
      const label = container.querySelector('[data-tag="checkbox"]');
      const input = label?.querySelector<HTMLInputElement>('input[type="checkbox"]');

      expect(input?.getAttribute('aria-label')).toBe('Choose news');
      expect(input?.getAttribute('aria-describedby')).toBe('category-help');
      expect(input?.getAttribute('aria-invalid')).toBe('true');
      expect(label?.hasAttribute('aria-label')).toBe(false);
      expect(label?.hasAttribute('aria-describedby')).toBe(false);
      expect(label?.hasAttribute('aria-invalid')).toBe(false);
    });
  });

  describe('Dismissible chip', () => {
    it('renders a <span> with an inner dismiss button carrying name and value', async () => {
      const { container } = await render(Chip, {
        props: {
          name: 'remove-tag',
          type: 'dismissible',
          value: 'tag-1',
        },
      });
      const chip = container.querySelector('[data-tag="dismissible"]');
      const closeBtn = chip?.querySelector<HTMLButtonElement>('button.chip-close');

      expect(chip?.tagName).toBe('SPAN');
      expect(closeBtn).not.toBeNull();
      expect(closeBtn?.getAttribute('type')).toBe('button');
      expect(closeBtn?.getAttribute('name')).toBe('remove-tag');
      expect(closeBtn?.getAttribute('value')).toBe('tag-1');
      expect(closeBtn?.getAttribute('aria-label')).toBe('Dismiss');
    });

    it('allows overriding the default close icon via the close slot', async () => {
      const { html } = await render(Chip, {
        props: { type: 'dismissible' },
        slots: {
          close: '<span data-custom-close>X</span>',
          default: 'Filter',
        },
      });

      expect(html).toContain('data-custom-close');
      expect(html).toMatch(/<small\b[^>]*>Filter<\/small>/i);
    });

    it('has own dismiss label', async () => {
      const { html } = await render(Chip, {
        props: { type: 'dismissible', dismissLabel: 'Dismiss this filter value!' },
        slots: {
          close: '<span data-custom-close>X</span>',
          default: 'Filter',
        },
      });

      expect(html).toContain('data-custom-close');
      expect(html).toMatch(/<small\b[^>]*>Filter<\/small>/i);
      expect(html).toContain('aria-label="Dismiss this filter value!"');
    });

    it('has a close button when disabled', async () => {
      const { container } = await render(Chip, {
        props: {
          disabled: true,
          type: 'dismissible',
        },
      });
      const closeBtn = container.querySelector<HTMLButtonElement>('button.chip-close');

      expect(closeBtn?.hasAttribute('disabled')).toBe(true);
    });
  });
});
