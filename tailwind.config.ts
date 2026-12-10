import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const c = (v: string) => `rgb(var(--${v}) / <alpha-value>)`;

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem' },
    extend: {
      colors: {
        bg: c('bg'),
        surface: { DEFAULT: c('surface'), 2: c('surface-2'), 3: c('surface-3') },
        border: c('border'),
        ring: c('primary'),
        fg: { DEFAULT: c('fg'), muted: c('fg-muted'), subtle: c('fg-subtle') },
        primary: { DEFAULT: c('primary'), fg: c('primary-fg'), soft: c('primary-soft'), strong: c('primary-strong') },
        success: { DEFAULT: c('success'), strong: c('success-strong'), soft: c('success-soft') },
        warning: { DEFAULT: c('warning'), strong: c('warning-strong'), soft: c('warning-soft') },
        danger: { DEFAULT: c('danger'), strong: c('danger-strong'), soft: c('danger-soft') },
        info: { DEFAULT: c('info'), strong: c('info-strong'), soft: c('info-soft') },
        sun: { DEFAULT: c('sun'), strong: c('sun-strong'), soft: c('sun-soft') },
        clay: c('clay'),
        leaf: c('leaf'),
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces Variable"', 'Georgia', '"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        leaf: 'var(--radius-leaf)',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        card: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
        pop: 'var(--shadow-pop)',
      },
      zIndex: { nav: 'var(--z-nav)', overlay: 'var(--z-overlay)', modal: 'var(--z-modal)', toast: 'var(--z-toast)' },
      transitionDuration: { fast: 'var(--dur-fast)', base: 'var(--dur-base)', slow: 'var(--dur-slow)' },
      transitionTimingFunction: { out: 'var(--ease-out)', spring: 'var(--ease-spring)' },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'pop-in': { '0%': { transform: 'scale(.6)', opacity: '0' }, '70%': { transform: 'scale(1.1)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        sway: { '0%,100%': { transform: 'rotate(-2deg)' }, '50%': { transform: 'rotate(2deg)' } },
        grow: { '0%': { transform: 'scaleY(.2)', opacity: '0' }, '100%': { transform: 'scaleY(1)', opacity: '1' } },
        'draw-in': { '0%': { strokeDashoffset: 'var(--len, 400)' }, '100%': { strokeDashoffset: '0' } },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'pop-in': 'pop-in .35s var(--ease-spring) both',
        sway: 'sway 5s ease-in-out infinite',
        grow: 'grow .4s var(--ease-spring) both',
        'draw-in': 'draw-in .9s var(--ease-out) both',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
