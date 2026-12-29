import assert from "node:assert/strict"
import { test } from "node:test"
import { finishColor, isFinishOption } from "./finish.ts"

test("banho é reconhecido com ou sem acento", () => {
  assert.equal(finishColor("Ouro rosé"), finishColor("ouro rose"))
  assert.ok(finishColor("Ródio"))
})

test("banho desconhecido fica só em texto", () => assert.equal(finishColor("Cobre"), null))

test("só banho, metal e acabamento viram bolinha", () => {
  assert.ok(isFinishOption("Banho"))
  assert.equal(isFinishOption("Aro"), false)
})
