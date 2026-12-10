export const AGENT_PIPELINE_BUILDER_CLI_USAGE = [
  'Usage: agent-pipeline-builder build [options]',
  '',
  'Builds the agent presets of the config file and writes each of them into a JSON file.',
  '',
  'Options:',
  '  --output-directory <directory>  The directory of the JSON files. It wins over the config file.',
  '  --config <file>                 The path of the config file.',
  '  --help                          Prints this help.'
].join('\n')
