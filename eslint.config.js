import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const nodeGlobals = { process: "readonly", console: "readonly" };

export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules", ".lighthouseci", ".vercel"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  { files: ["scripts/**/*.mjs"], languageOptions: { globals: nodeGlobals } },
);
