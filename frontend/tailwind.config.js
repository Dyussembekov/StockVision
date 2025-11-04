/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0b0d12",
        card: "#12151c",
        border: "#1f2430"
      },
      borderRadius: {
        '2xl': '1rem'
      },
      boxShadow: {
        'soft': '0 10px 30px rgba(0,0,0,0.25)'
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography')
  ],
}
