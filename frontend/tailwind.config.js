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
          deep: '#060B18',
          navy: '#0B132B',
          surface: '#0F1C3F',
          card: '#13224F',
          panel: '#182C66',
          border: '#1E3A8A',
          blue: '#2563EB',
          cyan: '#06B6D4',
          sky: '#38BDF8',
          orange: '#F97316',
          amber: '#F59E0B',
          sunset: '#EA580C',
          coral: '#FF6B00',
          gold: '#FBBF24',
          dark: '#060B18',
          stadium: '#0B132B'
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-blue-orange': 'linear-gradient(135deg, #2563EB 0%, #06B6D4 50%, #F97316 100%)',
        'gradient-fire': 'linear-gradient(135deg, #EA580C 0%, #F97316 45%, #FBBF24 100%)',
        'gradient-night': 'linear-gradient(180deg, #05070F 0%, #070C1C 50%, #05070F 100%)',
      },
      fontFamily: {
        display: ['Teko', 'cursive'],
        scoreboard: ['Rajdhani', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-short': 'bounce 0.6s ease-in-out 2',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite alternate',
        // Delivery celebration animations
        'wicket': 'wicketShake 0.55s ease-in-out 2',
        'sixPop': 'sixPop 0.65s cubic-bezier(0.2, 2.2, 0.4, 1) 1',
        'popIn': 'popIn 0.5s cubic-bezier(0.2, 2.4, 0.4, 1) 1',
        'runPop': 'runPop 0.45s cubic-bezier(0.2, 2.4, 0.4, 1) 1',
        'ballStrike': 'ballStrike 0.45s ease-out both',
        // Ambient atmosphere
        'floatY': 'floatY 7s ease-in-out infinite',
        'slideUp': 'slideUp 0.55s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        'screenShake': 'screenShake 0.45s ease-in-out 2',
        'flashRed': 'flashRed 0.8s ease-out both',
        'flashGreen': 'flashGreen 0.8s ease-out both',
        'pulseRing': 'pulseRing 1.2s cubic-bezier(0, 0, 0.2, 1) infinite',
        'scoreBump': 'scoreBump 0.4s ease-out 1',
        'radar': 'radar 2.4s ease-out infinite',
        'pop-bounce': 'popBounce 0.5s cubic-bezier(0.2, 2.4, 0.4, 1) 1',
        'fade-in': 'fadeIn 0.35s ease-out both',
        'fall-left': 'fallLeft 0.6s cubic-bezier(0.4, 0, 0.6, 1) both',
        'fall-right': 'fallRight 0.6s cubic-bezier(0.4, 0, 0.6, 1) both',
        'spin-slow': 'spin 4s linear infinite',
      },
      keyframes: {
        glowPulse: {
          '0%': { filter: 'drop-shadow(0 0 10px rgba(37,99,235,0.4))' },
          '100%': { filter: 'drop-shadow(0 0 20px rgba(249,115,22,0.6))' },
        },
        wicket: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg) scale(1)', filter: 'brightness(1) saturate(1.2)' },
          '12%': { transform: 'translate(-7px, 2px) rotate(-2deg) scale(1.02)', filter: 'brightness(1.7) sepia(0.2) saturate(1.8)' },
          '25%': { transform: 'translate(6px, -2px) rotate(2deg) scale(1.02)', filter: 'brightness(1.7) sepia(0.2) saturate(1.8)' },
          '38%': { transform: 'translate(-5px, 1px)', filter: 'brightness(2) sepia(0.4) saturate(2)' },
          '50%': { transform: 'translate(4px, -1px)', filter: 'brightness(2) sepia(0.4) saturate(2)' },
          '62%': { transform: 'translate(-2px, 0px)', filter: 'brightness(1.5) sepia(0.25) saturate(1.8)' },
          '75%': { transform: 'translate(0, 0)', filter: 'brightness(1) saturate(1.2)' },
        },
        sixPop: {
          '0%': { transform: 'scale(0.2) rotate(-10deg)', opacity: '0' },
          '60%': { transform: 'scale(1.28) rotate(3deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0deg)', opacity: '1' },
        },
        popIn: {
          '0%': { transform: 'scale(0.3) translateY(14px)', opacity: '0' },
          '60%': { transform: 'scale(1.12) translateY(-3px)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        runPop: {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '60%': { transform: 'scale(1.32) translateY(-5px)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        ballStrike: {
          '0%': { transform: 'translateX(-70px) translateY(12px) rotate(-45deg)' },
          '55%': { transform: 'translateX(0) translateY(-8px) rotate(12deg)' },
          '100%': { transform: 'translateX(0) translateY(0) rotate(0deg)' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        slideUp: {
          'from': { transform: 'translateY(28px)', opacity: '0' },
          'to': { transform: 'translateY(0)', opacity: '1' },
        },
        screenShake: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '18%': { transform: 'translate(-8px, 2px)' },
          '36%': { transform: 'translate(7px, -2px)' },
          '54%': { transform: 'translate(-6px, 1px)' },
          '72%': { transform: 'translate(4px, -1px)' },
          '90%': { transform: 'translate(-2px, 0px)' },
        },
        flashRed: {
          '0%': { opacity: '0' },
          '12%': { opacity: '0.85' },
          '100%': { opacity: '0' },
        },
        flashGreen: {
          '0%': { opacity: '0' },
          '12%': { opacity: '0.75' },
          '100%': { opacity: '0' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(249, 115, 22, 0.55)' },
          '70%': { boxShadow: '0 0 0 16px rgba(249, 115, 22, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(249, 115, 22, 0)' },
        },
        scoreBump: {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.45)' },
          '100%': { transform: 'scale(1)' },
        },
        radar: {
          '0%': { transform: 'scale(0.35)', opacity: '0.85' },
          '100%': { transform: 'scale(2.6)', opacity: '0' },
        },
        dashDraw: {
          '0%': { strokeDashoffset: '1600' },
          '100%': { strokeDashoffset: '0' },
        },
        popBounce: {
          '0%': { transform: 'scale(0.3) translateY(20px)', opacity: '0' },
          '60%': { transform: 'scale(1.08) translateY(-5px)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        fadeIn: {
          'from': { opacity: '0' },
          'to': { opacity: '1' },
        },
        fallLeft: {
          '0%': { transform: 'rotate(0deg) translateY(0)', opacity: '1' },
          '100%': { transform: 'rotate(-35deg) translateY(12px)', opacity: '0.6' },
        },
        fallRight: {
          '0%': { transform: 'rotate(0deg) translateY(0)', opacity: '1' },
          '100%': { transform: 'rotate(35deg) translateY(12px)', opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
