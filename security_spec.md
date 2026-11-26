# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Unique Order Lock (Write-Once)**: Only valid order numbers (`28..33` or `35..59`) may be submitted, and each order can only be submitted once (`picks/order_{order}`, `allow update, delete: if false`).
2. **Confidentiality / Zero Pick Reads**: `/picks` has `allow get, list: if false;` so individual `order -> organization` mappings are never readable from any client.
3. **Atomic Summary Sync**: Creating `picks/order_{order}` MUST atomically create or update `/summary/overview` in the same transaction (`getAfter` / `existsAfter` / `Map.diff()` enforcement).
4. **Strict Keys & Server Timestamps**: Every write enforces exact key allowlisting (`hasAll` + `hasOnly`), bounded field sizes, valid province names, and server timestamps (`request.time`).
5. **No Open List Queries**: `summary` forbids `list` completely (`allow list: if false;`) and allows single-doc `get` only on `overview`.
