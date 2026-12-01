// packages/astro-svg/src/svg-sanitizer.ts
import sanitizeHtml from 'sanitize-html';

const SVG_ALLOWED_TAGS = [
  'svg',
  'g',
  'defs',
  'symbol',
  'use',
  'title',
  'desc',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'clipPath',
  'mask',
  'pattern',
  'linearGradient',
  'radialGradient',
  'stop',
  'marker',
];

const SVG_ALLOWED_ATTRIBUTES = [
  // Core & layout
  'id',
  'class',
  'style',
  'xmlns',
  'xmlns:xlink',
  'viewBox',
  'preserveAspectRatio',
  'width',
  'height',
  'x',
  'y',
  'dx',
  'dy',
  // Geometry
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'pathLength',
  // Presentation & styling
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'color',
  'transform',
  'transform-origin',
  'clip-path',
  'clip-rule',
  'mask',
  'vector-effect',
  // Gradients
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'offset',
  'stop-color',
  'stop-opacity',
  'fx',
  'fy',
  // Text & markers
  'text-anchor',
  'dominant-baseline',
  'font-family',
  'font-size',
  'font-weight',
  'marker-start',
  'marker-mid',
  'marker-end',
  'markerWidth',
  'markerHeight',
  'refX',
  'refY',
  'orient',
  // Accessibility & data attributes
  'role',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'focusable',
  'tabindex',
  'data-*',
];

// Inline styles are restricted to visual properties and values that cannot load resources or execute legacy CSS.
// Backslashes and comments are rejected so CSS escapes/comments cannot disguise a blocked token.
const SAFE_CSS_VALUE = /^(?!.*(?:url\s*\(|expression\s*\(|javascript\s*:|vbscript\s*:|@import|\/\*|\\|[<>])).+$/i;
const SVG_ALLOWED_STYLE_PROPERTIES = [
  'color',
  'display',
  'fill',
  'fill-opacity',
  'fill-rule',
  'font-family',
  'font-size',
  'font-weight',
  'height',
  'max-inline-size',
  'opacity',
  'stroke',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-opacity',
  'stroke-width',
  'transform',
  'transform-origin',
  'visibility',
  'width',
];

const LOCAL_CSS_URL_VALUE = /^\s*url\(\s*(['"]?)#[A-Za-z0-9_.:-]+\1\s*\)\s*$/i;

// sanitize-html expects allowedStyles[tagName][propertyName] = [RegExp, ...].
const SVG_ALLOWED_STYLES: Record<string, Record<string, RegExp[]>> = {
  '*': {
    ...Object.fromEntries(SVG_ALLOWED_STYLE_PROPERTIES.map((property) => [property, [SAFE_CSS_VALUE]])),
    fill: [SAFE_CSS_VALUE, LOCAL_CSS_URL_VALUE],
    stroke: [SAFE_CSS_VALUE, LOCAL_CSS_URL_VALUE],
  },
};

const isLocalFragment = (value: string): boolean => /^#[A-Za-z0-9_.:-]+$/.test(value.trim());

/**
 * Sanitize inline SVG with an explicit allowlist. External URL schemes are disabled; the only URL-bearing
 * reference intentionally supported is a same-document fragment on <use>. Presentation attributes that can
 * contain url(...) are separately restricted to local fragments.
 */
export const sanitizeSvg = (svg: string, managedRootAttributes: readonly string[] = []): string => {
  if (!svg) return svg;

  const managedAttributes = new Set(managedRootAttributes.map((attribute) => attribute.toLowerCase()));

  return sanitizeHtml(svg, {
    allowedTags: SVG_ALLOWED_TAGS,
    allowedAttributes: {
      '*': SVG_ALLOWED_ATTRIBUTES,
      use: ['href', 'xlink:href'],
    },
    // sanitize-html still permits relative URLs with no scheme, so <use> is additionally restricted below.
    allowedSchemes: [],
    allowProtocolRelative: false,
    allowedSchemesAppliedToAttributes: ['href', 'xlink:href'],
    allowedStyles: SVG_ALLOWED_STYLES,
    nonTextTags: ['style', 'script', 'textarea', 'option', 'noscript', 'foreignObject', 'iframe', 'object', 'embed'],
    parser: {
      lowerCaseTags: false,
      lowerCaseAttributeNames: false,
    },
    transformTags: {
      '*': (tagName, attribs) => {
        for (const [attributeName, value] of Object.entries(attribs)) {
          const normalizedName = attributeName.toLowerCase();

          if (tagName.toLowerCase() === 'svg' && managedAttributes.has(normalizedName)) {
            delete attribs[attributeName];
            continue;
          }

          // Event handlers are never part of the SVG API, regardless of casing.
          if (normalizedName.startsWith('on')) {
            delete attribs[attributeName];
            continue;
          }

          // <use> is only allowed to reference an ID in this document, not a path or remote resource.
          if (tagName.toLowerCase() === 'use' && ['href', 'xlink:href'].includes(normalizedName)) {
            if (!isLocalFragment(value)) delete attribs[attributeName];
            continue;
          }

          // SVG presentation attributes can trigger resource loads through url(...). Permit local paint-server
          // references only; reject malformed, escaped, or external forms.
          if (
            ['fill', 'stroke', 'clip-path', 'mask', 'marker-start', 'marker-mid', 'marker-end'].includes(normalizedName)
          ) {
            if (/\\|\/\*/.test(value) || (/url\s*\(/i.test(value) && !isLocalUrlReference(value))) {
              delete attribs[attributeName];
            }
          }

          if (normalizedName === 'style' && isDangerousStyle(value)) {
            delete attribs[attributeName];
          }
        }
        return { tagName, attribs };
      },
    },
  });
};

const isLocalUrlReference = (value: string): boolean => /^url\(\s*(['"]?)#[A-Za-z0-9_.:-]+\1\s*\)$/i.test(value.trim());

const decodeCssEscapes = (value: string): string =>
  value.replace(
    /\\([\da-f]{1,6})(?:\r\n|[\t\n\r\f ])?|\\([\t\n\r\f])|\\(.)/gi,
    (_match, hex: string | undefined, escapedWhitespace: string | undefined, escapedChar: string | undefined) => {
      if (hex) {
        const codePoint = Number.parseInt(hex, 16);
        return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '\uFFFD';
      }
      return escapedWhitespace ?? escapedChar ?? '';
    },
  );

const normalizeCss = (value: string): string =>
  decodeCssEscapes(value)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strip CSS control characters before checking tokens
    .replace(/[\u0000-\u0020\u007f]+/g, '')
    .toLowerCase();

const isDangerousStyle = (value: string): boolean => {
  const normalized = normalizeCss(value);
  if (
    normalized.includes('expression(') ||
    normalized.includes('javascript:') ||
    normalized.includes('vbscript:') ||
    normalized.includes('@import') ||
    normalized.includes('-moz-binding') ||
    normalized.includes('behavior:')
  ) {
    return true;
  }

  const urlFunctionCount = normalized.match(/url\(/g)?.length ?? 0;
  if (urlFunctionCount === 0) return false;

  const matches = [...normalized.matchAll(/url\(([^)]*)\)/g)];
  return matches.length !== urlFunctionCount || matches.some((match) => !isLocalUrlReference(`url(${match[1] ?? ''})`));
};

const isDangerousUrl = (value: unknown) => {
  const normalized = String(value)
    .trim()
    // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are ignored during URL checks
    .replace(/[\u0000-\u0020\u007f]+/g, '')
    .toLowerCase();
  return /^(?:javascript|vbscript|data):/.test(normalized);
};

/**
 * Sanitize an attribute entry before serializing it onto an SVG element.
 * Names are allowlist-checked by the caller's component context; event handlers and dangerous URLs are rejected.
 */
export const sanitizeAttribute = ([key, value]: [string, unknown]) => {
  if (value == null) return null;

  if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(key)) return null;

  const lowerKey = key.toLowerCase();
  if (lowerKey.startsWith('on')) return null;
  if (['href', 'xlink:href', 'src'].includes(lowerKey) && isDangerousUrl(value)) return null;

  const raw = String(value);

  // Reject actual markup or control chars, not escaped entities.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are rejected in serialized attributes
  if (/<\s*\/?[a-zA-Z]/.test(raw) || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(raw)) {
    throw new Error(`The "${key}" attribute value cannot contain HTML tags.`);
  }

  if (lowerKey === 'style' && isDangerousStyle(raw)) return null;

  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');

  return `${key}="${escaped}"`;
};

/** Formats size value. If the Value is a number, it is converted to an em unit. Otherwise, it is returned as is. */
export const formatSize = (val: string | number | undefined | null, fallback?: string | number): string | number => {
  if (val === undefined || val === null) return formatSize(fallback, 1);
  return typeof val === 'number' ? `${val}em` : val;
};

/** Formats style value. CSS escapes, resource URLs, and declaration injection are rejected. */
const CSS_PROP_NAME_RE = /^(--[a-zA-Z0-9_-]+|[a-zA-Z-]+)$/;

export const formatStyle = (style?: string | Record<string, unknown> | null | undefined): string => {
  if (!style) return '';

  if (typeof style === 'string') {
    const trimmed = style.trim();
    if (!trimmed || isDangerousStyle(trimmed) || /\\|\/\*/.test(trimmed)) return '';
    return trimmed;
  }

  return Object.entries(style)
    .filter(([key, value]) => {
      if (value == null || !CSS_PROP_NAME_RE.test(key)) return false;
      const strVal = String(value);
      // Prevent semicolon/declaration injection and CSS escape obfuscation in object-form styles.
      if (/[;{}\\]/.test(strVal) || /\/\*/.test(strVal)) return false;
      return !isDangerousStyle(strVal);
    })
    .map(([key, value]) => `${key}: ${value};`)
    .join(' ');
};
