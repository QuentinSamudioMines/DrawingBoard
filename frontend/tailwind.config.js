/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'canvas': '#1e293b',
        'toolbar': '#334155',
        'accent': '#3b82f6'
      }
    },
  },
  plugins: [],
}
