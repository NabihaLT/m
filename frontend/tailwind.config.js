/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        police: {
          50: '#f0f4ff',
          100: '#e0e8ff',
          200: '#c7d4fe',
          300: '#a4b8fc',
          400: '#8093f8',
          500: '#5a67d8',
          600: '#4c51bf',
          700: '#434190',
          800: '#3730a3',
          900: '#1e1b4b',
        }
      }
    },
  },
  plugins: [],
}
