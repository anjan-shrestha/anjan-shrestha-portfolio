import { describe, expect, it } from 'vitest'
import { BASE_WIDTH, FALL_TIME, createGame, reach, score, step, worldSize } from './pagoda'

const fresh = () => createGame(500, 640)

describe('pagoda', () => {
  it('starts the first floor at one side, 210 wide', () => {
    const g = fresh()
    expect(g.next).toEqual({ x: -reach(500), width: BASE_WIDTH, direction: 1 })
  })

  it('counts a drop in the middle as perfect, with nothing cut off', () => {
    const g = fresh()
    g.next.x = 1
    expect(step(g, 0.016, true)).toEqual(['perfect'])
    expect(g.floors).toEqual([{ x: 0, width: BASE_WIDTH }])
    expect(g.pieces).toHaveLength(0)
  })

  it('cuts off what hangs over and sends the next floor from the other side', () => {
    const g = fresh()
    g.next.x = 40
    expect(step(g, 0.016, true)).toEqual(['floor'])
    expect(g.floors[0].width).toBe(BASE_WIDTH - 40)
    expect(g.pieces[0].width).toBe(40)
    expect(g.next.width).toBe(BASE_WIDTH - 40)
    expect(Math.sign(g.next.x)).toBe(1)
    expect(score(g)).toBe(1)
  })

  it('grows floors back after three perfect drops in a row', () => {
    const g = fresh()
    g.next.x = 40; step(g, 0.016, true)
    const narrow = g.floors[0]
    for (let i = 0; i < 3; i++) { g.next.x = narrow.x; step(g, 0.016, true) }
    expect(g.floors[3].width).toBe(BASE_WIDTH - 40 + 14)
    expect(g.message?.text).toBe('3 in a row, wider floor')
  })

  it('ends the game a moment after a floor misses the tower', () => {
    const g = fresh()
    g.next.x = 240
    expect(step(g, 0.016, true)).toEqual(['miss'])
    let events: string[] = []
    for (let t = 0; t <= FALL_TIME + 0.1 && !g.over; t += 0.05) events = step(g, 0.05, false)
    expect(events).toEqual(['over'])
    expect(g.over).toBe(true)
    expect(score(g)).toBe(0)
  })

  it('makes the world taller on narrow canvases so it is at least 380 wide', () => {
    expect(worldSize(1000, 500)).toEqual({ width: 1280, height: 640 })
    const phone = worldSize(343, 800)
    expect(phone.width).toBeCloseTo(380)
    expect(phone.height).toBeGreaterThan(640)
  })
})
