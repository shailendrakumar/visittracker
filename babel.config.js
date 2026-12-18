module.exports = {
  presets: [['@babel/preset-typescript', { onlyRemoveTypeImports: false }]],
  plugins: [['@babel/plugin-transform-modules-commonjs']],
};
