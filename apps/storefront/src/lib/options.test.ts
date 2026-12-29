import assert from "node:assert/strict"
import { test } from "node:test"
import { sortOptionValues } from "./options.ts"

test("tamanhos na ordem de vestir", () => {
  assert.deepEqual(sortOptionValues(["G", "M", "P", "GG"]), ["P", "M", "G", "GG"])
})
test("numeração em ordem crescente", () => {
  assert.deepEqual(sortOptionValues(["42", "38", "40", "44"]), ["38", "40", "42", "44"])
})
test("cores ficam como vieram", () => {
  assert.deepEqual(sortOptionValues(["Marinho", "Areia"]), ["Marinho", "Areia"])
})
