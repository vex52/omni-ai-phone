/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          950: '#09090d',
          900: '#111118',
          850: '#171721',
          800: '#1f1f2b',
          700: '#2b2b3b',
        },
        accent: {
          500: '#6366f1',
          400: '#818cf8',
          600: '#4f46e5',
        },
      },
      padding: {
        safe: 'env(safe-area-inset-bottom)',
      },
    },
  },
  plugins: [],
};
