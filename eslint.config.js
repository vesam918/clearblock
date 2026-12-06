export default [
  {
    ignores: ["dist/**", "release/**", "legacy-adblock-6.49.0/**", "node_modules/**", "src/consent-o-matic/**", "src/web-accessible-resources/**"],
  },
  {
    files: ["src/**/*.js", "src/**/*.mjs", "scripts/**/*.mjs", "tests/**/*.js", "tests/**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        chrome: "readonly",
        document: "readonly",
        window: "readonly",
        navigator: "readonly",
        URL: "readonly",
        Blob: "readonly",
        FileReader: "readonly",
        HTMLElement: "readonly",
        customElements: "readonly",
        console: "readonly",
        setTimeout: "readonly",
        Map: "readonly",
        WebSocket: "readonly",
        fetch: "readonly",
        process: "readonly",
        MutationObserver: "readonly",
        Node: "readonly",
        Event: "readonly",
        location: "readonly",
        getComputedStyle: "readonly",
        innerWidth: "readonly",
        innerHeight: "readonly",
        addEventListener: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly"
      },
    },
    rules: {
      "no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
      "no-undef": "error",
      "prefer-const": "error"
    }
  }
];
