import { describe, expect, test } from 'bun:test'
import {
  blendToScores,
  coverRect,
  emptyScores,
  faceBox,
  MoodSmoother,
  topMood,
  MOODS,
} from '../src/shared/emotion'

const strongHappy = {
  mouthSmileLeft: 0.95,
  mouthSmileRight: 0.95,
  cheekSquintLeft: 0.5,
  cheekSquintRight: 0.5,
  mouthDimpleLeft: 0.4,
  mouthDimpleRight: 0.4,
}
const strongSad = {
  browInnerUp: 0.9,
  mouthFrownLeft: 0.8,
  mouthFrownRight: 0.8,
  mouthPressLeft: 0.3,
  mouthPressRight: 0.3,
}
const strongAngry = {
  browDownLeft: 0.9,
  browDownRight: 0.9,
  noseSneerLeft: 0.7,
  noseSneerRight: 0.7,
  mouthPressLeft: 0.4,
  mouthPressRight: 0.4,
}
const strongSurprised = {
  jawOpen: 0.95,
  eyeWideLeft: 0.8,
  eyeWideRight: 0.8,
  browInnerUp: 0.6,
}

describe('blendToScores', () => {
  test('a still face stays neutral', () => {
    const scores = blendToScores({}, 0.3)
    expect(scores.neutral).toBe(1)
    expect(topMood(scores).mood).toBe('neutral')
  })

  test('reads a clear smile as happy', () => {
    const reading = topMood(blendToScores(strongHappy, 0.3))
    expect(reading.mood).toBe('happy')
    expect(reading.confidence).toBeGreaterThan(0.6)
  })

  test('reads a sad face', () => {
    expect(topMood(blendToScores(strongSad, 0.3)).mood).toBe('sad')
  })

  test('reads an angry face', () => {
    expect(topMood(blendToScores(strongAngry, 0.3)).mood).toBe('angry')
  })

  test('reads a surprised face', () => {
    expect(topMood(blendToScores(strongSurprised, 0.3)).mood).toBe('surprised')
  })

  test('a far face loses its expression', () => {
    const near = topMood(blendToScores(strongHappy, 0.35))
    const far = topMood(blendToScores(strongHappy, 0.05))
    expect(near.mood).toBe('happy')
    expect(far.confidence).toBeLessThan(near.confidence)
  })

  test('scores are normalised and never negative', () => {
    const scores = blendToScores(strongAngry, 0.3)
    const total = MOODS.reduce((sum, mood) => sum + scores[mood], 0)
    expect(total).toBeCloseTo(1, 5)
    for (const mood of MOODS) expect(scores[mood]).toBeGreaterThanOrEqual(0)
  })
})

describe('smoothing', () => {
  test('takes more than one frame to settle', () => {
    const smoother = new MoodSmoother()
    const start = smoother.push(emptyScores(), 0)
    const one = smoother.push(blendToScores(strongHappy, 0.3), 80)
    expect(start.mood).toBe('neutral')
    expect(one.mood).toBe('neutral')
    let last = one
    for (let t = 160; t < 2000; t += 80)
      last = smoother.push(blendToScores(strongHappy, 0.3), t)
    expect(last.mood).toBe('happy')
    expect(last.confidence).toBeGreaterThan(0.5)
  })

  test('reset clears the history', () => {
    const smoother = new MoodSmoother()
    for (let t = 0; t < 1000; t += 80)
      smoother.push(blendToScores(strongSad, 0.3), t)
    smoother.reset()
    const fresh = smoother.push(emptyScores(), 0)
    expect(fresh.mood).toBe('neutral')
    expect(fresh.confidence).toBe(1)
  })
})

describe('what a reading means', () => {
  test('a blank face has no expression strength', () => {
    const reading = new MoodSmoother().push(emptyScores(), 0)
    expect(reading.mood).toBe('neutral')
    expect(reading.intensity).toBe(0)
  })

  test('a clear smile has strength but is not certain', () => {
    const smoother = new MoodSmoother()
    let last = smoother.push(blendToScores(strongHappy), 0)
    for (let t = 80; t < 3000; t += 80)
      last = smoother.push(blendToScores(strongHappy), t)
    expect(last.mood).toBe('happy')
    expect(last.intensity).toBeGreaterThan(0.5)
    expect(last.confidence).toBeLessThan(0.95)
  })
})

describe('coverRect', () => {
  test('crops a wide video instead of stretching it', () => {
    const rect = coverRect(1920, 1080, 800, 600)
    expect(rect.height).toBeCloseTo(600)
    expect(rect.width).toBeCloseTo(1066.67, 1)
    expect(rect.x).toBeLessThan(0)
    expect(rect.y).toBeCloseTo(0)
  })

  test('handles a missing video size', () => {
    expect(coverRect(0, 0, 800, 600)).toEqual({
      x: 0,
      y: 0,
      width: 800,
      height: 600,
    })
  })
})

describe('faceBox', () => {
  test('computes a box in normalised space', () => {
    const box = faceBox([
      { x: 0.2, y: 0.1 },
      { x: 0.6, y: 0.5 },
      { x: 0.4, y: 0.7 },
    ])
    expect(box).toEqual({ x: 0.2, y: 0.1, width: 0.4, height: 0.6 })
  })

  test('handles no points', () => {
    expect(faceBox([])).toBeNull()
  })
})
