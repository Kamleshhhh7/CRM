/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        ink: {
          DEFAULT: '#0f172a',
          muted:   '#475569',
          subtle:  '#64748b',
          faint:   '#94a3b8',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,.04), 0 1px 3px rgba(15,23,42,.05)',
        card: '0 4px 20px -6px rgba(15,23,42,.08), 0 2px 6px -2px rgba(15,23,42,.04)',
        pop:  '0 20px 50px -12px rgba(15,23,42,.18), 0 8px 16px -8px rgba(15,23,42,.08)',
        'focus-ring': '0 0 0 4px rgba(99,102,241,.16)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      letterSpacing: {
        tightish: '-0.011em',
      },
      keyframes: {
        slideIn: {
          '0%':   { opacity: '0', transform: 'translateY(-6px) scale(.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        slideIn: 'slideIn 200ms ease-out',
        fadeIn:  'fadeIn 180ms ease-out',
        scaleIn: 'scaleIn 160ms ease-out',
        shimmer: 'shimmer 1.5s linear infinite',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
        'skeleton': 'linear-gradient(90deg, #f1f5f9 0px, #e2e8f0 40px, #f1f5f9 80px)',
      },
    },
  },
  plugins: [],
};
