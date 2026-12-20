import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Let jsdom provide browser storage in Node versions with built-in Web Storage.
    execArgv: ["--no-experimental-webstorage"],
  },
});
