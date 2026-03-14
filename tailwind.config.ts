import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        ui: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#d9e2ec',
          300: '#c0ccd8',
          400: '#8898a9',
          500: '#5f6f82',
          600: '#43546a',
          700: '#2d3a4a',
          800: '#1a2432',
          900: '#0f1724',
        },
      },
      boxShadow: {
        panel:
          '0 12px 28px -18px rgba(15, 23, 36, 0.5), 0 10px 18px -12px rgba(15, 23, 36, 0.25)',
      },
      backgroundImage: {
        'soft-grid':
          'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.2) 1px, transparent 0)',
      },
    },
  },
  plugins: [],
}

export default config
