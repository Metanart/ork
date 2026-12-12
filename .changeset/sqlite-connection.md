---
'@metanart/database': minor
---

Add `openConnection`, which opens a Kysely connection to a SQLite database from connection settings (the path of a file or `:memory:`, and an optional busy timeout), in WAL mode and with foreign keys enforced. The database file is opened when the connection is opened; when it cannot be opened, `openConnection` throws `DatabaseError` with the code `OPEN_FAILED`, the path in the details and the error of the driver as the cause. Add `assertConnectionSettings`, which checks connection settings without opening a file. Add `DatabaseError` and `isDatabaseError`; invalid connection settings throw `DatabaseError` with the code `INVALID_SETTINGS`.
