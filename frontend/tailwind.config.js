/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cricket: {
          dark: '#08140e',
          stadium: '#0f241a',
          grass: '#15803d',
          pitch: '#d97706',
          gold: '#eab308',
          accent: '#10b981',
          surface: '#132c20',
          panel: '#1a3a2b',
          card: '#163325',
          border: '#23523d'
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-short': 'bounce 0.6s ease-in-out 2',
      }
    },
  },
  plugins: [],
}
