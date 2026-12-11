import json from "@eslint/json"
import { n8nCommunityNodesPlugin } from "@n8n/eslint-plugin-community-nodes"
import type { Linter } from "eslint"
import jsoncParser from "jsonc-eslint-parser"
import tseslint from "typescript-eslint"

const recommendedCommunity = n8nCommunityNodesPlugin.configs.recommended
const rawCommunityConfigs: Linter.Config[] = Array.isArray(recommendedCommunity)
  ? recommendedCommunity
  : [recommendedCommunity]

const communityConfigs: Linter.Config[] = rawCommunityConfigs.map(
  (config): Linter.Config => ({
    ...config,
    files: ["src/**/*.ts", "package.json"],
  })
)

const tsConfigs: Linter.Config[] = tseslint.configs.recommended.map(
  (config): Linter.Config => ({
    ...config,
    files: ["**/*.ts"],
  })
)

const eslintConfig: Linter.Config[] = [
  {
    ignores: ["dist/**", "node_modules/**", "coverage/**"],
  },
  {
    files: ["tsconfig*.json"],
    plugins: {
      json,
    },
    language: "json/json",
    rules: {
      "json/no-duplicate-keys": "error",
    },
  },
  {
    files: ["package.json"],
    languageOptions: {
      parser: jsoncParser,
    },
  },
  ...tsConfigs,
  ...communityConfigs,
  {
    files: ["**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // @n8n/eslint-plugin-community-nodes@1.5.0 resolves `dist/*.js` -> `*.ts`
    // without mapping to `src/*.ts`, so `gainflowApi` in `src/credentials/` is
    // missed by `readPackageJsonCredentials`.
    files: ["src/nodes/**/*.node.ts"],
    rules: {
      "@n8n/community-nodes/no-credential-reuse": "off",
    },
  },
]

export default eslintConfig
