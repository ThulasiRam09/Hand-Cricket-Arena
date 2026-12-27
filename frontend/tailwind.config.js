/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF7A1A',
          'orange-deep': '#F05A00',
          'orange-bright': '#FF9D42',
          cyan: '#00CFEA',
          'cyan-deep': '#00AFC8',
          white: '#FFFFFF',
          offwhite: '#F6F8FA',
          ink: '#17212B',
          muted: '#697586',
          dark: '#101820',
          'dark-surface': '#17212B',
        },
        arena: {
          bg: '#101820',
          surface: '#17212B',
          orange: '#FF7A1A',
          cyan: '#00CFEA',
        },
      },
      fontFamily: {
        display: ['Outfit', 'Space Grotesk', 'sans-serif'],
        scoreboard: ['Rajdhani', 'Space Grotesk', 'sans-serif'],
        manrope: ['Manrope', 'Inter', 'sans-serif'],
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-short': 'bounce 0.6s ease-in-out 2',
        'floatY': 'floatY 7s ease-in-out infinite',
        'blob-morph': 'blobMorph 14s ease-in-out infinite',
        'screenShake': 'screenShake 0.45s ease-in-out 2',
        'pulseRing': 'pulseRing 1.4s cubic-bezier(0, 0, 0.2, 1) infinite',
        'scoreBump': 'scoreBump 0.4s ease-out 1',
        'pop-bounce': 'popBounce 0.5s cubic-bezier(0.2, 2.4, 0.4, 1) 1',
        'fade-in': 'fadeIn 0.35s ease-out both',
        'fall-left': 'fallLeft 0.6s cubic-bezier(0.4, 0, 0.6, 1) both',
        'fall-right': 'fallRight 0.6s cubic-bezier(0.4, 0, 0.6, 1) both',
        'spin-slow': 'spin 4s linear infinite',
      },
      keyframes: {
        blobMorph: {
          '0%, 100%': { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%', transform: 'translate(0px, 0px) scale(1)' },
          '33%': { borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%', transform: 'translate(24px, -18px) scale(1.06)' },
          '66%': { borderRadius: '50% 50% 40% 60% / 30% 70% 50% 50%', transform: 'translate(-18px, 16px) scale(0.95)' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        screenShake: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '18%': { transform: 'translate(-8px, 2px)' },
          '36%': { transform: 'translate(7px, -2px)' },
          '54%': { transform: 'translate(-6px, 1px)' },
          '72%': { transform: 'translate(4px, -1px)' },
          '90%': { transform: 'translate(-2px, 0px)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(0, 207, 234, 0.6)' },
          '70%': { boxShadow: '0 0 0 16px rgba(0, 207, 234, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(0, 207, 234, 0)' },
        },
        scoreBump: {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.25)' },
          '100%': { transform: 'scale(1)' },
        },
        popBounce: {
          '0%': { transform: 'scale(0.84) translateY(16px)', opacity: '0' },
          '65%': { transform: 'scale(1.03) translateY(-2px)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        fadeIn: {
          'from': { opacity: '0' },
          'to': { opacity: '1' },
        },
        fallLeft: {
          '0%': { transform: 'rotate(0deg) translateY(0)', opacity: '1' },
          '100%': { transform: 'rotate(-35deg) translateY(12px)', opacity: '0.75' },
        },
        fallRight: {
          '0%': { transform: 'rotate(0deg) translateY(0)', opacity: '1' },
          '100%': { transform: 'rotate(35deg) translateY(12px)', opacity: '0.75' },
        },
      },
    },
  },
  plugins: [],
};
