/** Helpers for reading Sprig's CSS design tokens live from the stylesheet / computed styles. */

export const TOKEN_GROUPS: { label: string; tokens: string[] }[] = [
  { label: 'Surfaces', tokens: ['bg', 'surface', 'surface-2', 'surface-3', 'border'] },
  { label: 'Text', tokens: ['fg', 'fg-muted', 'fg-subtle'] },
  { label: 'Primary', tokens: ['primary', 'primary-strong', 'primary-soft', 'primary-fg'] },
  { label: 'Success', tokens: ['success', 'success-strong', 'success-soft'] },
  { label: 'Warning', tokens: ['warning', 'warning-strong', 'warning-soft'] },
  { label: 'Danger', tokens: ['danger', 'danger-strong', 'danger-soft'] },
  { label: 'Info', tokens: ['info', 'info-strong', 'info-soft'] },
  { label: 'Garden', tokens: ['sun', 'sun-strong', 'sun-soft', 'clay', 'leaf'] },
];

export const ALL_TOKENS = TOKEN_GROUPS.flatMap((g) => g.tokens);

const norm = (s: string) => s.replace(/["']/g, '').replace(/\s+/g, '');

/**
 * Collect the custom properties declared by a CSS rule with exactly this selector
 * (e.g. `:root` or `[data-accent='leaf']`). Used to force the light palette inside
 * a panel even when the app itself is in dark mode.
 */
export function readRuleVars(selector: string): Record<string, string> {
  const target = norm(selector);
  const out: Record<string, string> = {};
  const walk = (rules: CSSRuleList) => {
    for (const r of Array.from(rules)) {
      if (r instanceof CSSStyleRule) {
        if (!r.selectorText.split(',').map(norm).includes(target)) continue;
        for (let i = 0; i < r.style.length; i++) {
          const p = r.style[i];
          if (p.startsWith('--')) out[p] = r.style.getPropertyValue(p).trim();
        }
      } else if (r instanceof CSSMediaRule) {
        continue; // ignore print / reduced-motion blocks
      } else if ('cssRules' in r) {
        walk((r as CSSGroupingRule).cssRules);
      }
    }
  };
  if (typeof document === 'undefined') return out;
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      /* cross-origin stylesheet */
    }
  }
  return out;
}

/** "91 75 234" → "#5b4bea". Returns the input unchanged when it isn't an RGB triplet. */
export function channelsToHex(v: string): string {
  const parts = v.trim().split(/[\s,]+/).map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some((n) => Number.isNaN(n))) return v.trim();
  return '#' + parts.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
}

export function readComputed(el: Element, tokens: string[]): Record<string, string> {
  const cs = getComputedStyle(el);
  return Object.fromEntries(tokens.map((t) => [t, cs.getPropertyValue(`--${t}`).trim()]));
}
