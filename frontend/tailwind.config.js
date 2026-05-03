/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans TC"', '"Nunito"', 'system-ui', 'sans-serif'],
        round: ['"Quicksand"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#FFF8F0',
        peach: '#FFD9C0',
        sky: '#BFE6FF',
        mint: '#C8F2DD',
        lemon: '#FFF1B5',
        lavender: '#E0D4FF',
        coral: '#FF9B85',
        deepblue: '#3D5A80',
      },
      boxShadow: {
        soft: '0 6px 20px rgba(140, 140, 200, 0.12)',
        pop: '0 8px 24px rgba(255, 155, 133, 0.25)',
      },
      borderRadius: {
        chunky: '1.25rem',
      },
    },
  },
  plugins: [],
};
