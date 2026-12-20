import { expect, test } from "bun:test"
import { getOffsetPolygonPoints } from "../lib/getOffsetPolygonPoints"
import { mapLayerNameToZ } from "../lib/layer-utils"
import { resolveConstraintCrossings } from "../lib/resolveConstraintCrossings"
import { stitchRings } from "../lib/stitchRings"

test("stitchRings does not collide edge keys when vertex indices exceed 100000", () => {
  // edgeKey(0, 100002) and edgeKey(1, 2) both previously hashed to 100002,
  // causing the non-shared edge (1, 2) to be dropped as shared.
  const ringA = [0, 100002, 3]
  const ringB = [100002, 0, 1, 2]

  const merged = stitchRings(ringA, ringB)
  expect(merged).not.toBeNull()
  expect(merged).toHaveLength(5)
  expect(new Set(merged)).toEqual(new Set([0, 1, 2, 3, 100002]))
})

test("mapLayerNameToZ rejects out-of-range inner layers and non-positive layer counts", () => {
  expect(mapLayerNameToZ("top", 0)).toBeUndefined()
  expect(mapLayerNameToZ("bottom", 0)).toBeUndefined()
  expect(mapLayerNameToZ("top", -2)).toBeUndefined()
  expect(mapLayerNameToZ("inner0", 4)).toBeUndefined()
  expect(mapLayerNameToZ("inner3", 4)).toBeUndefined()
  expect(mapLayerNameToZ("inner1", 2)).toBeUndefined()

  expect(mapLayerNameToZ("top", 4)).toBe(0)
  expect(mapLayerNameToZ("inner1", 4)).toBe(1)
  expect(mapLayerNameToZ("inner2", 4)).toBe(2)
  expect(mapLayerNameToZ("bottom", 4)).toBe(3)
})

test("resolveConstraintCrossings deduplicates coincident triple intersections without zero-length edges", () => {
  const pts = [
    { x: 0, y: 5 },
    { x: 10, y: 5 },
    { x: 5, y: 0 },
    { x: 5, y: 10 },
    { x: 0, y: 0 },
    { x: 10, y: 10 },
  ]
  const constraintEdges: [number, number][] = [
    [0, 1],
    [2, 3],
    [4, 5],
  ]
  const ringBoundaries = [0, 1, 2]

  const resolved = resolveConstraintCrossings(
    pts,
    constraintEdges,
    ringBoundaries,
  )

  expect(resolved.hadCrossings).toBe(true)
  // Only one new intersection vertex at (5, 5) should be added
  expect(resolved.pts).toHaveLength(7)
  // Each of the 3 edges splits into 2 non-degenerate halves = 6 edges total
  expect(resolved.constraintEdges).toHaveLength(6)
  for (const [a, b] of resolved.constraintEdges) {
    expect(a).not.toBe(b)
    const pa = resolved.pts[a]!
    const pb = resolved.pts[b]!
    expect(Math.hypot(pb.x - pa.x, pb.y - pa.y)).toBeGreaterThan(1e-6)
  }
})

test("getOffsetPolygonPoints ignores closing and consecutive duplicate vertices", () => {
  const openSquare = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  const closedWithDupSquare = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
    { x: 0, y: 0 },
  ]

  const expected = getOffsetPolygonPoints({
    polygon: { points: openSquare },
    clearance: 1,
    verticesOnly: true,
  })
  const actual = getOffsetPolygonPoints({
    polygon: { points: closedWithDupSquare },
    clearance: 1,
    verticesOnly: true,
  })

  expect(actual).toHaveLength(4)
  for (let i = 0; i < 4; i++) {
    expect(actual[i]!.x).toBeCloseTo(expected[i]!.x, 6)
    expect(actual[i]!.y).toBeCloseTo(expected[i]!.y, 6)
  }
})
