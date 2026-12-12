// @vitest-environment node
import { createAstroRenderer } from '@olsen-mono/astro-test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import LinesIcon from '../LinesIcon.astro';
import type { LineSegment } from '../types';

const { render, cleanup } = createAstroRenderer();

describe('LinesIcon.astro', () => {
  afterEach(async () => {
    await cleanup();
  });

  const lines: LineSegment[] = [
    { x1: 4, y1: 12, x2: 20, y2: 12 },
    { x1: 12, y1: 4, x2: 12, y2: 20 },
    { x1: 6, y1: 6, x2: 18, y2: 18 },
    { x1: 6, y1: 18, x2: 18, y2: 6 },
  ];

  describe('basic rendering', () => {
    it('should render LinesIcon successfully', async () => {
      const { container } = await render(LinesIcon, {
        props: {
          name: 'asterisk-icon',
          lines,
          class: 'my-svg-icon',
        },
      });

      const svg = container.querySelector('svg');

      expect(svg).not.toBeNull();
      expect(svg?.outerHTML).toContain('<svg');
      expect(svg?.outerHTML).toContain('viewBox="0 0 24 24"');
      expect(svg?.outerHTML).toContain('stroke="currentColor"');
      expect(svg?.outerHTML).toContain('stroke-linecap="round"');
      expect(svg?.getAttribute('stroke-linejoin')).toBe('round');
      expect(svg?.getAttribute('class')).toBe('my-svg-icon');

      const renderedLines = svg?.querySelectorAll('line');
      expect(renderedLines).toHaveLength(lines.length);

      lines.forEach((line, index) => {
        expect(renderedLines?.item(index)?.getAttribute('vector-effect')).toBe('non-scaling-stroke');
        expect(renderedLines?.item(index)?.getAttribute('x1')).toBe(String(line.x1));
        expect(renderedLines?.item(index)?.getAttribute('y1')).toBe(String(line.y1));
        expect(renderedLines?.item(index)?.getAttribute('x2')).toBe(String(line.x2));
        expect(renderedLines?.item(index)?.getAttribute('y2')).toBe(String(line.y2));
      });
    });

    it('defaults to 1em when no size is provided and applies outer stroke-width', async () => {
      const lines = [{ x1: 4, y1: 12, x2: 20, y2: 12 }];

      const { container } = await render(LinesIcon, {
        props: {
          name: 'test-lines',
          lines,
          class: 'my-lines',
        },
      });

      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('width')).toBe('1em');
      expect(svg?.getAttribute('height')).toBe('1em');
      expect(svg?.getAttribute('stroke-width')).toBe('2');

      const line = svg?.querySelector('line');
      expect(line).not.toBeNull();
      expect(line?.hasAttribute('stroke-width')).toBe(false);
    });

    it('renders each line segment and keeps stroke behavior', async () => {
      const lines = [
        { x1: 4, y1: 12, x2: 20, y2: 12 },
        { x1: 12, y1: 4, x2: 12, y2: 20 },
      ];

      const { container } = await render(LinesIcon, {
        props: {
          lines,
          name: 'cross',
        },
      });

      const svg = container.querySelector('svg');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg?.querySelectorAll('line')).toHaveLength(2);
      expect(svg?.getAttribute('stroke-width')).toBe('2');
    });

    it('scales line coordinates when airy is true', async () => {
      const { container } = await render(LinesIcon, {
        props: {
          lines: [{ x1: 4, y1: 12, x2: 20, y2: 12 }],
          airy: true,
        },
      });

      const line = container.querySelector('svg line');
      expect(line?.getAttribute('x1')).toBe('6');
      expect(line?.getAttribute('y1')).toBe('12');
      expect(line?.getAttribute('x2')).toBe('18');
      expect(line?.getAttribute('y2')).toBe('12');
    });
  });
});
