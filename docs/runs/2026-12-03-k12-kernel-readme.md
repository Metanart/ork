# Run: K12, kernel README

- Unit of work: the README part of story K12 "End-to-end scenario and public API" of `docs/epics/kernel.md`: the second item of "Work", `packages/kernel/README.md` with the kernel concepts and rules, without code examples, and the public API described in it ("Epic definition of done"). The tests of K12 are delivered by another run.
- Kind: Documentation (label `documentation`)
- Route: documentation (`docs-writer`)
- Specification: `docs/epics/kernel.md`, story K12 (no GitHub issue)
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `docs-writer` 2, `code-reviewer` 2
- Review rounds: 2 (code review)
- Findings by severity: blocker 0, should fix 2, nit 9
- Findings by check: specification (statement not verified against the code) 2 should fix and 7 nits, project rules (naming) 1 nit, project rules (docs-writer: planned behavior) 1 nit
- Stops: none

## Findings

### Round 1, code review (verdict: changes requested)

- Should fix, `packages/kernel/README.md:246`: "says \"A host call fails with `KEY_NAMESPACE_MISMATCH` when it uses a key that is not a kernel key, and its errors carry no module id.\" Both halves are wrong for some host methods. **Any key is accepted by two methods.** `getService` and `readContributions` take any key with no ownership check (`src/service-registry/service-registry.ts:84-87`, `src/extension-point/extension-point.ts:173-178`). The README's own table at lines 242-243 even says \"under any key\". **`start` errors carry a module id.** `LIFECYCLE_FAILED`, `INVALID_MANIFEST`, `DUPLICATE_MODULE` and `DUPLICATE_CONTEXT_FIELD` all do. The same README's error table at lines 279-295 also lists module ids for them."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.
- Should fix, `packages/kernel/README.md:109`: "says \"The kernel moves to **failed** from created, registering or starting.\" The kernel can never move from created to failed. `start` moves to `registering` outside its `try` (`src/kernel/kernel.ts:193-200`). Every failure happens after that, and no other path calls `transitionTo('failed')`. created → failed is allowed only by the internal state holder (`src/kernel-state/kernel-state.ts:24`). The README presents it as kernel behavior."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.
- Nit, `packages/kernel/README.md:144`: "\"If a step fails, the kernel moves to failed and `start` rejects\" contradicts step 1 at line 133. When step 1 fails, the kernel keeps its state, which is correct per `kernel.ts:194`."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.
- Nit, `packages/kernel/README.md:221`: "\"`provide`, `declare`, `contribute`, `read`, `get` and `subscribe` throw.\" Read literally, this says they always throw."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.
- Nit, `packages/kernel/README.md:185` and `:194`: "\"from the starting state on\" for reading contributions and for publishing. Both fail with `INVALID_STATE` in stopped and failed (`kernel-state.ts:40,42`). The table at lines 121 and 123 is precise. The spec uses the same phrase for publishing, so this is only a nit."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.
- Nit, `packages/kernel/README.md:89`: "\"only the host declares kernel keys\" (and line 89's \"Only the owner may declare a key\"). This is the spec's wording. In the code, \"declare\" applies only to extension points, and any code can create any key, a `kernel.` key or another module's key, with a factory: `keys.ts:159-170` has no ownership check. A reader may think creating a key is restricted."
  - Outcome: fixed by `docs-writer`, run 2. Confirmed resolved in round 2.

### Round 2, code review (verdict: approve)

- Nit, `packages/kernel/README.md:146`: "one sentence contradicts the next. \"The errors of steps 2 to 5 reach the caller as they are\", but step 5 includes the context extension, and the next sentence says its error becomes `LIFECYCLE_FAILED` (`kernel.ts:99-103`)."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/README.md:285`: "the `KEY_NAMESPACE_MISMATCH` row is too broad. \"a module acts on a key it does not own\" also describes get, contribute, read and subscribe, which never raise this code (`key-access.ts:37-45`). Line 89 is precise; this table row, read on its own, is not. This is the spec's own wording (`kernel.md:112`)."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/README.md:288` and `:292`: "two access-denied rows are imprecise. \"the owner … is not among the dependencies of the module\" is false for a module using its own key or a kernel key; neither raises the error (`key-access.ts:38-39`). Line 291 already uses the precise form, \"whose key it may not use\", so the table is inconsistent. This is also the spec's wording (`kernel.md:115,119`)."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/README.md:11` (and `:30`): "packages that do not exist are described as existing. \"The server kernel (`@ork/server-kernel`) and the web kernel (`@ork/web-kernel`) are built on top of this package.\" Neither package exists [...] This matches ADR 0001 and the epic. Still, the docs-writer rule says \"Planned or deferred behavior is described as such\"."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/README.md:188`: "a word the glossary rules out. \"Each entry is a module contribution\". `.claude/rules/naming.md:57` lists \"entry\" under \"Do not call it\" for a module contribution, and the rule covers documents (line 17)."
  - Outcome: still open. Passed on to the caller as a nit.

## Repeated runs

- `docs-writer`, run 2: the round 1 review requested changes; all six findings of round 1 were sent to it.
- `code-reviewer`, run 2: full review after the fixes.

## Disagreements

None.

## Where the code and the epic disagree

Reported by `docs-writer`, run 1:

- "**Frozen contribution lists.** Epic, \"Kernel rules / States / Extension points\": \"their contribution lists are frozen once the registering state ends.\" Code, `packages/kernel/src/extension-point/extension-point.ts:62` and `:102-106`: the stored list is never frozen. Contributing is blocked by state after registering, and every read returns a frozen copy (`Object.freeze([...])`). Observable behavior is the same."
- "**Event handler order.** Epic, rules, \"Order\": \"Event subscribers are called in subscription order.\" Code, `event-bus.ts:68-78`: handlers are started in subscription order inside `Promise.all(subscriptions.map(async ...))`, so they run side by side."
- "**Context extension failure.** Epic K11: \"if the context extension throws for module X, the start fails as a `register` failure of X.\" Code, `kernel.ts:73-104` and `:186`: the contexts of all modules are built, and the extension is called for each in module order, before the first `register` hook. A throw gives `LIFECYCLE_FAILED` for X, but X's `register` and every other hook never ran."
- "**`register` is required.** Epic K3: \"`register` is required, `start` and `stop` are optional.\" Code, `module-definition.ts:62-74`: this is a type-level requirement only (`module-definition.test-d.ts:116`). `defineModule` does not check at run time."
- "**Contribution reads by dependents.** Epic K6 describes \"the owner reads the list.\" Code, `extension-point.ts:108-114`: any module that may use the key (a dependent, or the owner itself) can read."
- "**Host reads in registering.** The epic's K11 says the host reads services \"after registering\". The code and the K13 table allow `getService` already in registering, and `readContributions` from starting on."

Reported by `docs-writer`, run 2:

- "The Concepts entry \"Host\" still says \"declares kernel keys\". It copies the glossary in `.claude/rules/naming.md` and the epic, and I did not rewrite it. In the code, \"declare\" applies only to extension points, and the host provides services and publishes events under kernel keys. The glossary entry may need the same fix."

## Points the agents settled

Quoted from `docs-writer`, run 1:

- "**No code examples.** I used inline identifiers only and fenced no code, so the README follows the \"without code examples\" rule."
- "**Form.** No README exists elsewhere in the repo. I followed the form of `docs/decisions/*` and the epic: sentences with bold lead-ins, bullet lists, tables."
- "**README scope.** I included a \"Public API\" section listing the exports, because the epic's definition of done says the public API is described there."
- "**Error table moduleId column.** [...] I filled \"Module id\" from the code, per code."
- "**Details column.** [...] I named the typed `details` fields from `errors.ts` (`cyclePath`, `missingDependencies`, `failures`)."
- "**Reasons left out.** I wrote no reason for these, because none is recorded anywhere I found: why a kernel instance is single-use; why transitive dependencies grant no access; why a key's value type is invariant."
- "**Handler error record.** The README names the record's fields (`keyId`, `cause`, `moduleId`, level `error`) but not its message text."
- "**Links.** I linked the ADRs for the decisions (0001, 0003, 0007) and not `docs/epics/kernel.md`, because the epic is to be moved to GitHub issues."

## Still open

- The five nits of round 2.
- The places where the code and the epic disagree, listed above.
