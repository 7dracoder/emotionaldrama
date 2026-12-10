# EmotionalDrama

A small face reader in the browser. It reads visible expressions into seven
moods, then shows you a script for the conversation.

This is the first step of the Meta glasses idea: a sarcastic friend that reads
the mood. The page is the honest version: it shows what the camera can see, and
it tells you to ask before you act.

## Run

```sh
bun install
bun run dev
```

Open the URL that Vite prints. Camera access works on `localhost` or `https`.
Click **Start camera** and allow the camera.

No camera, or no permission? Pick a mood under **No camera? Try a mood** to see
the full readout and the talk guide.

```sh
bun test          # emotion mapping and smoothing
bun run typecheck
bun run build
```

## What it does

- **Live read.** MediaPipe Face Landmarker runs in the browser and returns 52
  blendshape scores. Readable rules turn them into happy, sad, angry,
  surprised, scared, disgusted or neutral.
- **Smooth read.** A time-based smoothing filter stops the label from
  flickering. The reading settles in about a second.
- **A share, not a probability.** The percentage is the top mood's share of the
  read. It is not certainty. For a resting face the page shows "resting face"
  instead of a bold number.
- **Weak signal handling.** A small face lowers the expression scores. A weak
  expression shows a warning instead of a bold claim.
- **Talk guide.** Each mood has an opening line in three tones, a follow-up, one
  thing to avoid and one body cue. The opening line changes with the tone.
- **Research list.** Eight papers on video emotion recognition, with a one-line
  note on what each means for a camera.

No video or image leaves the browser. A saved read stores the mood label and
the script line. Hearing a line sends that text to ElevenLabs and writes a
short log. The picture stays on the device.

## Design choices

- **Blendshape rules, not a trained classifier.** A research model trained on
  AffectNet or DFEW needs a large download and a GPU. This demo loads one 3.7 MB
  model and runs in a browser tab. The trade-off is accuracy on subtle faces.
- **Seven labels.** This follows the common basic-emotion set. Real emotions
  mix. The page says this clearly and never tells a person what they feel.
- **Neutral prior.** A resting face stays neutral. A weak smile does not become
  a strong "happy".
- **Spoken line.** Hear it reads the opening line aloud. It does not hear the
  room. Glasses mode enlarges the type for a phone held up to the frames.

## Notes

- The first camera start downloads about 19 MB: a 3.7 MB model and the
  MediaPipe runtime. After that the browser caches it.
- The camera loop reads the largest face in the frame. A small face is damped,
  not reported as a strong emotion.

## Files

```
src/shared/emotion.ts    blendshape to mood rules, smoothing, face box
src/shared/guides.ts     talk guide for each mood and tone
src/shared/research.ts   paper list
src/client/vision.ts     MediaPipe loader and overlay
src/client/main.tsx      page and interactions
api/readings.ts          journal of saved reads
api/speak.ts             spoken line, logged separately
src/worker/index.ts      optional static worker with a health check
public/models            face_landmarker.task (3.7 MB)
public/wasm              MediaPipe wasm files
```

## Limits

- A face is not a feeling. A smile can be polite, nervous or fake.
- Glasses, masks, head turns, backlight and low light all lower the signal.
- The model can carry bias from its training data. Do not use this to judge
  people, to screen them, or to make decisions about them.
- This is not a medical or mental-health tool.

## Related

- [MediaPipe Face Landmarker](https://developers.google.com/mediapipe/solutions/vision/face_landmarker)
- [AffectNet](https://doi.org/10.1109/TAFFC.2017.2740923)
- [DFEW](https://doi.org/10.1145/3394171.3413620)
- [FERV39k](https://openaccess.thecvf.com/content/CVPR2022/html/Wang_FERV39k_A_Large-Scale_Multi-Scene_Dataset_for_Facial_Expression_Recognition_in_CVPR_2022_paper.html)
