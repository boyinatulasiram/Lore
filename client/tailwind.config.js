/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF7EF',
        'card-white': '#FFFDF8',
        sage: '#A8B99A',
        forest: '#405D48',
        'forest-dark': '#324A39',
        cranberry: '#B85C64',
        gold: '#D8B978',
        'soft-brown': '#8B7561',
        'secondary-text': '#77766F',
        'warm-border': '#E6DFD1',
        'ink': '#2B2B28',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        label: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(64, 93, 72, 0.05)',
        'card-hover': '0 6px 20px rgba(64, 93, 72, 0.09)',
      },
    },
  },
  plugins: [],
};
