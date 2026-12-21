/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#04120b',
          900: '#06180f',
          800: '#0a2417',
          700: '#113522',
          600: '#1a4a2f',
          500: '#2b6a44',
          400: '#3f8a5c',
        },
        wine: {
          900: '#3d0d18',
          800: '#571426',
          700: '#721d33',
          600: '#8e2741',
          500: '#a83250',
        },
        gold: {
          200: '#f7e7b8',
          300: '#f0d387',
          400: '#e6bd57',
          500: '#d9a63a',
          600: '#b9832a',
        },
        cream: '#f5efe2',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Outfit"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'snow-fall': {
          '0%': { transform: 'translateY(-10vh) translateX(0)', opacity: '0' },
          '10%': { opacity: '1' },
          '100%': { transform: 'translateY(110vh) translateX(6vw)', opacity: '0.6' },
        },
        'twinkle': {
          '0%, 100%': { opacity: '1', filter: 'brightness(1.3)' },
          '50%': { opacity: '0.35', filter: 'brightness(0.7)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'snow-fall': 'snow-fall linear infinite',
        twinkle: 'twinkle 2.4s ease-in-out infinite',
        'float-slow': 'float-slow 6s ease-in-out infinite',
        'spin-slow': 'spin-slow 9s linear infinite',
        'fade-up': 'fade-up 0.6s ease-out both',
        'pulse-soft': 'pulse-soft 2.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
