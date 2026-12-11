/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: { DEFAULT: '#1D3587', dark: '#142663' },
        crimson: { DEFAULT: '#B21D2B' },
        studio: '#F4F6F9',
        ink: '#111827',
        slate2: '#64748B',
        line: '#E2E8F0',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Lora', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
