import { describe, expectTypeOf, it } from "vitest";
import { createKernelStateHolder } from "../kernel-state/kernel-state.js";
import type { IActingModule } from "../key-access/key-access.js";
import { createEventKey, createExtensionPointKey, createServiceKey } from "../keys/keys.js";
import { createExtensionPointRegistry } from "./extension-point.js";
import type { IModuleContribution, IModuleExtensionPoints } from "./extension-point.js";

interface IMenuItem {
  readonly title: string;
}

interface IOrderedMenuItem extends IMenuItem {
  readonly position: number;
}

function createShellExtensionPoints(): IModuleExtensionPoints {
  const registry = createExtensionPointRegistry({ stateHolder: createKernelStateHolder() });
  return registry.createModuleExtensionPoints({ id: "shell", dependsOn: [] });
}

describe("extension point types", () => {
  it("infers the contribution type of the read list from the key", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");

    expectTypeOf(shell.read(menuKey)).toEqualTypeOf<readonly IModuleContribution<IMenuItem>[]>();
  });

  it("types the source module id of a read contribution as a string", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");

    expectTypeOf(shell.read(menuKey)[0]?.moduleId).toEqualTypeOf<string | undefined>();
  });

  it("returns a read-only list of read-only contributions", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");
    const contributions = shell.read(menuKey);

    // @ts-expect-error
    contributions.push({ moduleId: "users", contribution: { title: "Users" } });
  });

  it("accepts a contribution of the key contribution type", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");

    shell.contribute(menuKey, { title: "Users" });
  });

  it("does not accept a contribution of the wrong type", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    shell.contribute(menuKey, { title: 42 });
  });

  it("does not accept a contribution of an unrelated type", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    shell.contribute(menuKey, "Users");
  });

  it("does not accept a contribution with a missing field of the key contribution type", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IOrderedMenuItem>("shell.menu");
    const contribution: IMenuItem = { title: "Users" };

    // @ts-expect-error
    shell.contribute(menuKey, contribution);
  });

  it("does not accept an explicit contribution type other than the key contribution type", () => {
    const shell = createShellExtensionPoints();
    const menuKey = createExtensionPointKey<IOrderedMenuItem>("shell.menu");

    // @ts-expect-error
    shell.contribute<IMenuItem>(menuKey, { title: "Users" });
  });

  it("does not accept a service key where an extension point key is expected", () => {
    const shell = createShellExtensionPoints();
    const serviceKey = createServiceKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    shell.declare(serviceKey);
    // @ts-expect-error
    shell.contribute(serviceKey, { title: "Users" });
    // @ts-expect-error
    shell.read(serviceKey);
  });

  it("does not accept an event key where an extension point key is expected", () => {
    const shell = createShellExtensionPoints();
    const eventKey = createEventKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    shell.declare(eventKey);
    // @ts-expect-error
    shell.contribute(eventKey, { title: "Users" });
    // @ts-expect-error
    shell.read(eventKey);
  });

  it("does not accept a plain object as an extension point key", () => {
    const shell = createShellExtensionPoints();
    const plainKey = {
      kind: "extension-point",
      id: "shell.menu",
      ownerId: "shell",
      isKernel: false,
    } as const;

    // @ts-expect-error
    shell.contribute(plainKey, { title: "Users" });
  });

  it("does not accept a contribution of the wrong type to a kernel extension point", () => {
    const registry = createExtensionPointRegistry({ stateHolder: createKernelStateHolder() });
    const settingsKey = createExtensionPointKey<IMenuItem>("kernel.settings");
    registry.declareKernelExtensionPoint(settingsKey);
    const users = registry.createModuleExtensionPoints({ id: "users", dependsOn: [] });

    // @ts-expect-error
    users.contribute(settingsKey, { title: 42 });
  });

  it("takes the acting module as id and dependsOn for the scoped access of a module", () => {
    const registry = createExtensionPointRegistry({ stateHolder: createKernelStateHolder() });

    expectTypeOf(registry.createModuleExtensionPoints)
      .parameter(0)
      .toEqualTypeOf<IActingModule>();
  });

  it("does not accept a module id where the acting module is expected", () => {
    const registry = createExtensionPointRegistry({ stateHolder: createKernelStateHolder() });

    // @ts-expect-error
    registry.createModuleExtensionPoints("users");
  });

  it("does not accept a module order in the registry options", () => {
    createExtensionPointRegistry({
      stateHolder: createKernelStateHolder(),
      // @ts-expect-error
      order: [{ id: "users", dependsOn: [] }],
    });
  });
});
