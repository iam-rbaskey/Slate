export interface ProofingIssue {
  id: string;
  category: 'grammar' | 'style' | 'clarity' | 'repeat';
  snippet: string;
  message: string;
  suggestion?: string;
  word?: string;
}

export interface ReadabilityReport {
  fleschScore: number;
  gradeLevel: string;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  issues: ProofingIssue[];
}

export interface AutoCorrectRule {
  trigger: string;
  replacement: string;
}

export const DEFAULT_AUTOCORRECT_RULES: AutoCorrectRule[] = [
  { trigger: '--', replacement: '—' },
  { trigger: '...', replacement: '…' },
  { trigger: '(c)', replacement: '©' },
  { trigger: '(r)', replacement: '®' },
  { trigger: '(tm)', replacement: '™' },
  { trigger: '->', replacement: '→' },
  { trigger: '<-', replacement: '←' },
  { trigger: '=>', replacement: '⇒' },
  { trigger: '!=', replacement: '≠' },
  { trigger: '<=', replacement: '≤' },
  { trigger: '>=', replacement: '≥' },
  { trigger: 'teh', replacement: 'the' },
  { trigger: 'recieve', replacement: 'receive' },
  { trigger: 'seperate', replacement: 'separate' },
  { trigger: 'definately', replacement: 'definitely' },
  { trigger: 'occured', replacement: 'occurred' },
];

const WORDINESS_MAP: Array<{ pattern: RegExp; suggestion: string; label: string }> = [
  { pattern: /\bin order to\b/gi, suggestion: 'to', label: 'Wordy phrase — consider "to".' },
  { pattern: /\bdue to the fact that\b/gi, suggestion: 'because', label: 'Wordy phrase — consider "because".' },
  { pattern: /\bat this point in time\b/gi, suggestion: 'now', label: 'Wordy phrase — consider "now".' },
  { pattern: /\bin the event that\b/gi, suggestion: 'if', label: 'Wordy phrase — consider "if".' },
  { pattern: /\bhas the ability to\b/gi, suggestion: 'can', label: 'Wordy phrase — consider "can".' },
  { pattern: /\bvery unique\b/gi, suggestion: 'unique', label: '"Unique" is absolute — remove "very".' },
  { pattern: /\bmake a decision\b/gi, suggestion: 'decide', label: 'Consider the stronger verb "decide".' },
  { pattern: /\ba large number of\b/gi, suggestion: 'many', label: 'Wordy phrase — consider "many".' },
];

const PASSIVE_REGEX =
  /\b(is|are|was|were|be|been|being)\s+([a-z]+ed|written|shown|done|made|seen|known|given|taken|built|found|sent|told)\b/gi;
const REPEATED_WORD_REGEX = /\b([a-z]+)\s+\1\b/gi;
const DOUBLE_SPACE_REGEX = /[a-z0-9,.] {2,}[a-z0-9]/gi;

export const THESAURUS: Record<string, string[]> = {
  good: ['strong', 'solid', 'effective', 'reliable', 'positive', 'favorable'],
  bad: ['weak', 'poor', 'unfavorable', 'flawed', 'adverse'],
  big: ['large', 'substantial', 'significant', 'major', 'expansive'],
  small: ['compact', 'modest', 'minor', 'concise', 'limited'],
  fast: ['rapid', 'swift', 'quick', 'prompt', 'efficient'],
  slow: ['gradual', 'measured', 'unhurried', 'delayed'],
  important: ['critical', 'essential', 'vital', 'key', 'significant', 'notable'],
  help: ['assist', 'support', 'enable', 'aid', 'facilitate'],
  make: ['create', 'build', 'produce', 'craft', 'generate', 'develop'],
  show: ['demonstrate', 'illustrate', 'reveal', 'display', 'present'],
  use: ['apply', 'utilize', 'employ', 'leverage', 'adopt'],
  change: ['revise', 'adjust', 'update', 'modify', 'transform'],
  start: ['begin', 'launch', 'initiate', 'commence', 'kick off'],
  end: ['finish', 'conclude', 'complete', 'close', 'wrap up'],
  clear: ['concise', 'lucid', 'plain', 'transparent', 'straightforward'],
  easy: ['simple', 'effortless', 'straightforward', 'accessible'],
  hard: ['challenging', 'demanding', 'complex', 'difficult'],
  idea: ['concept', 'proposal', 'plan', 'notion', 'approach'],
  problem: ['issue', 'challenge', 'obstacle', 'concern', 'blocker'],
  fix: ['resolve', 'repair', 'correct', 'address', 'remedy'],
  very: ['highly', 'remarkably', 'especially', 'particularly'],
  great: ['excellent', 'remarkable', 'outstanding', 'superb'],
  improve: ['enhance', 'refine', 'strengthen', 'elevate', 'upgrade'],
  check: ['verify', 'inspect', 'review', 'confirm', 'audit'],
  send: ['deliver', 'share', 'transmit', 'forward', 'submit'],
  get: ['obtain', 'receive', 'acquire', 'gain', 'secure'],
  give: ['provide', 'supply', 'offer', 'grant', 'deliver'],
  keep: ['retain', 'maintain', 'preserve', 'store'],
};

export function lookupSynonyms(word: string): string[] {
  const key = word.trim().toLowerCase();
  if (!key) return [];
  if (THESAURUS[key]) return THESAURUS[key];
  // Reverse lookup so searching a synonym also suggests sibling words.
  for (const [base, list] of Object.entries(THESAURUS)) {
    if (list.includes(key)) {
      return [base, ...list.filter((w) => w !== key)];
    }
  }
  return [];
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function analyzeText(plainText: string, customDictionary: string[] = []): ReadabilityReport {
  const dict = new Set(customDictionary.map((w) => w.trim().toLowerCase()).filter(Boolean));
  const words = plainText.match(/\b[a-zA-Z']+\b/g) ?? [];
  const sentences = plainText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const wordCount = Math.max(1, words.length);
  const sentenceCount = Math.max(1, sentences.length);
  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const avgWordsPerSentence = words.length / sentenceCount;
  const avgSyllablesPerWord = totalSyllables / wordCount;

  const rawFlesch = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;
  const fleschScore = words.length < 5 ? 100 : Math.max(0, Math.min(100, Math.round(rawFlesch)));

  const gradeLevel =
    fleschScore >= 90
      ? '5th grade (Very easy)'
      : fleschScore >= 80
        ? '6th grade (Easy)'
        : fleschScore >= 70
          ? '7th grade (Fairly easy)'
          : fleschScore >= 60
            ? '8th–9th grade (Plain English)'
            : fleschScore >= 50
              ? '10th–12th grade'
              : fleschScore >= 30
                ? 'College'
                : 'Graduate / Technical';

  const issues: ProofingIssue[] = [];
  let idx = 0;

  // 1. Repeated words
  REPEATED_WORD_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = REPEATED_WORD_REGEX.exec(plainText)) !== null && issues.length < 40) {
    const word = match[1].toLowerCase();
    if (!dict.has(word)) {
      issues.push({
        id: `rep-${idx++}`,
        category: 'repeat',
        snippet: match[0],
        message: `Repeated word "${match[1]}".`,
        suggestion: match[1],
        word,
      });
    }
  }

  // 2. Wordiness / style suggestions
  for (const rule of WORDINESS_MAP) {
    rule.pattern.lastIndex = 0;
    while ((match = rule.pattern.exec(plainText)) !== null && issues.length < 40) {
      issues.push({
        id: `sty-${idx++}`,
        category: 'style',
        snippet: match[0],
        message: rule.label,
        suggestion: rule.suggestion,
      });
    }
  }

  // 3. Passive voice
  PASSIVE_REGEX.lastIndex = 0;
  while ((match = PASSIVE_REGEX.exec(plainText)) !== null && issues.length < 40) {
    issues.push({
      id: `pas-${idx++}`,
      category: 'clarity',
      snippet: match[0],
      message: 'Possible passive voice — active voice is usually clearer.',
    });
  }

  // 4. Double spaces
  DOUBLE_SPACE_REGEX.lastIndex = 0;
  while ((match = DOUBLE_SPACE_REGEX.exec(plainText)) !== null && issues.length < 40) {
    issues.push({
      id: `spc-${idx++}`,
      category: 'grammar',
      snippet: match[0],
      message: 'Multiple consecutive spaces detected.',
      suggestion: match[0].replace(/ {2,}/g, ' '),
    });
  }

  // 5. Long sentences (>30 words)
  for (const sentence of sentences) {
    const count = (sentence.match(/\b[a-zA-Z']+\b/g) ?? []).length;
    if (count > 30 && issues.length < 40) {
      issues.push({
        id: `lng-${idx++}`,
        category: 'clarity',
        snippet: `${sentence.slice(0, 72)}…`,
        message: `Long sentence (${count} words). Consider splitting for readability.`,
      });
    }
  }

  return {
    fleschScore,
    gradeLevel,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
    issues,
  };
}

const DICT_STORAGE_KEY = 'slate:custom-dictionary';
const AUTOCORRECT_STORAGE_KEY = 'slate:autocorrect-rules';

export function loadCustomDictionary(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DICT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomDictionary(words: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DICT_STORAGE_KEY, JSON.stringify(words));
  } catch {
    // ignore
  }
}

export function loadAutoCorrectRules(): AutoCorrectRule[] {
  if (typeof window === 'undefined') return DEFAULT_AUTOCORRECT_RULES;
  try {
    const raw = window.localStorage.getItem(AUTOCORRECT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AutoCorrectRule[]) : DEFAULT_AUTOCORRECT_RULES;
  } catch {
    return DEFAULT_AUTOCORRECT_RULES;
  }
}

export function saveAutoCorrectRules(rules: AutoCorrectRule[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTOCORRECT_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // ignore
  }
}
