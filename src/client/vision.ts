import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import {
  blendToScores,
  coverRect,
  faceBox,
  type Point,
  type Scores,
} from '../shared/emotion'

export type Detection = {
  scores: Scores
  box: { x: number; y: number; width: number; height: number } | null
  faceCount: number
}

export type Vision = {
  detect(video: HTMLVideoElement, at: number): Detection | null
  close(): void
}

const options = {
  runningMode: 'VIDEO' as const,
  numFaces: 3,
  outputFaceBlendshapes: true,
  outputFacialTransformationMatrixes: false,
}

export async function createVision(): Promise<Vision> {
  const fileset = await FilesetResolver.forVisionTasks('/wasm')
  const model = '/models/face_landmarker.task'
  let landmarker: FaceLandmarker
  try {
    landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: model, delegate: 'GPU' },
      ...options,
    })
  } catch {
    landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: model, delegate: 'CPU' },
      ...options,
    })
  }

  return {
    detect(video, at) {
      if (video.videoWidth === 0 || video.videoHeight === 0) return null
      const result = landmarker.detectForVideo(video, at)
      const faces = result.faceLandmarks ?? []
      const blends = result.faceBlendshapes ?? []
      if (!faces.length) return null

      // Read the largest face. It is usually the person in front of the camera.
      let best = 0
      let bestArea = 0
      faces.forEach((points, index) => {
        const box = faceBox(points as Point[])
        const area = box ? box.width * box.height : 0
        if (area > bestArea) {
          bestArea = area
          best = index
        }
      })

      const points = faces[best] as Point[]
      const box = faceBox(points)
      const categories = blends[best]?.categories ?? []
      const blendsMap: Record<string, number> = {}
      for (const category of categories)
        blendsMap[category.categoryName] = category.score

      return {
        scores: blendToScores(blendsMap, box?.height ?? 0.2),
        box,
        faceCount: faces.length,
      }
    },
    close() {
      landmarker.close()
    },
  }
}

export function drawFaceBox(
  canvas: HTMLCanvasElement | null,
  box: Detection['box'],
  video: HTMLVideoElement | null,
) {
  if (!canvas || !video) return
  const width = Math.round(canvas.clientWidth)
  const height = Math.round(canvas.clientHeight)
  if (width === 0 || height === 0) return
  // Keep the drawing buffer equal to the displayed size. CSS scales the
  // canvas, so a fixed buffer would stretch the box.
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const context = canvas.getContext('2d')
  if (!context) return
  context.clearRect(0, 0, width, height)
  if (!box) return

  // The video is cropped by object-fit: cover. Map the face through the same
  // crop, or the box sits off the face on wide cameras.
  const view = coverRect(
    video.videoWidth,
    video.videoHeight,
    width,
    height,
  )
  const x = view.x + box.x * view.width
  const y = view.y + box.y * view.height
  const w = box.width * view.width
  const h = box.height * view.height

  const pad = Math.max(6, Math.min(w, h) * 0.06)
  const left = x - pad
  const top = y - pad
  const right = x + w + pad
  const bottom = y + h + pad
  const corner = Math.min(w, h) * 0.18

  context.strokeStyle = '#e4572e'
  context.lineWidth = Math.max(2, width / 320)
  context.lineCap = 'round'
  context.beginPath()
  // top left
  context.moveTo(left, top + corner)
  context.lineTo(left, top)
  context.lineTo(left + corner, top)
  // top right
  context.moveTo(right - corner, top)
  context.lineTo(right, top)
  context.lineTo(right, top + corner)
  // bottom right
  context.moveTo(right, bottom - corner)
  context.lineTo(right, bottom)
  context.lineTo(right - corner, bottom)
  // bottom left
  context.moveTo(left + corner, bottom)
  context.lineTo(left, bottom)
  context.lineTo(left, bottom - corner)
  context.stroke()
}

export function clearCanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) return
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
}
