import { Plus, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { DonateButton } from "@/components/DonateButton"
import { ShareButton } from "@/components/ShareButton"
import { StepList, type GuideStep } from "@/components/StepList"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { site } from "@/config"
import {
  compareRow,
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

function openingStep(initial: DraftRow[]) {
  if (initial.length === 0) return 1
  const comparable = groupComparisons(initial).some((group) => winnerIds(group.rows).length > 0)
  return comparable ? 3 : 2
}

export function App() {
  const [rows, setRows] = useState<DraftRow[]>(() => loadRows())
  const [focusId, setFocusId] = useState<string | null>(null)
  const [reached, setReached] = useState(() => openingStep(loadRows()))
  const [active, setActive] = useState(() => openingStep(loadRows()))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
    } catch {
      // Keep the comparison for this visit if storage is blocked.
    }
  }, [rows])

  const groups = groupComparisons(rows)
  const hasComparison = groups.some((group) => winnerIds(group.rows).length > 0)
  const validCount = rows.filter((row) => compareRow(row).valid).length
  const previousCount = useRef(rows.length)
  const previousComparison = useRef(hasComparison)

  useEffect(() => {
    if (rows.length === 0) {
      setReached(1)
      setActive(1)
    } else if (previousCount.current === 0) {
      const next = hasComparison ? 3 : 2
      setReached(next)
      setActive(next)
    } else if (hasComparison && !previousComparison.current) {
      setReached(3)
      setActive(3)
    } else if (!hasComparison) {
      setReached(2)
      setActive((current) => Math.min(current, 2))
    }
    previousCount.current = rows.length
    previousComparison.current = hasComparison
  }, [rows.length, hasComparison])

  const update = (id: string, patch: Partial<DraftRow>) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const addPackage = () => {
    const row = blankRow()
    setRows((current) => [...current, row])
    setFocusId(row.id)
  }

  const verdicts = groups.flatMap((group) => {
    const winners = winnerIds(group.rows)
    if (winners.length === 0) return []
    const described = winners.map((id) => {
      const row = rows.find((candidate) => candidate.id === id)
      const compared = group.rows.find((candidate) => candidate.id === id)
      const name = row?.name.trim() || "This package"
      const unit = UNITS.find((entry) => entry.id === row?.unit)?.label
      const size = row && unit ? `${row.amount} ${unit}` : ""
      return `${name}${size ? ` (${size})` : ""} at ${formatUnitPrice(compared?.unitPrice ?? 0)} / ${compared?.displayUnit ?? ""}`
    })
    if (winners.length > 1) return [`Tie, ${group.label.toLowerCase()}: ${described.join(" and ")}.`]
    return [`Better buy, ${group.label.toLowerCase()}: ${described[0]}.`]
  })

  const packageList = (showResults: boolean) => (
    <div className="flex flex-col gap-4">
      {showResults &&
        verdicts.map((line) => (
          <p key={line} className="text-sm font-medium">
            {line}
          </p>
        ))}
      {groups.length > 1 && (
        <p className="text-xs text-muted-foreground">
          Weight, volume, and count stay in separate groups. Ounces are not compared with fluid ounces.
        </p>
      )}
      {groups.map((group) => {
        const winners = winnerIds(group.rows)
        const validPrices = group.rows.filter((row) => row.valid).map((row) => row.unitPrice)
        const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : 0
        return (
          <section key={group.dimension} className="flex flex-col gap-2">
            <h3 className="font-heading text-lg tracking-tight">{group.label}</h3>
            {showResults && group.rows.filter((row) => row.valid).length < 2 && (
              <p className="text-xs text-muted-foreground">Add another package in this group to see a better buy.</p>
            )}
            <ul className="flex flex-col gap-2">
              {group.rows.map((compared) => {
                const row = rows.find((candidate) => candidate.id === compared.id)
                if (!row) return null
                const isWinner = showResults && winners.includes(row.id)
                const tied = isWinner && winners.length > 1
                const width = compared.valid && maxPrice > 0 ? Math.max(8, (compared.unitPrice / maxPrice) * 100) : 0
                return (
                  <li
                    key={row.id}
                    className={
                      isWinner
                        ? "relative overflow-hidden rounded-2xl border border-emerald-700/20 bg-white p-3 ring-1 ring-emerald-600/20 before:absolute before:inset-y-4 before:left-0 before:w-1 before:rounded-full before:bg-emerald-600"
                        : "rounded-2xl border bg-white p-3"
                    }
                  >
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
                      <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs text-muted-foreground sm:min-w-32 sm:flex-1">
                        Name
                        <Input
                          aria-label="Package name"
                          placeholder="Oat milk"
                          value={row.name}
                          autoFocus={row.id === focusId}
                          onChange={(event) => update(row.id, { name: event.target.value })}
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground sm:w-28">
                        Price
                        <Input
                          aria-label={`Price for ${row.name || "package"}`}
                          inputMode="decimal"
                          placeholder="3.99"
                          value={row.price}
                          className="tabular-nums"
                          onChange={(event) => update(row.id, { price: event.target.value })}
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground sm:w-28">
                        Size
                        <Input
                          aria-label={`Size for ${row.name || "package"}`}
                          inputMode="decimal"
                          placeholder="64"
                          value={row.amount}
                          className="tabular-nums"
                          onChange={(event) => update(row.id, { amount: event.target.value })}
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
                        Unit
                        <select
                          aria-label={`Unit for ${row.name || "package"}`}
                          value={row.unit}
                          className="h-10 rounded-xl border border-input bg-white px-2.5 text-sm text-foreground"
                          onChange={(event) => update(row.id, { unit: event.target.value as UnitId })}
                        >
                          {UNITS.map((unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.label}
                            </option>
                          ))}
                        </select>
                      </label>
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
                    {showResults && (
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
                    )}
                    {showResults && compared.valid && validPrices.length > 1 && (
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
      <Button type="button" size="sm" variant="outline" className="self-start" onClick={addPackage}>
        <Plus />
        Add another package
      </Button>
    </div>
  )

  const steps: GuideStep[] = [
    {
      title: "Add what you're comparing",
      detail: "Add two packages of the same kind, or open the grocery example. The price form stays hidden until there's something to fill in.",
      summary: `${rows.length} ${rows.length === 1 ? "package" : "packages"}.`,
      body: (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={addPackage}>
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
            Try the grocery example
          </Button>
        </div>
      ),
    },
    {
      title: "Enter price and size",
      detail: "Shelf price, then how much is in the package. A 32 fl oz carton and a gallon can sit side by side.",
      summary: `${validCount} of ${rows.length} ${rows.length === 1 ? "package has" : "packages have"} a price and a size.`,
      body: packageList(false),
      action: {
        label: "Show the better buy",
        disabled: !hasComparison,
        onClick: () => {
          setReached(3)
          setActive(3)
        },
      },
    },
    {
      title: "See the better buy",
      detail: "The lower unit price is marked. The shorter bar is the cheaper package. Change a number and the result updates.",
      summary: verdicts[0] ?? "Add two complete packages in the same group.",
      body: packageList(true),
    },
  ]

  return (
    <div className="min-h-svh bg-[radial-gradient(800px_360px_at_0%_-8%,oklch(0.93_0.04_190),transparent_55%),radial-gradient(640px_320px_at_100%_0%,oklch(0.94_0.03_280),transparent_50%),oklch(0.975_0.006_250)] text-foreground">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#14181f]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#b7c4d6] uppercase">Shelf math</p>
            <h1 className="font-heading text-2xl leading-none tracking-tight sm:text-3xl">Unit Price</h1>
          </div>
          <ShareButton className="bg-white text-[#14181f] hover:bg-white/90" />
          <DonateButton className="bg-white text-[#14181f] hover:bg-white/90" />
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-sm text-muted-foreground">
            Three steps. The next one opens when this one has something to work with.
          </p>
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
              Start over
            </Button>
          )}
        </div>
        <StepList steps={steps} active={active} reached={reached} onEdit={setActive} />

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
