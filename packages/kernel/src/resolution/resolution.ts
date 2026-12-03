import { KernelError } from "../errors/errors.js";
import type { IMissingDependency } from "../errors/errors.js";

export interface IResolvableModule {
  readonly id: string;
  readonly dependsOn: readonly string[];
}

interface INode<GModule extends IResolvableModule> {
  readonly index: number;
  readonly module: GModule;
  readonly dependencies: INode<GModule>[];
  readonly dependents: INode<GModule>[];
  unresolved: number;
}

function createNodes<GModule extends IResolvableModule>(
  modules: readonly GModule[],
): Map<string, INode<GModule>> {
  const nodesById = new Map<string, INode<GModule>>();
  modules.forEach((module, index) => {
    if (nodesById.has(module.id)) {
      throw new KernelError("DUPLICATE_MODULE", {
        message: `Module "${module.id}" is passed more than once`,
        moduleId: module.id,
      });
    }
    nodesById.set(module.id, { index, module, dependencies: [], dependents: [], unresolved: 0 });
  });
  return nodesById;
}

function linkDependencies<GModule extends IResolvableModule>(
  nodesById: ReadonlyMap<string, INode<GModule>>,
): void {
  const missingDependencies: IMissingDependency[] = [];
  for (const node of nodesById.values()) {
    for (const dependencyId of node.module.dependsOn) {
      const dependency = nodesById.get(dependencyId);
      if (dependency === undefined) {
        missingDependencies.push({ moduleId: node.module.id, dependencyId });
        continue;
      }
      node.dependencies.push(dependency);
      dependency.dependents.push(node);
      node.unresolved += 1;
    }
  }
  if (missingDependencies.length > 0) {
    throw new KernelError("MISSING_DEPENDENCY", {
      message: `Missing dependencies: ${missingDependencies
        .map(({ moduleId, dependencyId }) => `${moduleId} -> ${dependencyId}`)
        .join(", ")}`,
      details: { missingDependencies },
    });
  }
}

function createReadyQueue<GModule extends IResolvableModule>() {
  const descendingNodes: INode<GModule>[] = [];

  function push(node: INode<GModule>): void {
    const position = descendingNodes.findIndex((queued) => queued.index < node.index);
    descendingNodes.splice(position === -1 ? descendingNodes.length : position, 0, node);
  }

  function pop(): INode<GModule> | undefined {
    return descendingNodes.pop();
  }

  return { push, pop };
}

function getCyclePath<GModule extends IResolvableModule>(
  nodes: readonly INode<GModule>[],
): string[] {
  const path: INode<GModule>[] = [];
  const positionsByNode = new Map<INode<GModule>, number>();
  let current = nodes.find((node) => node.unresolved > 0);
  while (current !== undefined) {
    const position = positionsByNode.get(current);
    if (position !== undefined) {
      return [...path.slice(position), current].map((node) => node.module.id);
    }
    positionsByNode.set(current, path.length);
    path.push(current);
    current = current.dependencies.find((dependency) => dependency.unresolved > 0);
  }
  return [];
}

export function resolveModuleOrder<GModule extends IResolvableModule>(
  modules: readonly GModule[],
): readonly GModule[] {
  const nodesById = createNodes(modules);
  linkDependencies(nodesById);

  const nodes = [...nodesById.values()];
  const readyQueue = createReadyQueue<GModule>();
  for (const node of nodes) {
    if (node.unresolved === 0) {
      readyQueue.push(node);
    }
  }

  const order: GModule[] = [];
  for (let node = readyQueue.pop(); node !== undefined; node = readyQueue.pop()) {
    order.push(node.module);
    for (const dependent of node.dependents) {
      dependent.unresolved -= 1;
      if (dependent.unresolved === 0) {
        readyQueue.push(dependent);
      }
    }
  }

  if (order.length < nodes.length) {
    throw new KernelError("DEPENDENCY_CYCLE", {
      message: "Modules depend on each other in a cycle",
      details: { cyclePath: getCyclePath(nodes) },
    });
  }
  return Object.freeze(order);
}
