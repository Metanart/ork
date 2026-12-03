# 0017. Access control is a module of ork: modules declare permissions, a policy decides

- Status: proposed
- Date: 2026-12-03

## Context

Applications planned on ork serve callers with different roles. In the first of them the owner sees and changes everything, while teammates get, by role, read-only access to part of the data and never see what the owner marked as private. There one guard knows the tables of every module and filters them by role. Under [0008](0008-module-owns-its-tables.md) and [0016](0016-orkestrator-module-graph-and-task-queue.md) no module may know the tables of another.

## Options considered

- **Each module implements roles itself.** Rejected: every module would know the roles, and the same rules would be repeated in each of them.
- **One guard that knows the tables of every module.** Rejected: it breaks 0008 and 0016.
- **A separate access control module**, after the permission framework of Backstage. Chosen.

## Decision

- Access control (RBAC, role-based access control) is a module of ork with no business logic. It is not a part of the kernel ([0001](0001-microkernel.md)).
- The access control module lies below the orkestrator (0016): the orkestrator depends on it, and it depends on no module that uses it.
- Each module declares its permissions, such as reading or deleting its records, through an extension point of the access control module.
- The access control module owns the roles and the policy: which role has which permissions. It knows no module by name and never imports the code of a module.
- A module asks the access control module before an action that needs a permission, and enforces the answer itself. The orkestrator does the same for nodes and links once the identity of the caller reaches it. Until then the orkestrator checks no permissions.
- A permission can be limited to some records or to some fields of a record.
- A mark such as "private" is an attribute that a module of the application attaches to nodes (0016). The rule that hides marked records is a limit of a permission. This placement is provisional. A module reads and searches its own tables, which do not hold the attributes, and the access control module cannot read the orkestrator, which lies above it. A module that has to hide marked records would therefore either ask the orkestrator for the marks on every read, which 0016 rejected for states, or keep a copy of the marks as it keeps a copy of the state. The choice is made together with how limits work.
- Not decided yet:
  - how the identity and the role of the caller reach a module, and which identity background tasks run as; likely through the server environment, which does not exist yet. The contributed functions of the orkestrator receive an operation context (0016), and the identity is added to it once this is decided, without changing the modules;
  - how a permission is limited to some records or fields, including in lists across modules, which read only the summaries and attributes in the orkestrator.

## Consequences

- Easier: the roles and the policy are kept in one place, and modules do not know the roles.
- Harder:
  - every module with protected actions depends on the access control module;
  - the identity of the caller has to travel with every call;
  - an action that does not ask is not protected, so every protected action needs a test;
  - hiding marked records in the reads of a module costs either a call on every read or one more copy in the module.

## Reopen if

A policy needs knowledge of the data of a module that the module cannot express through the permissions it declares.
