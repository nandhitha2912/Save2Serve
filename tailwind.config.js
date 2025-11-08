/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    'text-white',
    'bg-white',
    'bg-green-600',
    'bg-blue-500',
    'bg-blue-600'
  ],
  theme: {
    extend: {
      colors: {
        pastelGreen: '#b2f7ef',
        pastelGreenDark: '#4a9e95',
        lightOrange: '#f6d6ad',
      },
      fontFamily: {
        sans: ['var(--font-fira-mono)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-anonymous-pro)', 'monospace'],
      },
    },
  },
  plugins: [],
}