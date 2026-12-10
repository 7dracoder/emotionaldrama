const OPEN = {
  happy: {
    warm: 'You look like something good just happened. Tell me.',
    light: 'That smile is doing overtime. What did you do?',
    direct: 'Good news. Say it out loud.',
  },
  sad: {
    warm: 'That looks heavy. I am here.',
    light: 'No jokes right now. I am listening.',
    direct: 'You seem low. I am not going anywhere.',
  },
  angry: {
    warm: 'That got under your skin. I am on your side.',
    light: 'Angry. I will keep my jokes in my pocket.',
    direct: 'You are angry. Tell me what happened.',
  },
  surprised: {
    warm: 'That was a lot. Take a second.',
    light: 'Plot twist. I am invested.',
    direct: 'What just happened?',
  },
  fear: {
    warm: 'That looks scary. I am right here.',
    light: 'Deep breath. We can do the next small thing.',
    direct: 'You look worried. What is the worst part?',
  },
  disgust: {
    warm: 'Something really put you off.',
    light: 'That face has a review ready.',
    direct: 'What was that about?',
  },
  neutral: {
    warm: 'I cannot read you, so I will just ask. How is it going?',
    light: 'Neutral. Very mysterious.',
    direct: 'You look flat. Good day or long day?',
  },
} as const

export type MoodName = keyof typeof OPEN
export type ToneName = keyof (typeof OPEN)['happy']

export function openingLine(mood: string, tone: string): string | null {
  const moods = OPEN[mood as MoodName]
  if (!moods) return null
  const line = moods[tone as ToneName]
  return line ?? null
}
