#!/usr/bin/env node
import { runAgentPipelineBuilderCli } from './run-agent-pipeline-builder-cli.js'

process.exitCode = await runAgentPipelineBuilderCli({
  commandArguments: process.argv.slice(2),
  workingDirectory: process.cwd(),
  writeOutput: (text) => {
    process.stdout.write(text + '\n')
  },
  writeError: (text) => {
    process.stderr.write(text + '\n')
  }
})
