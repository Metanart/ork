export const AGENT_PIPELINE_BUILDER_CLI_USAGE = [
  'Usage: agent-pipeline-builder build [options]',
  '',
  'Builds the presets of the agents of the config file and of the document kinds,',
  'and writes each of them into a JSON file: the agents into the agents directory',
  'and the document kinds into the documents directory of the output directory.',
  '',
  'Options:',
  '  --output-directory <directory>  The output directory. It wins over the config file.',
  '  --config <file>                 The path of the config file.',
  '  --help                          Prints this help.'
].join('\n')
