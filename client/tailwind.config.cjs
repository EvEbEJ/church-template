module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: require('../tailwind.colors'),
      fontFamily: {
        sans: ['"Cabinet Grotesk"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
