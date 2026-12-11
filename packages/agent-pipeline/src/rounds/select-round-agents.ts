import type {
  TDesignRoundAgents,
  TRoundAgent,
  TRoundAgents,
  TRoundRole,
  TSelectRoundAgentsOptions
} from './round.types.js'
import { RoundError } from './round-error.js'

function selectRoundAgent(
  role: TRoundRole,
  { agentByName, agentPresetByName }: TSelectRoundAgentsOptions
): TRoundAgent {
  const agent = agentByName[role]
  const agentPreset = agentPresetByName[role]
  if (agent === undefined || agentPreset === undefined) {
    throw new RoundError(
      'ROUND_AGENT_MISSING',
      `The round needs the agent "${role}", and there is no agent or no preset of this name`,
      { agentPresetName: role }
    )
  }
  return { agent, agentPreset }
}

export function selectRoundAgents(options: TSelectRoundAgentsOptions): TRoundAgents {
  return {
    developer: selectRoundAgent('developer', options),
    reviewer: selectRoundAgent('reviewer', options)
  }
}

export function selectDesignRoundAgents(options: TSelectRoundAgentsOptions): TDesignRoundAgents {
  return {
    architect: selectRoundAgent('architect', options),
    reviewer: selectRoundAgent('reviewer', options)
  }
}
