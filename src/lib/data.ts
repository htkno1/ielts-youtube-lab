import raw from '../../data/videos.json'
import type { Category, Dataset, Video } from '../types'

export const data = raw as Dataset
export const videos: Video[] = data.videos

export const categories: Category[] = Array.from(
  new Set(videos.map((video) => video.category))
).sort((a, b) => a.localeCompare(b)) as Category[]

export const channels = Array.from(
  new Map(
    videos
      .filter((video) => video.channel?.name)
      .map((video) => [video.channel.name, video.channel.name] as const)
  ).values()
).sort((a, b) => a.localeCompare(b))

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Writing: 'Essay structure, Task 1 and Task 2 strategies, model answers and examiner-style feedback.',
  Reading: 'Passage strategies, True/False/Not Given, Matching Headings and timed practice.',
  Listening: 'Test format, maps and diagrams, question types and full listening practice tests.',
  Speaking: 'Part 1–3 techniques, cue-card practice, model answers and mock interviews.',
  'Practice Tests': 'Complete mock exams covering all four skills with answer walkthroughs.',
  'Study Strategy': 'Study plans, band-score guidance and general IELTS preparation advice.'
}

export const CATEGORY_ACCENTS: Record<string, string> = {
  Writing: 'from-emerald-500/20 to-emerald-500/0 text-emerald-300',
  Reading: 'from-sky-500/20 to-sky-500/0 text-sky-300',
  Listening: 'from-violet-500/20 to-violet-500/0 text-violet-300',
  Speaking: 'from-amber-500/20 to-amber-500/0 text-amber-300',
  'Practice Tests': 'from-rose-500/20 to-rose-500/0 text-rose-300',
  'Study Strategy': 'from-slate-500/20 to-slate-500/0 text-slate-300'
}
