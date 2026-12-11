export interface IModuleManifest {
  readonly id: string
  readonly version: string
  readonly dependsOn: readonly string[]
}
