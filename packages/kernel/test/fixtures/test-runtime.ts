export type TTestRuntime = "node" | "browser";

declare module "vitest" {
  export interface ProvidedContext {
    readonly testRuntime: TTestRuntime;
  }
}
