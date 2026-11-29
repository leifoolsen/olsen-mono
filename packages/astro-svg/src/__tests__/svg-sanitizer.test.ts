// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { formatSize, formatStyle, sanitizeAttribute, sanitizeSvg } from '../svg-sanitizer';

describe('svg-sanitizer', () => {
  describe('sanitizeSvg', () => {
    it('removes <script> blocks', () => {
      const raw =
        '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
        '<script>alert(1)</script>' +
        '<!-- Grouping two circles and applying shared styles and a translation -->' +
        '<g fill="white" stroke="green" stroke-width="3" transform="translate(10, 10)">' +
        '<circle cx="20" cy="20" r="15" />' +
        '<circle cx="60" cy="20" r="15" />' +
        '</g>' +
        '</svg>';

      const out = sanitizeSvg(raw);
      expect(out).not.toContain('<script');
      expect(out).toContain(out.match(/<g(?:\s[^>]*)?>([\s\S]*?)<\/g>/g)?.join(''));
    });

    it('removes <foreignObject> blocks', () => {
      const raw = '<svg><foreignObject><div><img src=x onerror=alert(1) /></div></foreignObject><path /></svg>';
      const out = sanitizeSvg(raw);
      expect(out).not.toContain('<foreignObject');
      expect(out).not.toContain('alert(1)');
      expect(out).toContain('<path');
    });

    it('removes comments', () => {
      const out = sanitizeSvg('<svg><circle cx="20" cy="20" r="15" /><!-- removed --></svg>');
      expect(out).not.toContain('<!--');
    });

    it('removes inline event handler attributes regardless of casing or quoting', () => {
      const inputs = [
        '<svg><g onclick="alert(1)">X</g></svg>',
        "<svg><g ONCLICK = 'alert(1)'>X</g></svg>",
        '<svg><g onmouseover=alert(1)>X</g></svg>',
      ];

      for (const raw of inputs) {
        const out = sanitizeSvg(raw);
        expect(out).not.toMatch(/\bon[a-z]+\s*=/i);
        expect(out).not.toContain('alert(1)');
      }
    });

    it('removes unsupported tags and attributes', () => {
      const raw =
        '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
        '<javascript>alert(1)</javascript><vbscript>alert(1)</vbscript>' +
        '<g vbscript fill="white" stroke="green" other="bad">' +
        '<circle javascript cx="20" cy="20" r="15" />' +
        '</g></svg>';
      const out = sanitizeSvg(raw);
      expect(out).not.toContain('javascript');
      expect(out).not.toContain('vbscript');
      expect(out).not.toContain('other=');
    });

    it('removes dangerous embedded-document elements and their contents', () => {
      const out = sanitizeSvg(
        '<svg><iframe>iframe text</iframe><object>object text</object><embed>embed text</embed><path /></svg>',
      );
      expect(out).not.toContain('iframe text');
      expect(out).not.toContain('object text');
      expect(out).toContain('<svg>embed text<path></path></svg>');
      expect(out).toContain('<path');
    });

    it('handles empty / falsy input gracefully', () => {
      expect(sanitizeSvg('')).toBe('');
      // biome-ignore lint/suspicious/noExplicitAny: any is acceptable in testing
      expect(sanitizeSvg(null as any)).toBe(null as any);
    });

    it('removes dangerous URL schemes and keeps same-document use fragments', () => {
      const raw =
        '<svg><use href="#valid-icon" />' +
        '<use href="javascript:alert(1)" /><use href="data:image/svg+xml,evil" />' +
        '<use href="https://evil.example/icon.svg#id" /><use href="//evil.example/icon.svg#id" />' +
        '<use href="relative.svg#id" /><use xlink:href="#legacy-icon" />' +
        '<g /></svg>';
      const out = sanitizeSvg(raw);
      expect(out).toContain('href="#valid-icon"');
      expect(out).toContain('xlink:href="#legacy-icon"');
      expect(out).not.toMatch(/(?:javascript:|data:|https:|\/\/evil|relative\.svg)/i);
    });

    it('allows only local url(#id) references in presentation attributes', () => {
      const raw =
        '<svg><defs><linearGradient id="local-grad"><stop offset="0" /></linearGradient></defs>' +
        '<rect fill="url(#local-grad)" stroke="url(\'#local-grad\')" ' +
        'clip-path="url(https://evil.example/clip.svg#id)" mask="url(//evil.example/mask)" /></svg>';
      const out = sanitizeSvg(raw);
      expect(out).toContain('fill="url(#local-grad)"');
      expect(out).toContain('stroke="url(\'#local-grad\')"');
      expect(out).not.toContain('evil.example');
    });

    it('removes unsafe inline CSS, including escaped and comment-obfuscated tokens', () => {
      const raw =
        '<svg><path style="fill: red; background: u\\72l(https://evil.example/a)" />' +
        '<path style="fill: red; background: url(https://evil.example/a)" />' +
        '<path style="fill: red; behavior: url(#x)" /></svg>';
      const out = sanitizeSvg(raw);
      expect(out).not.toContain('evil.example');
      expect(out).not.toContain('behavior:');
      expect(out).not.toContain('fill: red');
    });

    it('rejects attributes when unsafe declarations are present', () => {
      const raw =
        '<svg><path style="fill: red; background: u\\72l(https://evil.example/a)" />' +
        '<path style="fill: red; background: url(https://evil.example/a)" />' +
        '<path style="fill: red; behavior: url(#x)" /></svg>';
      const out = sanitizeSvg(raw);
      expect(out).toBe('<svg><path></path><path></path><path></path></svg>');
    });

    it('preserves ordinary safe SVG content and data attributes', () => {
      const raw =
        '<svg viewBox="0 0 24 24" data-svg="keep"><g data-test="keep">' +
        '<rect x="0" y="0" width="24" height="24" fill="currentColor" /></g></svg>';
      const out = sanitizeSvg(raw);
      expect(out).toContain('viewBox="0 0 24 24"');
      expect(out).toContain('data-svg="keep"');
      expect(out).toContain('data-test="keep"');
      expect(out).toContain('fill="currentColor"');
    });

    it('accepts vector-effect="non-scaling-stroke"', () => {
      const raw =
        '<svg style="max-inline-size: unset;" height="1em" width="1em" stroke-width="2" aria-hidden="true" viewBox="0 0 24 24">' +
        '<line x1="4" y1="12" x2="20" y2="12" vector-effect="non-scaling-stroke"></line></svg>';
      expect(sanitizeSvg(raw)).toContain('vector-effect="non-scaling-stroke"');
    });
  });

  describe('sanitizeAttribute', () => {
    it('escapes attribute values before serialization', () => {
      expect(sanitizeAttribute(['name', 'foo" onload="alert(1)'])).toBe('name="foo&quot; onload=&quot;alert(1)"');
    });

    it('throws when attribute values contain HTML tags', () => {
      expect(() => sanitizeAttribute(['name', '<script>alert("XSS")</script>'])).toThrow(
        'The "name" attribute value cannot contain HTML tags.',
      );
    });

    it('rejects event handler names and dangerous URL schemes case-insensitively', () => {
      expect(sanitizeAttribute(['ONLOAD', 'alert(1)'])).toBeNull();
      expect(sanitizeAttribute(['HREF', 'java\nscript:alert(1)'])).toBeNull();
      expect(sanitizeAttribute(['SRC', 'data:text/html,evil'])).toBeNull();
    });

    it('rejects dangerous CSS after escape and comment normalization', () => {
      expect(sanitizeAttribute(['style', 'background: url(javascript:alert(1))'])).toBeNull();
      expect(sanitizeAttribute(['style', 'width: expression(alert(1))'])).toBeNull();
      expect(sanitizeAttribute(['style', 'background: u\\72l(https://evil.example)'])).toBeNull();
      expect(sanitizeAttribute(['style', 'background: u/**/rl(https://evil.example)'])).toBeNull();
      expect(sanitizeAttribute(['style', 'fill: url(#gradient); max-inline-size: unset;'])).toBe(
        'style="fill: url(#gradient); max-inline-size: unset;"',
      );
    });
  });

  describe('formatStyle', () => {
    it('formats object-form styles', () => {
      expect(formatStyle({ fill: 'white', stroke: 'green', 'stroke-width': 3, transform: 'translate(10, 10)' })).toBe(
        'fill: white; stroke: green; stroke-width: 3; transform: translate(10, 10);',
      );
    });

    it('preserves safe string-form styles', () => {
      const style = 'fill: white; stroke: green; stroke-width: 3; transform: translate(10, 10);';
      expect(formatStyle(style)).toBe(style);
    });

    it('rejects CSS declaration injection and unsafe resource references', () => {
      expect(formatStyle({ '--stroke-color': 'currentColor', opacity: 0.8 })).toBe(
        '--stroke-color: currentColor; opacity: 0.8;',
      );
      expect(formatStyle({ color: 'red; position: fixed' })).toBe('');
      expect(formatStyle('background: url(https://evil.example)')).toBe('');
      expect(formatStyle('background: u\\72l(https://evil.example)')).toBe('');
    });
  });

  describe('formatSize', () => {
    it('defaults to 1em when size value is null or undefined and default value is not provided', () => {
      expect(formatSize(undefined)).toBe('1em');
      expect(formatSize(null)).toBe('1em');
    });

    it('uses default value when size value is null or undefined', () => {
      expect(formatSize(undefined, '1px')).toBe('1px');
      expect(formatSize(null, '1px')).toBe('1px');
    });

    it('converts numeric values to em', () => {
      expect(formatSize(2, '1px')).toBe('2em');
      expect(formatSize(0.083, '1px')).toBe('0.083em');
    });

    it('returns string values unchanged', () => {
      expect(formatSize('2', '1px')).toBe('2');
      expect(formatSize('2px', '1px')).toBe('2px');
      expect(formatSize('', '1px')).toBe('');
    });
  });
});
