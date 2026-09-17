/** @type {import("prettier").Config} */
const config = {
  semi: true,
  singleQuote: false,
  jsxSingleQuote: false,
  trailingComma: "all",
  printWidth: 80,
  tabWidth: 2,
  overrides: [
    {
      files: "**/components/ui/*.tsx",
      options: { semi: false, trailingComma: "es5" },
    },
  ],
};

export default config;
