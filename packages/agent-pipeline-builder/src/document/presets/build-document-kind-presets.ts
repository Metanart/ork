import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
import { WRITTEN_DOCUMENT_KINDS } from '../kinds/written-document-kinds.js'

import { buildDocumentKindPreset } from './build-document-kind-preset.js'
import type {
  TDocumentKindFormDefinitionByKind,
  TDocumentKindPresetByKind
} from './document-kind-presets.types.js'

export function buildDocumentKindPresets(
  documentKindFormDefinitionByKind: TDocumentKindFormDefinitionByKind = {}
): TDocumentKindPresetByKind {
  return buildRecordFromKeys(WRITTEN_DOCUMENT_KINDS, (documentKind) =>
    buildDocumentKindPreset(documentKind, documentKindFormDefinitionByKind[documentKind])
  )
}
