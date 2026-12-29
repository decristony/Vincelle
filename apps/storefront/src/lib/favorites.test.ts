import assert from "node:assert/strict"
import { test } from "node:test"
import { parseFavorites, serializeFavorites, toggleFavorite } from "./favorites.ts"

test("favoritar e desfavoritar", () => {
  const a = toggleFavorite([], "gorro-brasa")
  assert.deepEqual(toggleFavorite(a, "luvas-trama"), ["luvas-trama", "gorro-brasa"])
  assert.deepEqual(toggleFavorite(a, "gorro-brasa"), [])
})
test("ida e volta pelo cookie, sem repetidos nem valores estranhos", () => {
  assert.deepEqual(parseFavorites(serializeFavorites(["a-1", "b_2"])), ["a-1", "b_2"])
  assert.deepEqual(parseFavorites("a.a.<script>.b;c"), ["a"])
  assert.deepEqual(parseFavorites(undefined), [])
})
