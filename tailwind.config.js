/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1a2557',
          light:   '#243070',
          dark:    '#0f1736',
        },
        accent: {
          DEFAULT: '#8e1b1b',
          hover:   '#a52020',
        },
        gold: {
          DEFAULT: '#c9a84c',
          light:   '#e8c96a',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body:    ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
