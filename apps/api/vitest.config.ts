import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./test/setup.ts"],
    env: {
      NODE_ENV: "test",
      // Uploaded test images go to a temporary folder, never to ./data.
      DATA_DIR: path.join(tmpdir(), "ankitmart-api-test"),
    },
  },
});
