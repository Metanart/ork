import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "kernel",
    include: ["src/**/*.test.ts"],
    provide: { testEnvironment: "node" },
    typecheck: {
      enabled: true,
      include: ["src/**/*.test-d.ts"],
      tsconfig: "./tsconfig.json",
    },
  },
});
