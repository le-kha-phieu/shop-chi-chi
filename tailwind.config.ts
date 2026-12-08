import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-quicksand)', 'Quicksand', 'sans-serif'],
        sans: ['var(--font-nunito)', 'Nunito', 'sans-serif'],
      },
      colors: {
        cream: '#FDF8F2',
        cardbg: '#FFFDF9',
        latte: '#EADBC8',
        apricot: '#F28444',
        apricotHover: '#DF6D2D',
        apricotSoft: '#FDECE2',
        cocoa: '#4A3525',
        cocoaMuted: '#8C7260',
      },
    },
  },
  plugins: [],
};

export default config;
