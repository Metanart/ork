export type TTestEnvironment = "node" | "browser";

declare module "vitest" {
  export interface ProvidedContext {
    readonly testEnvironment: TTestEnvironment;
  }
}
