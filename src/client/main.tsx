import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  MOODS,
  MoodSmoother,
  MOOD_LABEL,
  type Mood,
  type Reading,
} from '../shared/emotion'
import {
  CAUTION,
  GUIDES,
  TONES,
  TONE_LABEL,
  type Tone,
} from '../shared/guides'
import { PAPERS } from '../shared/research'
import {
  clearCanvas,
  createVision,
  drawFaceBox,
  type Vision,
} from './vision'
import './style.css'

type Status = 'idle' | 'loading' | 'live' | 'error'
type VoiceState = 'idle' | 'loading' | 'playing' | 'error'

type SavedReading = {
  id: string
  mood: Mood
  tone: Tone
  line: string
  share: number
  intensity: number
  source: string
  created_at: string
}

function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return 'The camera did not start. Try again.'
  if (error.name === 'NotAllowedError')
    return 'Camera access was blocked. Allow it in the address bar, then try again.'
  if (error.name === 'NotFoundError')
    return 'No camera was found. Connect one, then try again.'
  if (error.name === 'NotReadableError')
    return 'Another app is using the camera. Close it, then try again.'
  if (error.message === 'insecure')
    return 'The camera needs a secure page. Use localhost or https.'
  return 'The face model did not start. Reload the page and try again.'
}

function FaceMap() {
  return (
    <svg
      className="face-map"
      viewBox="0 0 240 260"
      role="img"
      aria-label="Drawing of a face with landmark points"
    >
      <ellipse cx="120" cy="126" rx="74" ry="94" className="face-outline" />
      <path d="M72 96c12-12 28-12 39-3" className="face-line" />
      <path d="M129 93c12-10 28-9 39 3" className="face-line" />
      <ellipse cx="89" cy="119" rx="12" ry="7" className="face-eye" />
      <ellipse cx="151" cy="119" rx="12" ry="7" className="face-eye" />
      <circle cx="89" cy="119" r="3.4" className="face-pupil" />
      <circle cx="151" cy="119" r="3.4" className="face-pupil" />
      <path d="M121 124l-6 26h12" className="face-line" />
      <path d="M96 178c15 12 35 12 50 0" className="face-line" />
      <path d="M120 42v-14" className="face-tick" />
      <path d="M64 66l-10-9M176 66l10-9" className="face-tick" />
      <path d="M48 126h-11M192 126h11" className="face-tick" />
      <path d="M58 182l-10 8M182 182l10 8" className="face-tick" />
      {[
        [83, 76],
        [104, 70],
        [137, 70],
        [158, 76],
        [67, 104],
        [173, 104],
        [74, 143],
        [166, 143],
        [91, 163],
        [149, 163],
        [109, 172],
        [131, 172],
        [120, 156],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" className="face-dot" />
      ))}
    </svg>
  )
}

function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const visionRef = useRef<Vision | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef(0)
  const smootherRef = useRef(new MoodSmoother())
  const lastDetect = useRef(0)
  const lastUi = useRef(0)
  const fpsRef = useRef({ frames: 0, since: 0, value: 0 })

  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [reading, setReading] = useState<Reading | null>(null)
  const [faceCount, setFaceCount] = useState(0)
  const [fps, setFps] = useState(0)
  const [demo, setDemo] = useState<Mood | null>(null)
  const [tone, setTone] = useState<Tone>('warm')
  const [glasses, setGlasses] = useState(false)
  const [voice, setVoice] = useState<VoiceState>('idle')
  const [voiceNote, setVoiceNote] = useState('')
  const [saved, setSaved] = useState<SavedReading[]>([])
  const [savedNote, setSavedNote] = useState('')
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const running = status === 'live'

  useEffect(() => {
    let cancelled = false
    void fetch('/api/readings')
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { readings?: SavedReading[] } | null) => {
        if (!cancelled && body?.readings) setSaved(body.readings)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      audioRef.current?.pause()
    }
  }, [])

  useEffect(() => {
    return () => {
      cancelAnimationFrame(frameRef.current)
      visionRef.current?.close()
      visionRef.current = null
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  function loop() {
    const video = videoRef.current
    const vision = visionRef.current
    const canvas = canvasRef.current
    if (!video || !vision) return

    const now = performance.now()
    if (now - lastDetect.current > 70 && video.readyState >= 2) {
      lastDetect.current = now
      try {
        const detection = vision.detect(video, now)
        if (detection) {
          const smoothed = smootherRef.current.push(detection.scores, now)
          // The overlay updates every frame. The page updates at about 6 fps,
          // which is enough for a readout and keeps React out of the way.
          if (now - lastUi.current > 160) {
            setReading(smoothed)
            setFaceCount(detection.faceCount)
            lastUi.current = now
          }
          drawFaceBox(canvas, detection.box, video)
          fpsRef.current.frames += 1
          if (now - fpsRef.current.since > 1000) {
            fpsRef.current.value = Math.round(
              (fpsRef.current.frames * 1000) / (now - fpsRef.current.since),
            )
            fpsRef.current.frames = 0
            fpsRef.current.since = now
            setFps(fpsRef.current.value)
          }
        } else {
          setReading(null)
          setFaceCount(0)
          clearCanvas(canvas)
        }
      } catch {
        // A single bad frame should not stop the loop.
      }
    }
    frameRef.current = requestAnimationFrame(loop)
  }

  async function start() {
    if (status === 'loading' || status === 'live') return
    if (!window.isSecureContext) {
      setError('The camera needs a secure page. Use localhost or https.')
      setStatus('error')
      return
    }
    setStatus('loading')
    setError('')
    setDemo(null)
    try {
      visionRef.current = await createVision()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      const video = videoRef.current
      if (!video) throw new Error('no video element')
      streamRef.current = stream
      video.srcObject = stream
      await video.play()
      smootherRef.current.reset()
      lastDetect.current = 0
      fpsRef.current = { frames: 0, since: performance.now(), value: 0 }
      setStatus('live')
      frameRef.current = requestAnimationFrame(loop)
    } catch (caught) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
      visionRef.current?.close()
      visionRef.current = null
      setError(errorMessage(caught))
      setStatus('error')
      setReading(null)
    }
  }

  function stop() {
    cancelAnimationFrame(frameRef.current)
    visionRef.current?.close()
    visionRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    smootherRef.current.reset()
    clearCanvas(canvasRef.current)
    setStatus('idle')
    setReading(null)
    setFaceCount(0)
    setFps(0)
  }

  const shownMood: Mood | null = demo ?? reading?.mood ?? null
  const guide = shownMood ? GUIDES[shownMood] : null
  const share = demo ? 0.87 : (reading?.confidence ?? 0)
  const intensity = demo ? 0.74 : (reading?.intensity ?? 0)
  const resting = shownMood === 'neutral'
  // The top share is not certainty. A weak face is a weak read, so warn on
  // expression strength instead.
  const weakSignal =
    !demo && Boolean(reading) && !resting && intensity < 0.18

  async function keepReading() {
    if (!shownMood) return
    setSavedNote('')
    try {
      const response = await fetch('/api/readings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood: shownMood,
          tone,
          share,
          intensity,
          source: demo ? 'demo' : 'live',
        }),
      })
      const body = (await response.json()) as {
        saved?: boolean
        configured?: boolean
        reading?: SavedReading
      }
      if (!response.ok) {
        setSavedNote('The journal did not save. Try again.')
        return
      }
      if (body.configured === false) {
        setSavedNote('Journal is not connected yet.')
        return
      }
      if (body.reading) setSaved((current) => [body.reading!, ...current].slice(0, 8))
      setSavedNote('Kept.')
    } catch {
      setSavedNote('The journal did not save. Try again.')
    }
  }

  async function hearLine() {
    if (!shownMood || voice === 'loading') return
    setVoice('loading')
    setVoiceNote('')
    audioRef.current?.pause()
    try {
      const response = await fetch('/api/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: shownMood, tone }),
      })
      if (!response.ok) {
        setVoice('error')
        setVoiceNote(
          response.status === 503
            ? 'Voice is not connected yet.'
            : 'The voice did not start. Try again.',
        )
        return
      }
      const url = URL.createObjectURL(await response.blob())
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        setVoice('idle')
        URL.revokeObjectURL(url)
      }
      await audio.play()
      setVoice('playing')
      void keepReading()
    } catch {
      setVoice('error')
      setVoiceNote('The voice did not start. Try again.')
    }
  }

  return (
    <main className={glasses ? 'glasses' : undefined}>
      <header className="top">
        <a className="wordmark" href="#top" aria-label="EmotionalDrama home">
          <span className="wordmark-mark" aria-hidden="true" />
          EmotionalDrama
        </a>
        <nav aria-label="Sections">
          <a href="#studio">Studio</a>
          <a href="#research">Research</a>
        </nav>
        <button
          className={`glasses-toggle ${glasses ? 'glasses-toggle-on' : ''}`}
          onClick={() => setGlasses((on) => !on)}
          aria-pressed={glasses}
        >
          {glasses ? 'Full page' : 'Glasses'}
        </button>
        <span className={`status status-${status}`}>
          <span className="status-dot" aria-hidden="true" />
          {status === 'live'
            ? 'Camera on'
            : status === 'loading'
              ? 'Waking up'
              : status === 'error'
                ? 'Camera blocked'
                : 'Camera off'}
        </span>
      </header>
      {glasses && (
        <p className="glasses-banner">
          Big type for a glance from the phone. Hear the line out loud.
        </p>
      )}

      <section className="hero" id="top">
        <p className="eyebrow">A small, honest face reader</p>
        <h1>
          Read the face.
          <br />
          Find <em>the words.</em>
        </h1>
        <p className="lede">
          The camera reads visible expressions into seven moods. Then it gives
          you a way to talk to the person in front of you. All of it runs on
          your device.
        </p>
        <div className="hero-notes">
          <span>No video leaves this browser</span>
          <span>Built on MediaPipe Face Landmarker</span>
          <span>Research linked below</span>
        </div>
      </section>

      <section className="studio" id="studio">
        <div className="card stage-card">
          <div className="card-head">
            <h2>Live face</h2>
            <span className="pill">
              {status === 'live'
                ? `${faceCount} ${faceCount === 1 ? 'face' : 'faces'} · ${fps} fps`
                : demo
                  ? 'Demo preview'
                  : 'Waiting'}
            </span>
          </div>

          <div className="stage">
            <div className="stage-media">
              <video
                ref={videoRef}
                playsInline
                muted
                aria-label="Camera preview"
                className={status === 'live' ? 'video live' : 'video'}
              />
              <canvas ref={canvasRef} className="overlay" aria-hidden="true" />
            </div>

            {status !== 'live' && (
              <div className="stage-idle">
                <FaceMap />
                <div className="stage-idle-copy">
                  <p className="stage-title">
                    {status === 'loading'
                      ? 'Waking up the eye…'
                      : status === 'error'
                        ? 'The camera is blocked'
                        : 'Put a face in the frame'}
                  </p>
                  <p className="stage-sub">
                    {status === 'error'
                      ? error
                      : 'One face. Good light. Nothing else needed.'}
                  </p>
                  <button
                    className="button"
                    onClick={() => void start()}
                    disabled={status === 'loading'}
                  >
                    {status === 'loading'
                      ? 'Loading model…'
                      : status === 'error'
                        ? 'Try again'
                        : 'Start camera'}
                  </button>
                </div>
              </div>
            )}

            {status === 'live' && (
              <button className="stop" onClick={stop}>
                Stop camera
              </button>
            )}

            <span className="privacy">Camera stays on this device</span>
          </div>

          <div className="demo-row">
            <span>No camera? Try a mood:</span>
            <div className="chips">
              {MOODS.map((mood) => (
                <button
                  key={mood}
                  className={`chip ${demo === mood ? 'chip-on' : ''}`}
                  onClick={() => setDemo(demo === mood ? null : mood)}
                >
                  {MOOD_LABEL[mood]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="side">
          <div className="card read-card">
            <div className="card-head">
              <h2>Reads as</h2>
              {demo && (
                <button className="link" onClick={() => setDemo(null)}>
                  Use live
                </button>
              )}
            </div>

            {shownMood ? (
              <>
                <div className="mood-line">
                  <span className="mood-word">{MOOD_LABEL[shownMood]}</span>
                  <span className="mood-pct">
                    {resting
                      ? 'resting face'
                      : `${Math.round(share * 100)}% share`}
                  </span>
                </div>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${Math.round(intensity * 100)}%` }} />
                </div>
                <p className="read-note">
                  {weakSignal
                    ? 'Only a small signal. Treat this as a guess, not a fact.'
                    : guide?.read}
                </p>
                <dl className="meters">
                  <div>
                    <dt>Expression strength</dt>
                    <dd>{Math.round(intensity * 100)}%</dd>
                  </div>
                  <div>
                    <dt>Source</dt>
                    <dd>{demo ? 'Demo' : 'Live camera'}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <div className="empty-read">
                <p className="empty-title">
                  {status === 'live' ? 'Looking for a face' : 'No reading yet'}
                </p>
                <p>
                  {status === 'live'
                    ? 'Face the camera in good light. The readout settles in about a second.'
                    : 'Start the camera, or pick a demo mood to see the talk guide.'}
                </p>
              </div>
            )}
          </div>

          <div className="card talk-card">
            <div className="card-head">
              <h2>How to talk</h2>
              <div className="tabs" role="tablist" aria-label="Tone">
                {TONES.map((option) => (
                  <button
                    key={option}
                    role="tab"
                    aria-selected={tone === option}
                    className={`tab ${tone === option ? 'tab-on' : ''}`}
                    onClick={() => setTone(option)}
                  >
                    {TONE_LABEL[option]}
                  </button>
                ))}
              </div>
            </div>

            {guide ? (
              <>
                <div className="script">
                  <span className="script-label">Open with</span>
                  <p>“{guide.open[tone]}”</p>
                  <div className="script-actions">
                    <button
                      className="button"
                      onClick={() => void hearLine()}
                      disabled={voice === 'loading'}
                    >
                      {voice === 'loading'
                        ? 'Preparing voice…'
                        : voice === 'playing'
                          ? 'Playing'
                          : 'Hear it'}
                    </button>
                    <button className="button quiet" onClick={() => void keepReading()}>
                      Keep this read
                    </button>
                  </div>
                  <p className="script-note">
                    {voiceNote ||
                      savedNote ||
                      'Hearing sends these words out to make audio. The camera picture stays here.'}
                  </p>
                </div>
                <dl className="guide-list">
                  <div>
                    <dt>Then</dt>
                    <dd>{guide.follow}</dd>
                  </div>
                  <div>
                    <dt>Avoid</dt>
                    <dd>{guide.avoid}</dd>
                  </div>
                  <div>
                    <dt>Body</dt>
                    <dd>{guide.body}</dd>
                  </div>
                </dl>
                <p className="caution">{CAUTION}</p>
              </>
            ) : (
              <div className="empty-guide">
                <p className="empty-title">No face, no script.</p>
                <p>
                  This page will not invent an emotion. Start the camera or pick
                  a demo mood.
                </p>
              </div>
            )}
            {saved.length > 0 && (
              <div className="journal">
                <span className="script-label">Recent reads</span>
                <ul>
                  {saved.map((item) => (
                    <li key={item.id}>
                      <span>{MOOD_LABEL[item.mood]}</span>
                      <span>{item.line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="limits">
        <article>
          <span className="limit-number">01</span>
          <h3>A face is not a feeling</h3>
          <p>
            People smile when they are nervous and frown when they think. The
            label is a hint, not a fact.
          </p>
        </article>
        <article>
          <span className="limit-number">02</span>
          <h3>Light and angles break it</h3>
          <p>
            Glasses, masks, a turned head and a dim room all lower the signal.
            A low score means the reading is weak.
          </p>
        </article>
        <article>
          <span className="limit-number">03</span>
          <h3>Seven labels are not life</h3>
          <p>
            Real emotions mix. This demo reads visible expression only. It does
            not hear the voice or know the context.
          </p>
        </article>
      </section>

      <section className="research" id="research">
        <div className="section-head">
          <div>
            <p className="eyebrow">The evidence</p>
            <h2>Research on emotion from video</h2>
          </div>
          <p className="section-note">
            Eight starting papers. The short note says what each one means for
            a live camera.
          </p>
        </div>

        <p className="synthesis">
          <strong>Short answer: yes.</strong> Video emotion work runs the same
          seven labels over moving faces, and the best models use motion, not
          just one frame. DFEW and FERV39k are the video benchmarks to know;
          AffectNet is the image benchmark behind many phone models. Results are
          strong on clear clips and weaker with pose, light, culture and mixed
          feelings.
        </p>

        <div className="papers">
          {PAPERS.map((paper) => (
            <article className="paper" key={paper.title}>
              <div className="paper-top">
                <span className={`tag tag-${paper.tag}`}>{paper.tag}</span>
                <span className="paper-venue">
                  {paper.venue} · {paper.year}
                </span>
              </div>
              <h3>
                <a href={paper.link} target="_blank" rel="noreferrer">
                  {paper.title}
                </a>
              </h3>
              <p className="paper-authors">{paper.authors}</p>
              <p className="paper-note">{paper.note}</p>
              <a
                className="paper-link"
                href={paper.link}
                target="_blank"
                rel="noreferrer"
              >
                Read the paper <span aria-hidden="true">→</span>
              </a>
            </article>
          ))}
        </div>

        <p className="method">
          This page does not run a research model. It uses MediaPipe Face
          Landmarker: 52 blendshape scores from the face, mapped to seven moods
          with readable rules and time smoothing. That keeps it fast and private
          on a laptop.           The papers above show the stronger, heavier path: models trained on
          AffectNet (images), DFEW and FERV39k (video).
        </p>
      </section>

      <footer>
        <span>EmotionalDrama · a face reader with manners</span>
        <span>Made for the glasses project</span>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
