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
        stonebg: '#F6F5F1',
        surface: '#FFFFFF',
        wash: '#ECEAE4',
        ink: '#16181A',
        graphite: '#525860',
        rule: '#DDDAD2',
        terracotta: {
          DEFAULT: '#C83E1B',
          hover: '#A33013',
          wash: '#FDF2EE',
          border: '#F3C7B8',
        },
        brand: {
          50: '#FDF2EE',
          100: '#FADFD5',
          500: '#C83E1B',
          600: '#A33013',
          700: '#82240C',
          900: '#16181A',
          navy: '#16181A',
          deep: '#1F2328',
          accent: '#C83E1B',
          teal: '#16181A',
          gold: '#D97706',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"PingFang SC"', '"Noto Sans SC"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', '"PingFang SC"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        brand: ['"Barlow Condensed"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '4px',
        sm: '2px',
        md: '4px',
        lg: '6px',
        xl: '8px',
      },
      boxShadow: {
        'hairline': '0 1px 2px rgba(22, 24, 26, 0.04)',
        'elevated': '0 8px 24px -6px rgba(22, 24, 26, 0.08)',
      },
    },
  },
  plugins: [],
};
export default config;
