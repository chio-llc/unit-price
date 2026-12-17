import { Plus, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"

import { DonateButton } from "@/components/DonateButton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { site } from "@/config"
import {
  formatUnitPrice,
  groupComparisons,
  UNITS,
  winnerIds,
  type DraftRow,
  type UnitId,
} from "@/lib/compare"

const STORAGE_KEY = "unit-price-rows-v1"

function createId() {
  return crypto.randomUUID()
}

function blankRow(unit: UnitId = "floz"): DraftRow {
  return { id: createId(), name: "", price: "", amount: "", unit }
}

const SAMPLE: Omit<DraftRow, "id">[] = [
  { name: "Oat milk", price: "3.99", amount: "64", unit: "floz" },
  { name: "Oat milk", price: "2.49", amount: "32", unit: "floz" },
  { name: "Oat milk", price: "6.49", amount: "1", unit: "gal" },
  { name: "Apples", price: "4.99", amount: "3", unit: "lb" },
  { name: "Apples", price: "5.49", amount: "48", unit: "oz" },
]

function loadRows(): DraftRow[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as DraftRow[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (row) =>
        row &&
        typeof row.id === "string" &&
        typeof row.name === "string" &&
        typeof row.price === "string" &&
        typeof row.amount === "string" &&
        UNITS.some((unit) => unit.id === row.unit),
    )
  } catch {
    return []
  }
}

export function App() {
  const [rows, setRows] = useState<DraftRow[]>(() => loadRows())
  const [focusId, setFocusId] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
    } catch {
      // Keep the comparison for this visit if storage is blocked.
    }
  }, [rows])

  const groups = groupComparisons(rows)
  const update = (id: string, patch: Partial<DraftRow>) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  return (
    <div className="min-h-svh bg-[radial-gradient(800px_360px_at_0%_-8%,oklch(0.93_0.04_190),transparent_55%),radial-gradient(640px_320px_at_100%_0%,oklch(0.94_0.03_280),transparent_50%),oklch(0.975_0.006_250)] text-foreground">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#14181f]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#b7c4d6] uppercase">Shelf math</p>
            <h1 className="font-heading text-3xl leading-none tracking-tight">Unit Price</h1>
          </div>
          <DonateButton className="bg-white text-[#14181f] hover:bg-white/90" />
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
        <section className="panel p-5">
          <p className="text-sm text-muted-foreground">
            Enter the shelf price and the package size. Weight, volume, and count are compared in their own groups, so ounces are not matched against fluid ounces.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const row = blankRow()
                setRows((current) => [...current, row])
                setFocusId(row.id)
              }}
            >
              <Plus />
              Add a package
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setFocusId(null)
                setRows(SAMPLE.map((row) => ({ ...row, id: createId() })))
              }}
            >
              Load a grocery example
            </Button>
            {rows.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFocusId(null)
                  setRows([])
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </section>

        {rows.length === 0 && (
          <section className="panel border-dashed px-4 py-12 text-center">
            <p className="font-heading text-xl">No packages yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Add two sizes of the same thing, like a 32 fl oz carton and a gallon, and the lower unit price is marked.
            </p>
          </section>
        )}

        {groups.length > 1 && (
          <p className="text-xs text-muted-foreground">
            These are separate comparisons. A pound of apples is not the same kind of size as a fluid ounce of milk.
          </p>
        )}

        {groups.map((group) => {
          const winners = winnerIds(group.rows)
          const validPrices = group.rows.filter((row) => row.valid).map((row) => row.unitPrice)
          const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : 0
          return (
            <section key={group.dimension} className="flex flex-col gap-2">
              <h2 className="font-heading text-lg tracking-tight">{group.label}</h2>
              {group.rows.filter((row) => row.valid).length < 2 && (
                <p className="text-xs text-muted-foreground">Add another package in this group to see a better buy.</p>
              )}
              <ul className="flex flex-col gap-2">
                {group.rows.map((compared) => {
                  const row = rows.find((candidate) => candidate.id === compared.id)
                  if (!row) return null
                  const isWinner = winners.includes(row.id)
                  const tied = isWinner && winners.length > 1
                  const width = compared.valid && maxPrice > 0 ? Math.max(8, (compared.unitPrice / maxPrice) * 100) : 0
                  return (
                    <li
                      key={row.id}
                      className={
                        isWinner
                          ? "panel relative overflow-hidden p-4 ring-1 ring-emerald-600/25 before:absolute before:inset-y-4 before:left-0 before:w-1 before:rounded-full before:bg-emerald-600"
                          : "panel p-4"
                      }
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          aria-label="Package name"
                          placeholder="Name"
                          value={row.name}
                          autoFocus={row.id === focusId}
                          className="min-w-32 flex-1"
                          onChange={(event) => update(row.id, { name: event.target.value })}
                        />
                        <Input
                          aria-label={`Price for ${row.name || "package"}`}
                          inputMode="decimal"
                          placeholder="Price"
                          value={row.price}
                          className="w-24 tabular-nums"
                          onChange={(event) => update(row.id, { price: event.target.value })}
                        />
                        <Input
                          aria-label={`Size for ${row.name || "package"}`}
                          inputMode="decimal"
                          placeholder="Size"
                          value={row.amount}
                          className="w-24 tabular-nums"
                          onChange={(event) => update(row.id, { amount: event.target.value })}
                        />
                        <select
                          aria-label={`Unit for ${row.name || "package"}`}
                          value={row.unit}
                          className="h-10 rounded-xl border border-input bg-white px-2.5 text-sm"
                          onChange={(event) => update(row.id, { unit: event.target.value as UnitId })}
                        >
                          {UNITS.map((unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.label}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove ${row.name || "package"}`}
                          onClick={() => setRows((current) => current.filter((candidate) => candidate.id !== row.id))}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-3">
                        <p className="font-heading text-2xl tracking-tight tabular-nums">
                          {compared.valid ? (
                            <>
                              {formatUnitPrice(compared.unitPrice)}
                              <span className="ml-1 text-sm font-normal text-muted-foreground">/ {compared.displayUnit}</span>
                            </>
                          ) : (
                            <span className="text-sm font-normal text-muted-foreground">Enter a price and a size greater than zero.</span>
                          )}
                        </p>
                        {isWinner && (
                          <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-medium tracking-wide text-white uppercase">
                            {tied ? "Tied" : "Better buy"}
                          </span>
                        )}
                      </div>
                      {compared.valid && validPrices.length > 1 && (
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                          <div className="h-full rounded-full bg-foreground/70" style={{ width: `${width}%` }} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}

        <footer className="pt-2 text-xs text-muted-foreground">
          <p>The shorter bar is the lower unit price. Prices stay in this browser.</p>
          <p className="mt-2">
            Share this tool:{" "}
            <a className="underline underline-offset-2" href={site.shareUrl}>
              {site.shareUrl}
            </a>
          </p>
        </footer>
      </main>
    </div>
  )
}

export default App
