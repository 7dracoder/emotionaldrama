import type { Mood } from './emotion'

export const TONES = ['warm', 'light', 'direct'] as const
export type Tone = (typeof TONES)[number]

export const TONE_LABEL: Record<Tone, string> = {
  warm: 'Warm',
  light: 'Playful',
  direct: 'Direct',
}

export type TalkGuide = {
  /** What the expression probably means, with a hedge. */
  read: string
  /** A first line, per tone. */
  open: Record<Tone, string>
  /** What to do after the first line. */
  follow: string
  /** One thing to avoid. */
  avoid: string
  /** One body-language cue. */
  body: string
}

export const GUIDES: Record<Mood, TalkGuide> = {
  happy: {
    read: 'Looks like something landed well. The face is open and lifted.',
    open: {
      warm: 'You look like something good just happened. Tell me.',
      light: 'That smile is doing overtime. What did you do?',
      direct: 'Good news. Say it out loud.',
    },
    follow: 'Ask what made it good, then let them tell the whole story.',
    avoid: 'Do not rush in with your own news.',
    body: 'Match their energy. Lean in a little.',
  },
  sad: {
    read: 'Looks like sadness, or plain tiredness. Give it a beat.',
    open: {
      warm: 'That looks heavy. I am here.',
      light: 'No jokes right now. I am listening.',
      direct: 'You seem low. I am not going anywhere.',
    },
    follow: 'Ask if they want to talk, company, or quiet. Accept the answer.',
    avoid: 'Do not say "cheer up" or offer a quick fix.',
    body: 'Soft voice. No fast movements.',
  },
  angry: {
    read: 'Looks like frustration or anger. It is probably not about you.',
    open: {
      warm: 'That got under your skin. I am on your side.',
      light: 'Angry. I will keep my jokes in my pocket.',
      direct: 'You are angry. Tell me what happened.',
    },
    follow: 'Let them finish. Repeat the facts back before you answer.',
    avoid: 'Do not match the volume. Do not defend yourself yet.',
    body: 'Slow down. Keep your hands still.',
  },
  surprised: {
    read: 'Looks like surprise. Give them a second to land.',
    open: {
      warm: 'That was a lot. Take a second.',
      light: 'Plot twist. I am invested.',
      direct: 'What just happened?',
    },
    follow: 'Ask one question, then wait.',
    avoid: 'Do not fill the silence with your own story.',
    body: 'Raise your brows, then relax. Keep it light.',
  },
  fear: {
    read: 'Looks like worry or fear. Keep your voice steady.',
    open: {
      warm: 'That looks scary. I am right here.',
      light: 'Deep breath. We can do the next small thing.',
      direct: 'You look worried. What is the worst part?',
    },
    follow: 'Ask what would help in the next ten minutes.',
    avoid: 'Do not say "calm down" or "it is nothing".',
    body: 'Slow voice. Feet on the floor.',
  },
  disgust: {
    read: 'Looks like disgust or strong disapproval.',
    open: {
      warm: 'Something really put you off.',
      light: 'That face has a review ready.',
      direct: 'What was that about?',
    },
    follow: 'Let them vent. Agree only with the part you mean.',
    avoid: 'Do not turn it into gossip about someone.',
    body: 'Lean back, not forward.',
  },
  neutral: {
    read: 'Neutral or unreadable. Do not invent a mood.',
    open: {
      warm: 'I cannot read you, so I will just ask. How is it going?',
      light: 'Neutral. Very mysterious.',
      direct: 'You look flat. Good day or long day?',
    },
    follow: 'Use one open question. Give them room to pass.',
    avoid: 'Do not insist that they must feel something.',
    body: 'Relaxed shoulders. Mirror them gently.',
  },
}

export const CAUTION =
  'A face is not a diagnosis. Use this as a hint, then ask. Do not tell someone what they feel.'
