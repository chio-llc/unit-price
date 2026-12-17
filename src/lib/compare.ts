export const UNITS = [
  { id: "oz", label: "oz", dimension: "mass", toBase: 28.349523125 },
  { id: "lb", label: "lb", dimension: "mass", toBase: 453.59237 },
  { id: "g", label: "g", dimension: "mass", toBase: 1 },
  { id: "kg", label: "kg", dimension: "mass", toBase: 1000 },
  { id: "floz", label: "fl oz", dimension: "volume", toBase: 29.5735295625 },
  { id: "ml", label: "ml", dimension: "volume", toBase: 1 },
  { id: "l", label: "L", dimension: "volume", toBase: 1000 },
  { id: "gal", label: "gal", dimension: "volume", toBase: 3785.411784 },
  { id: "ct", label: "ct", dimension: "count", toBase: 1 },
  { id: "each", label: "each", dimension: "count", toBase: 1 },
] as const

export type UnitId = (typeof UNITS)[number]["id"]
export type Dimension = (typeof UNITS)[number]["dimension"]

export type DraftRow = {
  id: string
  name: string
  price: string
  amount: string
  unit: UnitId
}

export type ComparedRow = {
  id: string
  name: string
  unitPrice: number
  displayUnit: string
  dimension: Dimension
  valid: boolean
}

const DISPLAY: Record<Dimension, { unit: UnitId; label: string }> = {
  mass: { unit: "oz", label: "oz" },
  volume: { unit: "floz", label: "fl oz" },
  count: { unit: "each", label: "each" },
}

export const GROUP_LABEL: Record<Dimension, string> = {
  mass: "By weight",
  volume: "By volume",
  count: "By count",
}

export function unitById(id: UnitId) {
  const unit = UNITS.find((entry) => entry.id === id)
  if (!unit) throw new Error(`Unknown unit ${id}`)
  return unit
}

function parsePositive(value: string): number | null {
  const amount = Number(value.replace(/[$,\s]/g, ""))
  if (!Number.isFinite(amount) || amount <= 0) return null
  return amount
}

export function formatUnitPrice(dollars: number): string {
  if (!Number.isFinite(dollars)) return "—"
  if (dollars >= 1) return `$${dollars.toFixed(2)}`
  if (dollars >= 0.1) return `$${dollars.toFixed(3)}`
  return `$${dollars.toFixed(4)}`
}

export function compareRow(row: DraftRow): ComparedRow {
  const unit = unitById(row.unit)
  const display = DISPLAY[unit.dimension]
  const displayUnit = unitById(display.unit)
  const price = parsePositive(row.price)
  const amount = parsePositive(row.amount)
  if (price == null || amount == null) {
    return {
      id: row.id,
      name: row.name,
      unitPrice: Number.POSITIVE_INFINITY,
      displayUnit: display.label,
      dimension: unit.dimension,
      valid: false,
    }
  }
  const amountInDisplay = (amount * unit.toBase) / displayUnit.toBase
  return {
    id: row.id,
    name: row.name,
    unitPrice: price / amountInDisplay,
    displayUnit: display.label,
    dimension: unit.dimension,
    valid: true,
  }
}

export function groupComparisons(rows: DraftRow[]) {
  const compared = rows.map(compareRow)
  const order: Dimension[] = ["volume", "mass", "count"]
  return order
    .map((dimension) => ({
      dimension,
      label: GROUP_LABEL[dimension],
      rows: compared
        .filter((row) => row.dimension === dimension)
        .sort((a, b) => {
          if (a.valid !== b.valid) return a.valid ? -1 : 1
          return a.unitPrice - b.unitPrice
        }),
    }))
    .filter((group) => group.rows.length > 0)
}

export function winnerIds(rows: ComparedRow[]): string[] {
  const valid = rows.filter((row) => row.valid)
  if (valid.length < 2) return []
  const best = Math.min(...valid.map((row) => row.unitPrice))
  return valid.filter((row) => Math.abs(row.unitPrice - best) < 1e-9).map((row) => row.id)
}
