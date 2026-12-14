// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import Badge from '../Badge.astro';

const { render, cleanup } = createAstroRenderer();

describe('Badge.astro', () => {
  afterEach(async () => {
    await cleanup();
  });

  describe('Basic rendering & variants', () => {
    it('renders default neutral badge attributes and classes', async () => {
      const { container } = await render(Badge, {});
      const badge = container.querySelector('[data-tag="badge"]');

      expect(badge).not.toBeNull();
      expect(badge?.tagName).toBe('SPAN');
      expect(badge?.classList.contains('badge')).toBe(true);
      expect(badge?.getAttribute('data-variant')).toBe('neutral');
      expect(badge?.hasAttribute('data-ghost')).toBe(false);
      expect(badge?.hasAttribute('data-size')).toBe(false); // 's' is omitted by default
      expect(badge?.getAttribute('role')).toBe('img');
    });

    it('applies custom variant, bordered, rectangular, size, and class props', async () => {
      const { container } = await render(Badge, {
        props: {
          bordered: true,
          class: 'custom-badge',
          rectangular: true,
          size: 'l',
          variant: 'success',
        },
      });
      const badge = container.querySelector('.badge');

      expect(badge?.getAttribute('data-variant')).toBe('success');
      expect(badge?.getAttribute('data-size')).toBe('l');
      expect(badge?.classList.contains('bordered')).toBe(true);
      expect(badge?.classList.contains('rectangular')).toBe(true);
      expect(badge?.classList.contains('custom-badge')).toBe(true);
    });

    it('swaps data-variant for data-ghost when ghost is true', async () => {
      const { container } = await render(Badge, {
        props: {
          ghost: true,
          variant: 'error',
        },
      });
      const badge = container.querySelector('.badge');

      expect(badge?.hasAttribute('data-variant')).toBe(false);
      expect(badge?.getAttribute('data-ghost')).toBe('error');
    });
  });

  describe('Slots & icon scaling', () => {
    it('adds pad-inline when default slot content is provided', async () => {
      const { container } = await render(Badge, {
        slots: {
          default: 'Active',
        },
      });
      const badge = container.querySelector('.badge');

      expect(badge?.classList.contains('pad-inline')).toBe(true);
      expect(badge?.querySelector('small')?.textContent?.trim()).toBe('Active');
    });

    it('adds downscale-icon when icon slot is provided without default text', async () => {
      const { container } = await render(Badge, {
        slots: {
          icon: '<svg data-test-icon></svg>',
        },
      });
      const iconWrapper = container.querySelector('.badge-icon');

      expect(iconWrapper).not.toBeNull();
      expect(iconWrapper?.classList.contains('downscale-icon')).toBe(true);
      expect(iconWrapper?.querySelector('[data-test-icon]')).not.toBeNull();
    });
  });
});
