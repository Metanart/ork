import { createLogger } from "../logger/logger.js";
import type { ILogger } from "../logger/logger.js";

export function createModuleLogger(logger: ILogger, moduleId: string): ILogger {
  return createLogger((level) => (message, fields) => {
    logger[level](message, { ...fields, moduleId });
  });
}
