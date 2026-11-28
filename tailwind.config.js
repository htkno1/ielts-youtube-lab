/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#070d18',
        panel: '#0f192b',
        accent: '#34d3b1',
        accent2: '#60a5fa'
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        card: '0 18px 45px rgba(0, 0, 0, 0.35)'
      }
    }
  },
  plugins: []
}
