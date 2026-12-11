---
'@metanart/kernel': patch
---

Keep a failing logger from breaking `publish`. When the logger threw while it recorded the error of an event handler, `publish` rejected with the error of the logger before the other handlers had finished, and a `publish` that nobody awaited left an unhandled rejection. Now the kernel writes the error of the handler and the error of the logger to the console as an `error` record with `moduleId`, `keyId`, `cause` and `loggerError`, and the publishing completes when every handler has finished. If the console throws as well, the kernel drops that error.
