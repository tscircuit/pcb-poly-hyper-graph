import { expect, test } from "bun:test"
import { concavityDepth } from "../lib/concavityDepth"
import { mergeCells } from "../lib/mergeCells"
import type { Point, Triangle } from "../lib/types"

test("measures pocket depth against its bridging hull lid and prevents concave merges at zero tolerance", () => {
  const chevronPts: Point[] = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 1e-7, y: 5 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  expect(concavityDepth([0, 1, 2, 3, 4], chevronPts)).toBeCloseTo(10 - 1e-7, 6)

  const triangles: Triangle[] = [
    [0, 1, 2],
    [0, 2, 4],
    [2, 3, 4],
  ]
  const merged = mergeCells({
    triangles,
    pts: chevronPts,
    concavityTolerance: 0,
  })
  expect(merged.cells).toHaveLength(3)

  const cShapePts: Point[] = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 2 },
    { x: 2, y: 2 },
    { x: 2, y: 8 },
    { x: 10, y: 8 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  expect(concavityDepth([0, 1, 2, 3, 4, 5, 6, 7], cShapePts)).toBeCloseTo(8, 6)
  expect(concavityDepth([7, 6, 5, 4, 3, 2, 1, 0], cShapePts)).toBeCloseTo(8, 6)
  expect(concavityDepth([0, 2, 1, 3], chevronPts)).toBe(
    Number.POSITIVE_INFINITY,
  )
})
