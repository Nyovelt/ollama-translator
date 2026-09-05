export interface TranslationResponse {
  id?: string;
  translatedText: string;
  error?: string;
}

export interface Language {
  code: string;
  name: string;
}

export const DEFAULT_LANGUAGES: Language[] = [
  { code: 'auto', name: 'Detect language' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'th', name: 'Thai' },
  { code: 'vi', name: 'Vietnamese' },
];

// Processing modes. Must stay in sync with `server/modes.js` (the wire
// value is `code`). `needsTargetLang` drives the language controls in the UI.
export interface Mode {
  code: string;
  name: string;
  description: string;
  needsTargetLang: boolean;
  action: string; // button label while idle
  busy: string; // button label while a request is in flight
  outputTitle: string;
}

export const MODES: Mode[] = [
  {
    code: 'translate',
    name: 'Translate',
    description: 'Translate between languages.',
    needsTargetLang: true,
    action: 'Translate',
    busy: 'Translating...',
    outputTitle: 'Translation',
  },
  {
    code: 'proofread',
    name: 'Proofread',
    description:
      'Fix spelling, grammar and punctuation only. Wording and meaning stay as written.',
    needsTargetLang: false,
    action: 'Proofread',
    busy: 'Proofreading...',
    outputTitle: 'Corrected text',
  },
  {
    code: 'polish',
    name: 'Polish',
    description:
      'Improve fluency, clarity and word choice while keeping the meaning and register.',
    needsTargetLang: false,
    action: 'Polish',
    busy: 'Polishing...',
    outputTitle: 'Polished text',
  },
  {
    code: 'declaudify',
    name: 'De-Claude',
    description:
      'Claudish → plain language: strip AI-sounding phrasing and make it read like a human wrote it.',
    needsTargetLang: false,
    action: 'Rewrite',
    busy: 'Rewriting...',
    outputTitle: 'Rewritten text',
  },
];

export const DEFAULT_MODE = MODES[0];
