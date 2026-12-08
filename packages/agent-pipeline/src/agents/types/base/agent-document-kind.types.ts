import type { TContractForm } from '@/contracts'

export type TAgentDocumentKind =
  /** What is to be done and how to tell that it is done. */
  | 'task'
  /** In which order, with which priority and with which dependencies the tasks are done, without repeating their content. */
  | 'plan'
  /** How the system works now, as its code and its data show it. */
  | 'analysis'
  /** How the system is to work, and what is to change for it. */
  | 'design'
  /** Why the system is broken: the cause of a failure and the evidence for it. */
  | 'diagnosis'
  /** What was done and why. */
  | 'report'
  /** How to go on with work that is not finished. */
  | 'handover'
  /** What is wrong, in someone's work or in a running system. */
  | 'findings'
  /** A document given from outside, to read as it is. It has no form. */
  | 'reference'

export type TAgentDocumentKindDetails = {
  readonly [GKind in TAgentDocumentKind]: {
    readonly kind: GKind
    readonly description: string
    readonly form?: TContractForm
    readonly unfinishedGuidance?: string
  }
}[TAgentDocumentKind]
