export const MOODS = [
  'happy',
  'sad',
  'angry',
  'surprised',
  'fear',
  'disgust',
  'neutral',
] as const

export type Mood = (typeof MOODS)[number]
export type Scores = Record<Mood, number>

export type Reading = {
  /** Normalised scores. They add up to 1. */
  scores: Scores
  mood: Mood
  /**
   * Share of the top mood in the read, between 0 and 1.
   * This is not a probability. The UI calls it a share.
   */
  confidence: number
  /** How much the face moves away from neutral, between 0 and 1. */
  intensity: number
}

export type Point = { x: number; y: number }

const clamp01 = (value: number) =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

export function emptyScores(): Scores {
  return {
    happy: 0,
    sad: 0,
    angry: 0,
    surprised: 0,
    fear: 0,
    disgust: 0,
    neutral: 0,
  }
}

/**
 * Turn MediaPipe's 52 blendshape scores into 7 emotion scores.
 *
 * These are readable rules, not a trained classifier. They work well on
 * clear expressions and stay quiet on subtle ones. The neutral prior keeps
 * a resting face at neutral instead of guessing.
 */
export function blendToScores(
  blends: Record<string, number>,
  faceSize = 0.3,
): Scores {
  const v = (name: string) => clamp01(blends[name] ?? 0)
  const avg = (...names: string[]) =>
    names.reduce((sum, name) => sum + v(name), 0) / names.length

  const smile = avg('mouthSmileLeft', 'mouthSmileRight')
  const dimple = avg('mouthDimpleLeft', 'mouthDimpleRight')
  const frown = avg('mouthFrownLeft', 'mouthFrownRight')
  const press = avg('mouthPressLeft', 'mouthPressRight')
  const pucker = v('mouthPucker')
  const innerBrow = v('browInnerUp')
  const outerBrow = avg('browOuterUpLeft', 'browOuterUpRight')
  const browDown = avg('browDownLeft', 'browDownRight')
  const squint = avg('cheekSquintLeft', 'cheekSquintRight')
  const eyeSquint = avg('eyeSquintLeft', 'eyeSquintRight')
  const eyeWide = avg('eyeWideLeft', 'eyeWideRight')
  const jaw = v('jawOpen')
  const sneer = avg('noseSneerLeft', 'noseSneerRight')
  const upperLip = avg('mouthUpperUpLeft', 'mouthUpperUpRight')
  const stretch = avg('mouthStretchLeft', 'mouthStretchRight')

  // A small face carries less signal. Damp the expressions, keep neutral.
  const quality = clamp01((faceSize - 0.06) / 0.14)
  const damp = 0.4 + 0.6 * quality

  const raw: Scores = {
    happy:
      damp *
      Math.max(
        0,
        1.15 * smile +
          0.3 * squint +
          0.2 * eyeSquint +
          0.25 * dimple -
          0.55 * frown -
          0.25 * browDown,
      ),
    sad:
      damp *
      Math.max(
        0,
        0.95 * innerBrow +
          0.8 * frown +
          0.25 * press +
          0.15 * pucker -
          0.5 * smile -
          0.2 * jaw,
      ),
    angry:
      damp *
      Math.max(
        0,
        0.95 * browDown +
          0.7 * sneer +
          0.35 * press +
          0.15 * jaw -
          0.55 * smile -
          0.2 * innerBrow,
      ),
    surprised:
      damp *
      Math.max(
        0,
        0.95 * jaw +
          0.75 * eyeWide +
          0.35 * innerBrow +
          0.2 * outerBrow -
          0.45 * smile,
      ),
    fear:
      damp *
      Math.max(
        0,
        0.85 * eyeWide +
          0.7 * innerBrow +
          0.5 * stretch +
          0.2 * jaw +
          0.15 * sneer -
          0.4 * smile,
      ),
    disgust:
      damp *
      Math.max(
        0,
        0.95 * sneer + 0.55 * upperLip + 0.25 * browDown + 0.15 * press - 0.4 * smile,
      ),
    neutral: 0.55,
  }

  const total = MOODS.reduce((sum, mood) => sum + raw[mood], 0) || 1
  const scores = emptyScores()
  for (const mood of MOODS) scores[mood] = raw[mood] / total
  return scores
}

export function topMood(scores: Scores): { mood: Mood; confidence: number } {
  // Neutral wins ties. A face with no signal must not become "happy" just
  // because happy is first in the list.
  let mood: Mood = 'neutral'
  let confidence = Math.max(0, Math.min(1, scores.neutral ?? 0))
  for (const candidate of MOODS) {
    if (candidate === 'neutral') continue
    const value = scores[candidate] ?? 0
    if (value > confidence) {
      confidence = value
      mood = candidate
    }
  }
  return { mood, confidence }
}

function normalise(scores: Scores): Scores {
  const total = MOODS.reduce((sum, mood) => sum + (scores[mood] ?? 0), 0)
  if (total <= 0) {
    const blank = emptyScores()
    blank.neutral = 1
    return blank
  }
  const out = emptyScores()
  for (const mood of MOODS) out[mood] = (scores[mood] ?? 0) / total
  return out
}

/** Time-aware exponential smoothing, so the label does not flicker. */
export class MoodSmoother {
  private scores: Scores | null = null
  private lastAt = 0

  push(next: Scores, at = Date.now()): Reading {
    if (!this.scores) {
      this.scores = normalise(next)
      this.lastAt = at
    } else {
      const dt = Math.max(1, Math.min(1000, at - this.lastAt))
      const alpha = 1 - Math.exp(-dt / 420)
      const merged = emptyScores()
      for (const mood of MOODS)
        merged[mood] = this.scores[mood] + (next[mood] - this.scores[mood]) * alpha
      this.scores = normalise(merged)
      this.lastAt = at
    }
    const { mood, confidence } = topMood(this.scores)
    return {
      scores: this.scores,
      mood,
      confidence,
      intensity: clamp01(1 - this.scores.neutral),
    }
  }

  reset() {
    this.scores = null
    this.lastAt = 0
  }
}

/**
 * Where a video sits inside a frame when it uses object-fit: cover.
 * Use it to put an overlay on the same pixels as the face.
 */
export function coverRect(
  videoWidth: number,
  videoHeight: number,
  viewWidth: number,
  viewHeight: number,
) {
  if (videoWidth <= 0 || videoHeight <= 0) {
    return { x: 0, y: 0, width: viewWidth, height: viewHeight }
  }
  const scale = Math.max(viewWidth / videoWidth, viewHeight / videoHeight)
  const width = videoWidth * scale
  const height = videoHeight * scale
  return {
    x: (viewWidth - width) / 2,
    y: (viewHeight - height) / 2,
    width,
    height,
  }
}

export function faceBox(points: Point[]) {
  if (!points.length) return null
  let minX = 1
  let minY = 1
  let maxX = 0
  let maxY = 0
  for (const point of points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }
  const round = (value: number) => Math.round(value * 1e5) / 1e5
  return {
    x: round(minX),
    y: round(minY),
    width: round(Math.max(0, maxX - minX)),
    height: round(Math.max(0, maxY - minY)),
  }
}

export const MOOD_LABEL: Record<Mood, string> = {
  happy: 'Happy',
  sad: 'Sad',
  angry: 'Angry',
  surprised: 'Surprised',
  fear: 'Scared',
  disgust: 'Disgusted',
  neutral: 'Neutral',
}
