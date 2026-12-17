import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { compareRow, groupComparisons, winnerIds, type DraftRow } from "../src/lib/compare.ts"

function row(partial: Omit<DraftRow, "id"> & { id?: string }): DraftRow {
  return { id: partial.id ?? partial.name, ...partial }
}

describe("unit price", () => {
  it("picks the gallon over smaller oat-milk cartons", () => {
    const rows = [
      row({ name: "64 oz", price: "3.99", amount: "64", unit: "floz" }),
      row({ name: "32 oz", price: "2.49", amount: "32", unit: "floz" }),
      row({ name: "gallon", price: "6.49", amount: "1", unit: "gal" }),
    ]
    const [group] = groupComparisons(rows)
    assert.equal(group.rows[0].name, "gallon")
    assert.deepEqual(winnerIds(group.rows), ["gallon"])
    const gallon = compareRow(rows[2])
    const small = compareRow(rows[1])
    assert.ok(gallon.unitPrice < small.unitPrice)
  })

  it("compares pounds with ounces and keeps milk in another group", () => {
    const groups = groupComparisons([
      row({ name: "bag", price: "4.99", amount: "3", unit: "lb" }),
      row({ name: "tub", price: "5.49", amount: "48", unit: "oz" }),
      row({ name: "milk", price: "3.99", amount: "64", unit: "floz" }),
    ])
    assert.deepEqual(
      groups.map((group) => group.dimension),
      ["volume", "mass"],
    )
    const apples = groups[1]
    assert.equal(apples.rows[0].name, "bag")
    assert.ok(Math.abs(apples.rows[0].unitPrice - apples.rows[1].unitPrice) > 0)
    assert.equal(apples.rows[0].displayUnit, "oz")
  })

  it("does not name a winner until two prices are valid", () => {
    const [group] = groupComparisons([row({ name: "solo", price: "1.00", amount: "1", unit: "each" })])
    assert.deepEqual(winnerIds(group.rows), [])
  })
})
