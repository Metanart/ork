---
'@metanart/kernel': minor
---

Reject a context extension result that the kernel cannot copy into the module context without loss. The result must be a plain object, an object literal or an object without a prototype, whose own fields are all enumerable data fields. An instance of a class, an array, a field with a getter or a setter and a field that is not enumerable now fail `start` with the new error code `INVALID_CONTEXT_EXTENSION` and the module id, instead of losing methods, fields or live getter values silently. A field may still hold any value, an instance of a class included.
