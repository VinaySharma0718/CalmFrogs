/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        frog: {
          50: '#FAF8FD',
          100: '#F3ECFB',
          200: '#E9DDF7',
          300: '#D4BDEE',
          400: '#B48DDD',
          500: '#9260C7',
          600: '#7136A8',
          700: '#5B2A8A',
          800: '#45206D',
          900: '#2E1549',
        },
        plum: {
          600: '#4A2275',
          700: '#3B1A63',
          800: '#2F1352',
          900: '#230D3F',
        },
        sun: '#F6C445',
        lily: {
          100: '#EAF4E7',
          200: '#D3E8CD',
          300: '#B8D8B0',
          500: '#6FA765',
          700: '#3F6E38',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        hand: ['Caveat', 'cursive'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(69,32,109,0.04), 0 4px 16px rgba(69,32,109,0.06)',
        lift: '0 2px 4px rgba(69,32,109,0.06), 0 12px 32px rgba(69,32,109,0.10)',
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(6px)' }, '100%': { opacity: 1, transform: 'none' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        ripple: { '0%': { transform: 'scale(0.9)', opacity: 0.6 }, '100%': { transform: 'scale(1.5)', opacity: 0 } },
      },
      animation: {
        'fade-up': 'fadeUp .35s ease-out both',
        float: 'float 5s ease-in-out infinite',
        ripple: 'ripple 3s ease-out infinite',
      },
    },
  },
  plugins: [],
};
