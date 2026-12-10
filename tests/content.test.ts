import { expect, test } from 'bun:test'
import { MOODS } from '../src/shared/emotion'
import { CAUTION, GUIDES, TONES } from '../src/shared/guides'
import { PAPERS } from '../src/shared/research'

test('every mood has a full talk guide for every tone', () => {
  for (const mood of MOODS) {
    const guide = GUIDES[mood]
    expect(guide.read.length).toBeGreaterThan(10)
    expect(guide.follow.length).toBeGreaterThan(10)
    expect(guide.avoid.length).toBeGreaterThan(5)
    expect(guide.body.length).toBeGreaterThan(5)
    for (const tone of TONES) expect(guide.open[tone].length).toBeGreaterThan(10)
    expect(new Set(TONES.map((tone) => guide.open[tone])).size).toBe(3)
  }
})

test('the caution line is present and does not diagnose', () => {
  expect(CAUTION).toContain('ask')
  expect(CAUTION.toLowerCase()).toContain('not a diagnosis')
})

test('the research list is real, linked and tagged', () => {
  expect(PAPERS.length).toBeGreaterThanOrEqual(8)
  const links = new Set<string>()
  for (const paper of PAPERS) {
    expect(paper.link.startsWith('https://')).toBe(true)
    expect(paper.title.length).toBeGreaterThan(20)
    expect(paper.year).toMatch(/^\d{4}$/)
    expect(paper.note.length).toBeGreaterThan(40)
    links.add(paper.link)
  }
  expect(links.size).toBe(PAPERS.length)
})
