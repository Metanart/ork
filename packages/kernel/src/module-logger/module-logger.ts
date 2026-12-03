import type { ILogger, TLogFields } from "../logger/logger.js";

export function createModuleLogger(logger: ILogger, moduleId: string): ILogger {
  const addModuleId = (fields?: TLogFields): TLogFields => ({ ...fields, moduleId });
  return {
    debug: (message, fields) => {
      logger.debug(message, addModuleId(fields));
    },
    info: (message, fields) => {
      logger.info(message, addModuleId(fields));
    },
    warn: (message, fields) => {
      logger.warn(message, addModuleId(fields));
    },
    error: (message, fields) => {
      logger.error(message, addModuleId(fields));
    },
  };
}
