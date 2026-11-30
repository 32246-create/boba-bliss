/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0A',
        charcoal: '#121214',
        velvet: '#1A1A1E',
        gold: {
          300: '#F7E7CE',
          400: '#F5D061',
          500: '#D4AF37',
          600: '#B58E24',
          700: '#8A6914',
        },
        champagne: '#F7E7CE',
        caramel: '#C68B59',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Prompt"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 25px rgba(212, 175, 55, 0.25)',
        'gold-lg': '0 0 45px rgba(212, 175, 55, 0.35)',
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
