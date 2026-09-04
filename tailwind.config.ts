import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          500: '#0284c7',
          600: '#0369a1',
          700: '#0c4a6e',
          900: '#082f49',
          navy: '#0b132b',
          deep: '#1c2541',
          accent: '#ff5a1f', // Thermo orange for high conversion CTA
          teal: '#00c2cb',
          gold: '#e0a96d',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-pattern': 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 0)',
      },
    },
  },
  plugins: [],
};
export default config;
