export type Css = 
  | 'badge'
  | 'badgeIcon'
  | 'bordered'
  | 'chip'
  | 'chipClose'
  | 'chipIcon'
  | 'chipMark'
  | 'downscaleIcon'
  | 'padInline'
  | 'rectangular';
export type CssVariables = 
  | '--swatch-color';
export type DataVariant = string | boolean | undefined;
export type DataSize = 'l' | 'm' | (string & {}) | boolean | undefined;
export type DataGhost = 'error' | 'info' | 'primary' | 'secondary' | 'success' | 'tertiary' | 'warning' | (string & {}) | boolean | undefined;
export type CssDataAttributes = {
  'data-variant': DataVariant;
  'data-size': DataSize;
  'data-ghost': DataGhost;
};
declare const styles: Record<Css, string>;
export default styles;
