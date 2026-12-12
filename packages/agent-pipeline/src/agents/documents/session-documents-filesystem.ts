import { realpath } from 'node:fs/promises'
import { sep } from 'node:path'
import {
  type CopyOptions,
  type FileContent,
  LocalFilesystem,
  type RemoveOptions,
  type WriteOptions
} from '@mastra/core/workspace'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { DocumentFinishedError } from './document-finished-error.js'
import { isFileSystemError } from './is-file-system-error.js'
import { readFinishedDocumentKinds } from './read-finished-document-kinds.js'
import { resolveDocumentFilePath, resolveDocumentsDirectory } from './session-document-paths.js'
import type { TSessionDocumentsFilesystemOptions } from './session-documents.types.js'

async function resolveRealPath(absolutePath: string): Promise<string> {
  try {
    return await realpath(absolutePath)
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return absolutePath
    }
    throw error
  }
}

export class SessionDocumentsFilesystem extends LocalFilesystem {
  readonly #sessionDirectory: string
  readonly #writtenDocumentKinds: readonly TWrittenDocumentKind[]

  constructor({ sessionDirectory, writtenDocumentKinds }: TSessionDocumentsFilesystemOptions) {
    super({ basePath: resolveDocumentsDirectory(sessionDirectory) })
    this.#sessionDirectory = sessionDirectory
    this.#writtenDocumentKinds = writtenDocumentKinds
  }

  override async writeFile(
    path: string,
    content: FileContent,
    options?: WriteOptions
  ): Promise<void> {
    await this.#refuseFinishedDocuments(path)
    return super.writeFile(path, content, options)
  }

  override async appendFile(path: string, content: FileContent): Promise<void> {
    await this.#refuseFinishedDocuments(path)
    return super.appendFile(path, content)
  }

  override async deleteFile(path: string, options?: RemoveOptions): Promise<void> {
    await this.#refuseFinishedDocuments(path)
    return super.deleteFile(path, options)
  }

  override async copyFile(
    sourcePath: string,
    targetPath: string,
    options?: CopyOptions
  ): Promise<void> {
    await this.#refuseFinishedDocuments(targetPath)
    return super.copyFile(sourcePath, targetPath, options)
  }

  override async moveFile(
    sourcePath: string,
    targetPath: string,
    options?: CopyOptions
  ): Promise<void> {
    await this.#refuseFinishedDocuments(sourcePath)
    await this.#refuseFinishedDocuments(targetPath)
    return super.moveFile(sourcePath, targetPath, options)
  }

  override async rmdir(path: string, options?: RemoveOptions): Promise<void> {
    await this.#refuseFinishedDocuments(path)
    return super.rmdir(path, options)
  }

  async #refuseFinishedDocuments(path: string): Promise<void> {
    const absolutePath = this.resolveAbsolutePath(path)
    if (absolutePath === undefined) {
      return
    }
    const changedPath = await resolveRealPath(absolutePath)
    const finishedDocumentKinds = await readFinishedDocumentKinds({
      sessionDirectory: this.#sessionDirectory,
      writtenDocumentKinds: this.#writtenDocumentKinds
    })
    for (const documentKind of finishedDocumentKinds) {
      const documentPath = await resolveRealPath(
        resolveDocumentFilePath(this.#sessionDirectory, documentKind)
      )
      if (documentPath === changedPath || documentPath.startsWith(changedPath + sep)) {
        throw new DocumentFinishedError(documentKind)
      }
    }
  }
}
