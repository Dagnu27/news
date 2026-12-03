import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sunrise: '#FFC93C',
        cream: '#FFF8E7',
        plum: '#3B2A5A',
        teal: '#1F7A70',
        orange: '#F28C28',
        emergency: '#B3261E',
        kitchen: {
          bg: '#FAF6EE',
          card: '#FFFFFF',
          border: '#E5DDD0',
          text: '#2B241D',
          muted: '#5C5247',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Ethiopic"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
