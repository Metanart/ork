import { describe, expect, it } from 'vitest'

import { buildDocumentKindPreset } from './build-document-kind-preset.js'
import { buildDocumentKindPresets } from './build-document-kind-presets.js'

describe('buildDocumentKindPresets', () => {
  it('builds a preset of every document kind that can be written', () => {
    const documentKindPresetByKind = buildDocumentKindPresets()

    expect(Object.keys(documentKindPresetByKind)).toStrictEqual([
      'task',
      'plan',
      'analysis',
      'design',
      'diagnosis',
      'report',
      'handover',
      'findings'
    ])
  })

  it('builds the preset of a document kind under the name of the kind', () => {
    const documentKindPresetByKind = buildDocumentKindPresets()

    expect(documentKindPresetByKind.report).toStrictEqual(buildDocumentKindPreset('report'))
  })

  it('builds the preset of a document kind from the form given for the kind', () => {
    const documentKindPresetByKind = buildDocumentKindPresets({
      report: { purpose: 'A custom purpose.' }
    })

    expect(documentKindPresetByKind.report).toStrictEqual(
      buildDocumentKindPreset('report', { purpose: 'A custom purpose.' })
    )
  })

  it('keeps the default form of a document kind that has no given form', () => {
    const documentKindPresetByKind = buildDocumentKindPresets({
      report: { purpose: 'A custom purpose.' }
    })

    expect(documentKindPresetByKind.handover).toStrictEqual(buildDocumentKindPreset('handover'))
  })
})
