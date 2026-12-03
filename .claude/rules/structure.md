---
paths:
  - 'modules/**'
  - 'apps/**'
---

# Structure of modules and applications

The code of a module or an application is laid out as domain, feature, layer. The path of a file says which business area it belongs to, which capability it delivers and which technical role it plays.

## Scope

- The structure is required in `modules/*/src` and `apps/*/src`.
- Packages are not laid out this way. They are laid out by unit, as the naming conventions describe.

## Form

`src/<domain>/<feature>/<layer>/<file>`

- Three levels, in this order. No level is skipped and none is added.
- The `index.ts` of a feature and the `index.ts` of a domain, described under Dependencies, are the only files of a domain that sit outside a layer.
- A **domain** is a business area with its own concepts. A module consists of one or more domains.
- A **feature** is one capability of a domain.
- A **layer** is the technical role of the code inside a feature.
- A feature has only the layers it needs. Do not create an empty layer.
- Code that belongs to no domain, such as the entry point that defines a module or assembles an application, stays at the root of `src`.

## Names

- A domain is named with a singular noun from the glossary: `payment`.
- A feature is named after the capability it delivers, as verb and object: `refund-payment`.
- A layer is one of the names in the table below. There are no other layers.

## Layers

| Layer     | Holds                                                                                                                                      | May import                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| `ui`      | what the user sees and interacts with: components and their presentation logic                                                             | `service`, `model`         |
| `api`     | the inbound boundary: functions that accept calls from outside the module, validate the input and pass it on                               | `service`, `model`         |
| `service` | the use cases of the feature: the steps of a capability, coordinating the layers below                                                     | `repo`, `adapter`, `model` |
| `repo`    | reading and writing persistent data                                                                                                        | `model`                    |
| `adapter` | access to anything else outside the module: the server from a client, the file system, the network, another process, a third-party library | `model`                    |
| `model`   | the entities, value types and business rules of the feature and, in a user interface, its state. No input or output                        | nothing                    |

The table governs imports inside one feature: from its own feature a layer imports only the layers listed for it. `ui` and `api` do not import each other; neither do `repo` and `adapter`. What a file imports from outside its feature, another feature, another domain or `shared`, follows the Dependencies and Shared code sections below.

## Dependencies

- A feature exposes what other code may use through its `index.ts`. Another feature imports it only through that file, never a file inside it.
- A domain exposes what other domains may use through its `index.ts`. Another domain of the same module imports it only through that file.
- No cycles between features and none between domains.
- A module never imports a file of another module. Modules interact only through the kernel: services, extension points and events.

## Shared code

- Code used by more than one feature and belonging to none of them lives in the `shared` domain of the module.
- `shared` has the same form. Its middle level is named after the concept it provides, a singular noun, since it delivers no capability of its own.
- Every domain may import `shared`. `shared` imports no other domain.
- Code needed by more than one module does not go to `shared`. It is a package.
