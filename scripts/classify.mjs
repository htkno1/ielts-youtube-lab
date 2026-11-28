/**
 * Conservative, keyword-based classification of IELTS study videos.
 * These labels are inferred from public titles/descriptions, not from watching videos.
 */

const TOPIC_RULES = [
  {
    category: 'Writing',
    test: (text) => /\b(writing|essay|task\s?[12]|report)\b/i.test(text),
    subtopics: [
      ['Task 2', /\btask\s?2\b|essay/i],
      ['Task 1', /\btask\s?1\b|graph|chart/i],
      ['Essay structure', /structure|introduction|paragraph|conclusion/i],
      ['Examiner feedback', /feedback|makeover|from band|band 6/i]
    ]
  },
  {
    category: 'Listening',
    test: (text) => /\blistening\b/i.test(text),
    subtopics: [
      ['Practice test', /practice test|full test/i],
      ['Maps & diagrams', /map|diagram|plan/i],
      ['Question types', /multiple choice|note completion|question type/i]
    ]
  },
  {
    category: 'Reading',
    test: (text) => /\bread(ing)?\b/i.test(text),
    subtopics: [
      ['True / False / Not Given', /true.{0,5}false|not given/i],
      ['Matching headings', /matching headings|headings/i],
      ['Practice test', /practice test|full test/i],
      ['Speed & vocabulary', /speed|vocabulary|skim|scan/i]
    ]
  },
  {
    category: 'Speaking',
    test: (text) => /\bspeaking\b|\bcue card\b|\bpart\s?[123]\b/i.test(text),
    subtopics: [
      ['Part 2 / cue card', /part\s?2|cue card|long turn/i],
      ['Part 3', /part\s?3/i],
      ['Band 9 sample', /band 9|sample answer|assessment/i],
      ['Mock interview', /mock|interview|test simulation/i]
    ]
  },
  {
    category: 'Practice Tests',
    test: (text) => /\b(mock test|full test|full mock|crash course|complete practice)\b/i.test(text),
    subtopics: [
      ['Full mock test', /mock test|full test/i],
      ['All four skills', /every section|all four|full ielts/i]
    ]
  }
];

const GENERAL_SUBTOPICS = [
  ['Band 9 strategies', /band\s?9/i],
  ['Test format', /test format|understanding ielts|guide/i],
  ['Vocabulary', /vocabulary|synonyms|words/i],
  ['Time management', /time management/i],
  ['Study plan', /study plan|crash course|preparation/i]
];

export function classify(title, description = '') {
  const text = `${title} ${description.slice(0, 500)}`;
  const primary = TOPIC_RULES.find((rule) => rule.test(text));
  const category = primary ? primary.category : 'Study Strategy';
  const subtopics = (primary?.subtopics ?? [])
    .filter(([, pattern]) => pattern.test(text))
    .map(([label]) => label);
  for (const [label, pattern] of GENERAL_SUBTOPICS) {
    if (pattern.test(text) && !subtopics.includes(label)) subtopics.push(label);
  }
  return { category, subtopics: subtopics.slice(0, 4) };
}

/**
 * Build a short summary strictly from the creator's public description.
 * Promotional blocks and links are removed; nothing is invented.
 */
export function summarize(description = '') {
  if (!description) return null;
  const lines = description
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^[\W_]+$/.test(line))
    .filter((line) => !/(https?:\/\/|bit\.ly|discount|promo|subscribe|vip course|sign up|subscribe|telegram|\bcode\b)/i.test(line))
    .filter((line) => line.length > 24);

  const picked = lines.slice(0, 3).join(' ').replace(/^[\W_]+/, '').replace(/\s+/g, ' ').trim();
  if (!picked) return null;
  const text = picked.length > 420 ? `${picked.slice(0, 417).trimEnd()}…` : picked;
  return text;
}

export function durationBucket(seconds) {
  if (seconds == null) return 'Unknown';
  if (seconds < 600) return 'Under 10 min';
  if (seconds < 1800) return '10–30 min';
  if (seconds < 3600) return '30–60 min';
  return '60+ min';
}
