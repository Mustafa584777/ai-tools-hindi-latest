import { defineConfig } from "eslint/config";
import next from "eslint-config-next";

export default defineConfig([
  {
    ignores: [".open-next/**", ".wrangler/**", ".next/**", "node_modules/**"],
  },
  {
    extends: [...next],
  },
]);
