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
        serif: ['"Plus Jakarta Sans"', '"Noto Sans JP"', 'sans-serif'],
        mincho: ['"Noto Sans JP"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Noto Sans JP"', 'sans-serif'],
        jp: ['"Noto Sans JP"', '"Plus Jakarta Sans"', 'sans-serif'],
        cinzel: ['"Plus Jakarta Sans"', '"Noto Sans JP"', 'sans-serif'],
        mono: ['"Plus Jakarta Sans"', '"Noto Sans JP"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
