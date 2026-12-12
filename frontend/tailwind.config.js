/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors: { ink: '#182b24', moss: '#52755c', clay: '#c67756', cream: '#f5f2eb', sand: '#e8e2d6' }, fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'], display: ['Georgia', 'serif'] } } },
  plugins: []
};
