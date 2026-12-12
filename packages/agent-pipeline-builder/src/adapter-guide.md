# Adapter guide

An adapter is the code that runs the presets of this package in an agent framework. The package gives data and pure functions. The adapter owns everything that happens at run time: it starts the model, counts, stops, and reads and writes files.

This guide says what each part of a built preset means and what the adapter has to do with it. The types of the package carry the same meaning in their comments; this guide is for a reader who has only the JSON files.

## Get the presets

There are two ways, and they give the same data.

Build in memory, when the adapter is written in TypeScript and can import the package:

```ts
import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets,
  buildPipelinePresetsFromConfig,
  loadAgentPipelineBuilderConfig
} from '@metanart/agent-pipeline-builder'

const { config } = await loadAgentPipelineBuilderConfig()
const agentPresetByName = buildAgentPresetsFromConfig(config)
const documentKindPresetByKind = buildDocumentKindPresets(config.documentKindForms)
const pipelinePresetByName = buildPipelinePresetsFromConfig(config)
```

Read the files that the command `agent-pipeline-builder build` writes:

```
<output directory>/
  presets.json
  agents/<agent preset name>.json
  documents/<document kind>.json
  pipelines/<pipeline preset name>.json
```

The output directory is `static` unless the config or the option `--output-directory` names another one.

`presets.json` is the preset index: `agentPresetNames`, `documentKinds` and `pipelinePresetNames` name the presets that the last build wrote. The build removes no files, so a file that the index does not name is left from an earlier build: do not read it.

Read the whole output directory with one call:

```ts
import { loadPresets } from '@metanart/agent-pipeline-builder'

const { agentPresetByName, documentKindPresetByKind, pipelinePresetByName } = await loadPresets({
  outputDirectory: 'static'
})
```

`loadPresets` reads the preset index, then the files that the index names, and checks each of them. It does not read the config. The option `outputDirectory` is `static` when it is not given, and a relative one is resolved from the option `workingDirectory`, which is the current directory when it is not given. The result holds a preset of every written document kind and of every pipeline preset that the index names.

Its errors name what to do:

| Code                                                                              | Meaning                                                                                                                                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preset-index-not-found`                                                          | The output directory has no `presets.json`: nothing was built into it, it is another directory, or an older builder built it. `details.outputDirectory` names the directory. |
| `invalid-preset-index`                                                            | `presets.json` is not a preset index of this version of the builder.                                                                                                         |
| `preset-file-not-read`                                                            | A file that the index names is not there, or a file is not JSON.                                                                                                             |
| `invalid-agent-preset`, `invalid-document-kind-preset`, `invalid-pipeline-preset` | A file is not a preset of this version of the builder, or the `kind` of a document kind preset is not the name of its file.                                                  |

Each of the last three has the path of the file in `details.filePath`. The loading stops at the first wrong file in the order of the index. In every case the answer is the same: build the presets again.

An adapter that reads the files itself, in another way than from a directory, checks each one:

```ts
import { readFile } from 'node:fs/promises'

import {
  parseAgentPreset,
  parseDocumentKindPreset,
  parsePipelinePreset
} from '@metanart/agent-pipeline-builder'

const agentPreset = parseAgentPreset(JSON.parse(await readFile(agentPresetFilePath, 'utf8')), {
  filePath: agentPresetFilePath
})
const documentKindPreset = parseDocumentKindPreset(
  JSON.parse(await readFile(documentKindPresetFilePath, 'utf8')),
  { filePath: documentKindPresetFilePath }
)
const pipelinePreset = parsePipelinePreset(
  JSON.parse(await readFile(pipelinePresetFilePath, 'utf8')),
  { filePath: pipelinePresetFilePath }
)
```

Each function returns the preset with its type. A value that is not a preset of this version of the builder gives the error `invalid-agent-preset`, `invalid-document-kind-preset` or `invalid-pipeline-preset`: its `details` hold what the second argument gave, and its `problems` name every field that is missing, unknown or of a wrong kind, each with the `path` to it. A field that this version does not write is a problem too, so a file of another version of the builder is rejected: build the presets again.

All these errors, and the error `invalid-config` of a config that the builder does not accept, are an `AgentPipelineBuilderError` with a `code`, `details` and `problems`.

Take every value from the presets. A config can change the forms of the documents, the texts and the limits, so a value that the adapter writes in its own code goes out of date.

## Terms

- A **session** is one run of one agent on one task.
- A **step** is one call of the model with its answer. The answer can hold several tool calls.
- A **tool call** is one call of one tool, with its result.

These are the three scopes of the limits.

## The agent preset

| Field                         | What the adapter does with it                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `role`, `specialization`      | Nothing. They say what the preset was built from.                                                                                                                                                                                      |
| `model.name`                  | Runs this model. `null` means that the config gives no model name for the tier of the agent: the adapter cannot start the agent and says so.                                                                                           |
| `model.tier`                  | Nothing. The name is already chosen by it.                                                                                                                                                                                             |
| `model.fallbackNames`         | Tries these models in their order when the main one does not answer.                                                                                                                                                                   |
| `model.effort`                | Sets the reasoning effort of the provider: `low`, `medium` or `high`. `null` leaves the default of the provider.                                                                                                                       |
| `model.temperature`           | Sets the temperature. `null` leaves the default of the provider.                                                                                                                                                                       |
| `instructions`                | Gives the text to the model as the instructions of the agent, as it is.                                                                                                                                                                |
| `workFolderInstructions`      | Gives the text to a session that has a work folder, before what the adapter says about where the folder is and how its tools reach it. It says what the capabilities let the agent do there. `null` for an agent without capabilities. |
| `tools`                       | Declares each tool and carries it out. See "Tools of the package".                                                                                                                                                                     |
| `capabilities`                | Gives the agent the tools of the framework that these capabilities allow. See "Capabilities".                                                                                                                                          |
| `writtenDocumentKinds`        | Creates one document of each kind for the session. See "Documents".                                                                                                                                                                    |
| `session`, `step`, `toolCall` | Counts, warns, compacts and stops. See "Limits", "Notices" and "Compaction".                                                                                                                                                           |

## Documents

A session has one document of each kind that the agent writes. The input of the tool `finish-document` names a document by its kind alone, so two documents of one kind in a session cannot be told apart.

A document kind preset holds:

| Field      | Meaning                                                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `kind`     | The document kind.                                                                                                                 |
| `format`   | The format of the text. It is `markdown`.                                                                                          |
| `purpose`  | What a document of this kind is for.                                                                                               |
| `sections` | The sections in their order: the `heading`, whether the section `isRequired`, and the `instructions` that say what to write in it. |
| `template` | The text of a new document: the headings of the required sections. It is empty when the form has no required sections.             |

The adapter:

1. Creates each document of the agent from its `template` before the first step of the session.
2. Gives the agent a way to change its own documents. This does not depend on `capabilities`: an agent without `write-files` still writes its documents.
3. Tells the agent where its documents are. The instructions of the agent describe the form of each document and how to write and finish it, and do not say where it is.

The reference, a document given from outside, has no form and no preset.

## Tools of the package

Each entry of `tools` is a whole contract: the `name`, the `description` for the model, and the `inputSchema` and the `outputSchema` in JSON Schema. The package does not carry the tools out. The adapter does.

The package has the types of what each tool takes and returns: `TFinishDocumentToolInput`, `TFinishDocumentToolOutput`, `TSubmitVerdictToolInput` and `TSubmitVerdictToolOutput`. The contracts and these types are made from the same definition, so they do not differ.

```ts
import type {
  TFinishDocumentToolInput,
  TFinishDocumentToolOutput
} from '@metanart/agent-pipeline-builder'

function finishDocument(input: TFinishDocumentToolInput): TFinishDocumentToolOutput {
  // …
}
```

`TFinishDocumentToolInput` allows every written document kind. The `inputSchema` in the preset of an agent allows only the kinds that this agent writes, so check the input of the model against the `inputSchema`.

A framework that takes Zod schemas gets them from the contract. The package does not export Zod schemas: make them with the Zod of the adapter, from a preset built in memory or read from a file:

```ts
import { z } from 'zod'

const inputSchema = z.fromJSONSchema(toolPreset.inputSchema)
const outputSchema = z.fromJSONSchema(toolPreset.outputSchema)
```

### finish-document

The input is `documentKind`, one of the kinds that the agent writes. The adapter:

1. Reads the text of the document of this kind.
2. Checks the text against the form:

   ```ts
   import { checkDocumentText } from '@metanart/agent-pipeline-builder'

   const documentProblems = checkDocumentText(documentKindPresetByKind[documentKind], documentText)
   ```

3. When the list is empty, closes the document, so that it can no longer be changed, and returns `{ isFinished: true, problems: [] }`.
4. When the list is not empty, leaves the document open and returns `isFinished: false` with the `message` of every problem in `problems`.

`checkDocumentText` reports a required section that is missing, a section that has no text, and a section that is in the text more than once. It takes a line that starts with `## ` for the heading of a section, and it does not take lines inside a fenced code block for headings. It allows sections that the form does not have, and it does not check the order of the sections.

### submit-verdict

The input is `verdict`: `approved` when the work can go on as it is, `changes-required` when it has to be changed first. The verdict is about the findings of the agent, and the description of the tool tells the agent to finish its findings first. So the adapter submits the verdict only when the `findings` document of the session is finished, and returns `{ isSubmitted: true, problems: [] }`. Otherwise it returns `isSubmitted: false` and says in `problems` what stops it. A submitted verdict can no longer be changed.

## Capabilities

The capabilities say what the agent may do in the working directory. The adapter chooses the tools of the framework that fit them.

| Capability     | The agent may                                                |
| -------------- | ------------------------------------------------------------ |
| `read-files`   | read the files of the working directory and search in them   |
| `write-files`  | create, change and delete the files of the working directory |
| `run-commands` | run commands in the working directory                        |

An agent that has `run-commands` and does not have `write-files` runs commands that must leave the files of the working directory as they are. A command can still change a file, so the adapter protects the working directory as well as the framework allows. The preset cannot guarantee it.

An empty list means that the agent works on its documents alone.

The field `workFolderInstructions` of the agent preset tells the agent what its capabilities let it do in the work folder. The adapter adds where the folder is, how its tools name the files and what shell runs the commands.

## Limits

`session.limits`, `step.limits` and `toolCall.limits` hold one entry for each limit of the scope. `null` means that the limit is off. A limit that is on holds its `maximum`, its `unit` and its `stopEffect`.

A count reaches a maximum when it is equal to it or greater. The same holds for every threshold in this guide.

The units are `millisecond`, `token`, `microdollar` and `count`.

### What the limits count

| Limit                       | Scopes        | What it counts                                                                                   |
| --------------------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `duration`                  | all           | Time from the start of the scope.                                                                |
| `token-count`               | all           | Tokens of the scope, input and output together, cache reads and writes included.                 |
| `cost`                      | all           | Money that the scope spends, counted from its tokens at the price of the model and of the cache. |
| `agent-step-count`          | session       | Steps of the session.                                                                            |
| `tool-call-count`           | session, step | Tool calls of the session in all its steps together, or tool calls in the answer of the step.    |
| `repeated-agent-step-count` | session       | Identical steps in a row.                                                                        |
| `subagent-depth`            | session       | Levels of subagents below the session.                                                           |
| `input-token-count`         | step          | Input tokens that the model call of the step receives: the size of its context.                  |
| `output-token-count`        | step          | Output tokens of the model call of the step, thinking and tool inputs included.                  |
| `tool-result-token-count`   | tool call     | Tokens of the result that the tool returns to the model.                                         |

Two steps are identical when they make the same tool calls: the same tools with the same inputs in the same order. The text of the answers is not compared, and a step without tool calls is not counted. The count is the length of the run, and the first step that differs starts it again.

### What the stop effects do

| Stop effect            | Scopes    | What the adapter does                                                                                                                                  |
| ---------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `interrupt`            | all       | Interrupts the scope in the middle of its work.                                                                                                        |
| `end-after-agent-step` | session   | Lets the running step finish and starts no next one.                                                                                                   |
| `end-after-tool-call`  | step      | Lets the running tool calls of the step finish and starts no next one.                                                                                 |
| `skip-tool-call`       | step      | Does not start the next tool call of the step and lets the tool calls after it go on.                                                                  |
| `truncate-answer`      | step      | Ends the answer of the model where it reaches the stop and keeps what came before. A tool call that was cut before it was complete is not carried out. |
| `truncate-tool-result` | tool call | Ends the result of the tool where it reaches the stop and keeps what came before.                                                                      |

## Notices

A notice is a text that the adapter sends to the agent at a set moment. It reaches the agent as a message that is added to its conversation before its next step. An entry of `session.notices` that is `null` is off. An entry that is on names its `trigger`: `threshold`, `interval` or `stop`.

### warn-before-stop

It tells the agent ahead that a limit is close.

- `thresholdBySessionLimit` holds the count of each session limit at which the notice is sent, and `instructionsBySessionLimit` holds the text for that limit. The text depends on the stop effect of the limit and ends with the list of the documents that this agent writes.
- `thresholdByStepLimit` and `instructionsByStepLimit` hold the same for the step limit `input-token-count`. When the compaction is on, this threshold is counted from the threshold of the compaction, and the text warns about the compaction. When it is off, both speak about the limit itself.
- A `null` threshold means no notice for that limit.

The notice is sent once for a limit, when its count first reaches the threshold. For a count that starts again, such as the identical steps in a row, it is sent every time the count reaches the threshold again.

### update-checkpoint

It reminds the agent to update its handover. `intervalByLimit` holds an interval for each session limit, or `null`. Every time the count of a limit grows by its interval, the adapter sends `instructions`, whether a stop comes or not. No role has this notice by default.

### write-handover

It lets the stopped agent write its documents, the handover among them. When a limit stops the session, the adapter sends `instructions` and lets the agent make at most `reservedAgentStepCount` more steps, whichever limit of the session stopped it. The `instructions` end with the list of the documents that this agent writes.

The `instructions` of an agent with this notice already say that a stop comes with a few more steps for the documents. So send the notice and give the steps: an agent that was told so and gets neither loses its handover.

The reserved steps come over the limit of the steps: with a limit of 100 steps and 3 reserved steps the session makes at most 103.

The notice is `null` for an agent that does not write a `handover`, unless its definition switches the notice on.

## Compaction

`session.compaction` is `null` when the compaction is off: the definition of the agent switched it off, or the step limit `input-token-count` is off.

When it is on, the adapter looks at the input of each step before the step starts. When the input would reach `threshold` tokens, the adapter replaces the conversation with a summary of it. `instructions` is what the model is told when it writes the summary. The instructions of the agent and its tools stay as they are.

The step limit `input-token-count` stays in force above the threshold: it stops a step whose input is too large after the compaction as well.

## The pipeline preset

A pipeline preset says how agents work on one task together. It has four scopes:

- the **pipeline** runs its cycles in their order;
- a **cycle** runs rounds until a round ends with a verdict that does not ask for another round;
- a **round** runs its steps in the order of the step kinds: `work`, then `review`;
- a **step** runs sessions of one agent until it has its result or until its stop handlers pass its end up.

A cycle starts only when the cycle before it ended with the verdict `approved`. A round of a cycle starts again when the review of the last round ended with one of the verdicts in `nextRoundVerdicts` of the cycle, `changes-required`, and the round limit of the cycle allows another round. The review step starts only when the work step has its result.

### The step

| Field                       | What the adapter does with it                                                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `agentPresetName`           | Runs every session of the step with the agent preset of this name.                                                                                                             |
| `resultDocumentKind`        | Takes the step as done when a session of it ended by itself and finished the document of this kind.                                                                            |
| `isVerdictRequired`         | When it is `true`, takes the step as done only when that session also submitted a verdict. It is `true` for the review step.                                                   |
| `sessionTask`               | Gives the session the task `firstRound` in the first round of the cycle and `laterRound` in every round after it.                                                              |
| `givenDocumentInstructions` | Puts this text before the list of the given documents. Each line of the list says where a document is and gives its `description`.                                             |
| `givenDocuments`            | Gives the session these documents, in the order of the list, each with its `description`. See "Given documents".                                                               |
| `limitInstructions`         | Gives these texts to every session of the step next to the instructions of its agent. They speak of the limits of the pipeline, the cycle, the round and the step that are on. |
| `limits`                    | Counts and stops. See "Limits of the pipeline".                                                                                                                                |
| `stopHandlers`              | Decides what comes after a session that ended without the result of the step. See "Stop handlers".                                                                             |

### Given documents

| `source`   | The document                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `task`     | The task of the pipeline.                                                                                                                                                                              |
| `cycle`    | The document of the kind `documentKind` that the step `stepKind` finished in the last round of the earlier cycle `cycleName`.                                                                          |
| `round`    | The document of the kind `documentKind` that the step `stepKind` finished in the `current` round or in the `previous` one. A session of the first round gets no document of the previous round.        |
| `handover` | The handover that the session before it in the same step finished. A session gets it only when it starts after the handler `start-next-from-handover` and the session before it finished its handover. |

When a step ran several sessions in a round, the document comes from the last of them that finished it.

### Limits of the pipeline

The scopes have these limits, with the same entries as the limits of an agent: `maximum`, `unit` and `stopEffect`, or `null` when the limit is off.

| Limit                 | Scopes         | What it counts                                                 |
| --------------------- | -------------- | -------------------------------------------------------------- |
| `duration`            | all            | Time from the start of the scope.                              |
| `token-count`         | all            | Tokens of all the sessions of the scope.                       |
| `cost`                | all            | Money that the sessions of the scope spend.                    |
| `pipeline-step-count` | pipeline       | Steps that the pipeline started, each step of each round once. |
| `agent-session-count` | pipeline, step | Sessions of the pipeline, or sessions of the step in a round.  |
| `round-count`         | cycle          | Rounds of the cycle.                                           |

| Stop effect               | What the adapter does                                                 |
| ------------------------- | --------------------------------------------------------------------- |
| `interrupt`               | Interrupts the running session in the middle of its work.             |
| `end-after-agent-step`    | Lets the running step of the session finish and starts no next one.   |
| `end-after-agent-session` | Lets the running session finish and starts no next session.           |
| `end-after-pipeline-step` | Lets the running step of the pipeline finish and starts no next step. |
| `end-after-round`         | Lets the running round finish and starts no next round.               |
| `end-after-cycle`         | Lets the running cycle finish and starts no next cycle.               |

A stop of a limit of the pipeline ends the run: the stop handlers do not start a session after it.

### Stop handlers

`stopHandlers` of each scope hold one list for each trigger:

| Trigger                | When the list runs                                              |
| ---------------------- | --------------------------------------------------------------- |
| `after-stop`           | A limit of the session or of the scope stopped the scope below. |
| `after-failure`        | The scope below ended with an error.                            |
| `after-incomplete-end` | The scope below ended by itself without its result.             |

The adapter runs the handlers of the list in their order. Each handler has a `runCondition`:

- `always`: it runs;
- `repeats-remain`: it runs while its repeat can still run: the handler itself when it is a repeat, or else the nearest repeat after it;
- `repeats-exhausted`: it runs once the nearest repeat before it ran `maximumRepeatCount` times.

A repeat is a handler with `maximumRepeatCount`. The adapter counts the runs of each repeat in each run of its step and does not run a repeat while a limit of its scope or of a scope above it has stopped the work.

| Handler                    | Scopes | What the adapter does                                                                                                                                                                                  |
| -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `escalate`                 | all    | Passes the end up to the scope above, as if the list ended. The end of the pipeline ends the run.                                                                                                      |
| `retry`                    | all    | Runs the scope again from its start.                                                                                                                                                                   |
| `start-next-from-handover` | step   | Starts a new session of the step and gives it the handover of the session that ended.                                                                                                                  |
| `resume`                   | step   | Goes on with the session that ended.                                                                                                                                                                   |
| `resume-with-instruction`  | step   | Goes on with the session that ended and gives it `instruction`.                                                                                                                                        |
| work handlers              | step   | `check-consistency`, `reconstruct-handover`, `keep-partial-result`, `discard-result`, `roll-back-to-checkpoint` and `compensate-actions` do work on the result of the session before the next handler. |

When the list ends and no handler started the scope again, the end passes up to the scope above, as with `escalate`. An adapter that cannot run a handler of a preset refuses the preset before it starts the run.

The default handlers of a step start a new session from the handover up to two times after a stop or an end without the result, then pass the end up; after an error they pass it up at once. The default handlers of the round, the cycle and the pipeline pass every end up.

## What the package does not define

The adapter or the pipeline above it decides these:

- the task that the agent gets, and how it is given;
- the working directory of the session;
- where the documents of the session are stored and how their files are named;
- how a finished document and a submitted verdict are kept from change, and who reads them;
- which documents the agent reads, and where they come from, when no pipeline preset gives them;
- how tokens are counted and at what prices the cost is counted;
- what happens after the session is stopped, when no pipeline preset says it.
