/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        urushi: '#080B12',
        'bero-ai': '#0F172A',
        'bero-elevated': '#131C31',
        gofun: '#F8FAFC',
        mist: '#ECEFF4',
        shuiro: '#D9381E',
        kimpaku: '#C69214',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'serif'],
        mincho: ['"Shippori Mincho"', 'serif'],
        sans: ['"DM Sans"', '"Noto Sans JP"', 'sans-serif'],
        jp: ['"Noto Sans JP"', '"DM Sans"', 'sans-serif'],
        cinzel: ['"Cormorant Garamond"', 'serif'],
        mono: ['"DM Sans"', '"Noto Sans JP"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
