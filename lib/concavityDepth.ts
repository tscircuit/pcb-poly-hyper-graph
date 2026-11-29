import { hullIdx } from "./hullIdx"
import { ptSegDist } from "./ptSegDist"
import type { Point } from "./types"

export const concavityDepth = (ring: number[], pts: Point[]): number => {
  if (ring.length <= 3) return 0

  const hull = hullIdx(ring, pts)
  if (hull.length < 3) return 0

  const hullPosByVertex: Record<number, number> = {}
  for (let i = 0; i < hull.length; i++) {
    const vertexIdx = hull[i]
    if (vertexIdx !== undefined) {
      hullPosByVertex[vertexIdx] = i
    }
  }

  const ringHullEntries: Array<{ ringPos: number; hullPos: number }> = []
  for (let ringPos = 0; ringPos < ring.length; ringPos++) {
    const vertexIdx = ring[ringPos]
    if (vertexIdx === undefined) continue
    const hullPos = hullPosByVertex[vertexIdx]
    if (hullPos !== undefined) {
      ringHullEntries.push({ ringPos, hullPos })
    }
  }

  if (ringHullEntries.length !== hull.length) {
    return Number.POSITIVE_INFINITY
  }

  const hullCount = hull.length
  let matchesCcw = true
  let matchesCw = true
  for (let i = 0; i < ringHullEntries.length; i++) {
    const curr = ringHullEntries[i]
    const next = ringHullEntries[(i + 1) % ringHullEntries.length]
    if (!curr || !next) return Number.POSITIVE_INFINITY
    if ((curr.hullPos + 1) % hullCount !== next.hullPos) {
      matchesCcw = false
    }
    if ((curr.hullPos + hullCount - 1) % hullCount !== next.hullPos) {
      matchesCw = false
    }
  }
  if (!matchesCcw && !matchesCw) {
    return Number.POSITIVE_INFINITY
  }

  let maxDepth = 0
  for (let i = 0; i < ringHullEntries.length; i++) {
    const startEntry = ringHullEntries[i]
    const endEntry = ringHullEntries[(i + 1) % ringHullEntries.length]
    if (!startEntry || !endEntry) continue
    const lidStartIdx = ring[startEntry.ringPos]
    const lidEndIdx = ring[endEntry.ringPos]
    if (lidStartIdx === undefined || lidEndIdx === undefined) continue
    const lidStart = pts[lidStartIdx]
    const lidEnd = pts[lidEndIdx]
    if (!lidStart || !lidEnd) continue

    let cursor = (startEntry.ringPos + 1) % ring.length
    while (cursor !== endEntry.ringPos) {
      const pocketIdx = ring[cursor]
      const pocketPoint = pocketIdx !== undefined ? pts[pocketIdx] : undefined
      if (pocketPoint) {
        maxDepth = Math.max(
          maxDepth,
          ptSegDist({ p: pocketPoint, a: lidStart, b: lidEnd }),
        )
      }
      cursor = (cursor + 1) % ring.length
    }
  }

  return maxDepth
}
