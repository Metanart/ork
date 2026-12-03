import { describe, expectTypeOf, it } from "vitest";
import type { IEventBus, IModuleEventBus } from "../event-bus/event-bus.js";
import type {
  IExtensionPointRegistry,
  IModuleExtensionPoints,
} from "../extension-point/extension-point.js";
import type { ILogger } from "../logger/logger.js";
import { defineModule } from "../module-definition/module-definition.js";
import type { IModuleManifest } from "../module-definition/module-definition.js";
import type { IModuleServices, IServiceRegistry } from "../service-registry/service-registry.js";
import { createModuleContext } from "./module-context.js";
import type { IModuleContext, TContextExtension } from "./module-context.js";

interface IHttpServer {
  readonly route: (path: string) => void;
}

interface IServerContext {
  readonly http: IHttpServer;
}

interface IWebContext {
  readonly navigate: (path: string) => void;
}

declare const manifest: IModuleManifest;
declare const serviceRegistry: IServiceRegistry;
declare const extensionPointRegistry: IExtensionPointRegistry;
declare const eventBus: IEventBus;
declare const logger: ILogger;
declare const http: IHttpServer;
declare const serverContextExtension: TContextExtension<IServerContext>;

describe("IModuleContext types", () => {
  it("types the base fields", () => {
    expectTypeOf<IModuleContext>().toEqualTypeOf<{
      readonly moduleId: string;
      readonly manifest: IModuleManifest;
      readonly services: IModuleServices;
      readonly extensionPoints: IModuleExtensionPoints;
      readonly eventBus: IModuleEventBus;
      readonly logger: ILogger;
    }>();
  });

  it("does not allow a base field to be reassigned", () => {
    const context = createModuleContext({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
    });

    // @ts-expect-error
    context.moduleId = "users";
  });
});

describe("TContextExtension types", () => {
  it("receives the module manifest and returns the fields of the environment", () => {
    expectTypeOf<TContextExtension<IServerContext>>().parameters.toEqualTypeOf<
      [IModuleManifest]
    >();
    expectTypeOf<TContextExtension<IServerContext>>().returns.toEqualTypeOf<IServerContext>();
  });

  it("does not accept a context extension that returns something other than an object", () => {
    // @ts-expect-error
    expectTypeOf<TContextExtension<string>>().toBeFunction();
  });
});

describe("createModuleContext types", () => {
  it("returns the base module context without a context extension", () => {
    const context = createModuleContext({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
    });

    expectTypeOf(context).toEqualTypeOf<IModuleContext>();
  });

  it("adds the fields of the context extension to the context type", () => {
    const context = createModuleContext({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: () => ({ http }),
    });

    expectTypeOf(context.http).toEqualTypeOf<IHttpServer>();
    expectTypeOf(context.services).toEqualTypeOf<IModuleServices>();
    expectTypeOf(context).toExtend<IModuleContext & IServerContext>();
  });

  it("infers the fields of the environment from a declared context extension", () => {
    const context = createModuleContext({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: serverContextExtension,
    });

    expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>();
  });

  it("does not give access to fields the context extension does not return", () => {
    const context = createModuleContext({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: serverContextExtension,
    });

    // @ts-expect-error
    context.navigate("/billing");
  });

  it("returns the context of an explicitly given environment built with its context extension", () => {
    const context = createModuleContext<IServerContext>({
      manifest,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: serverContextExtension,
    });

    expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>();
  });

  it("requires a context extension when the environment type is given explicitly", () => {
    const options = { manifest, serviceRegistry, extensionPointRegistry, eventBus, logger };

    // @ts-expect-error
    createModuleContext<IServerContext>(options);
  });

  it("requires every kernel unit the context is built from", () => {
    // @ts-expect-error
    createModuleContext({ manifest, serviceRegistry, extensionPointRegistry, logger });
  });
});

describe("module hooks with an environment context", () => {
  it("shows the fields added by the environment in module hooks", () => {
    defineModule<IModuleContext & IServerContext>({
      id: "billing",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        expectTypeOf(context.http).toEqualTypeOf<IHttpServer>();
        expectTypeOf(context.services).toEqualTypeOf<IModuleServices>();
      },
      start: (context) => {
        expectTypeOf(context.http).toEqualTypeOf<IHttpServer>();
        expectTypeOf(context.logger).toEqualTypeOf<ILogger>();
      },
      stop: (context) => {
        expectTypeOf(context.http).toEqualTypeOf<IHttpServer>();
        expectTypeOf(context.eventBus).toEqualTypeOf<IModuleEventBus>();
      },
    });
  });

  it("passes a context built with the context extension to the hooks of a module of that environment", () => {
    const definition = defineModule<IModuleContext & IServerContext>({
      id: "billing",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        context.http.route("/billing");
      },
    });
    const context = createModuleContext({
      manifest: definition,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: serverContextExtension,
    });

    expectTypeOf(definition.register).toBeCallableWith(context);
  });

  it("does not pass a base context to the hooks of a module that needs environment fields", () => {
    const definition = defineModule<IModuleContext & IServerContext>({
      id: "billing",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        context.http.route("/billing");
      },
    });
    const context = createModuleContext({
      manifest: definition,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
    });

    // @ts-expect-error
    void definition.register(context);
  });

  it("does not pass a context of one environment to the hooks of a module of another", () => {
    const definition = defineModule<IModuleContext & IWebContext>({
      id: "shell",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        context.navigate("/shell");
      },
    });
    const context = createModuleContext({
      manifest: definition,
      serviceRegistry,
      extensionPointRegistry,
      eventBus,
      logger,
      contextExtension: serverContextExtension,
    });

    // @ts-expect-error
    void definition.register(context);
  });
});
