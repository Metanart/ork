# 0017. Access control is a module of ork: modules declare permissions, a policy decides

- Status: proposed
- Date: 2026-12-03

## Context

Applications planned on ork serve callers with different roles. In the first of them the owner sees and changes everything, while teammates get, by role, read-only access to part of the data and never see what the owner marked as private. There one guard knows the tables of every module and filters them by role. Under [0008](0008-module-owns-its-tables.md) and [0016](0016-core-module-graph-and-task-queue.md) no module may know the tables of another.

## Options considered

- **Each module implements roles itself.** Rejected: every module would know the roles, and the same rules would be repeated in each of them.
- **One guard that knows the tables of every module.** Rejected: it breaks 0008 and 0016.
- **A separate access control module**, after the permission framework of Backstage. Chosen.

## Decision

- Access control (RBAC, role-based access control) is a module of ork with no business logic. It is not a part of the kernel ([0001](0001-microkernel.md)).
- The access control module lies below `core` (0016): `core` depends on it, and it depends on no module that uses it.
- Each module declares its permissions, such as reading or deleting its records, through an extension point of the access control module.
- The access control module owns the roles and the policy: which role has which permissions. It knows no module by name and never imports the code of a module.
- A module asks the access control module before an action that needs a permission, and enforces the answer itself. `core` does the same for nodes and links once the identity of the caller reaches it. Until then `core` checks no permissions.
- A permission can be limited to some records or to some fields of a record.
- A mark such as "private" is an attribute that a module of the application attaches to nodes (0016). The rule that hides marked records is a limit of a permission.
- Not decided yet:
  - how the identity and the role of the caller reach a module, and which identity background tasks run as; likely through the server environment, which does not exist yet. The handlers and executors of `core` receive a context of the operation (0016), and the identity is added to it once this is decided, without changing the modules;
  - how a permission is limited to some records or fields, including in lists across modules, which read only the summaries and attributes in `core`.

## Consequences

- Easier: the roles and the policy are kept in one place, and modules do not know the roles.
- Harder:
  - every module with protected actions depends on the access control module;
  - the identity of the caller has to travel with every call;
  - an action that does not ask is not protected, so every protected action needs a test.

## Reopen if

A policy needs knowledge of the data of a module that the module cannot express through the permissions it declares.
