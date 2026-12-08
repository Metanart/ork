import { realpath } from 'node:fs/promises'
import { sep } from 'node:path'
import {
  type CopyOptions,
  type FileContent,
  LocalFilesystem,
  type RemoveOptions,
  type WriteOptions
} from '@mastra/core/workspace'

import { FinishedDocumentError } from './finished-document-error.js'
import type { TSessionFilesystemOptions } from './session-filesystem.types.js'

const MISSING_PATH_ERROR_CODES: readonly unknown[] = ['ENOENT', 'ENOTDIR']

function isMissingPathError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && MISSING_PATH_ERROR_CODES.includes(error.code)
}

export class SessionFilesystem extends LocalFilesystem {
  readonly #mountPath: string
  readonly #listFinishedDocumentPaths: () => readonly string[]

  constructor({ mountPath, listFinishedDocumentPaths, ...options }: TSessionFilesystemOptions) {
    super(options)
    this.#mountPath = mountPath
    this.#listFinishedDocumentPaths = listFinishedDocumentPaths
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

  async #resolveRealPath(path: string): Promise<string | undefined> {
    const absolutePath = this.resolveAbsolutePath(path)
    if (absolutePath === undefined) {
      return undefined
    }
    try {
      return await realpath(absolutePath)
    } catch (error) {
      if (isMissingPathError(error)) {
        return absolutePath
      }
      throw error
    }
  }

  async #refuseFinishedDocuments(path: string): Promise<void> {
    const targetRealPath = await this.#resolveRealPath(path)
    if (targetRealPath === undefined) {
      return
    }
    for (const documentPath of this.#listFinishedDocumentPaths()) {
      if (!documentPath.startsWith(`${this.#mountPath}/`)) {
        continue
      }
      const documentRealPath = await this.#resolveRealPath(
        documentPath.slice(this.#mountPath.length + 1)
      )
      if (
        documentRealPath === targetRealPath ||
        documentRealPath?.startsWith(`${targetRealPath}${sep}`) === true
      ) {
        throw new FinishedDocumentError(documentPath)
      }
    }
  }
}
