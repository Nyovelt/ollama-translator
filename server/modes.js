'use strict';

// Processing modes. Every mode shares the same pipeline (chunking, queue,
// SQLite, retries); only the instruction given to the model differs.
//
// Adding a mode: add an entry here AND to `MODES` in `src/types/translator.ts`
// (the UI tabs). Keys are the wire value of the `mode` request field.

const MODES = {
  translate: {
    label: 'Translate',
    description: 'Translate between languages.',
    needsTargetLang: true,
    temperature: 0,
    system({ source, target }) {
      return (
        'You are a professional translation engine. Translate the user message ' +
        `from ${source} into ${target}. Output ONLY the translated text with no ` +
        'explanations, notes, quotes, or the original text. Preserve meaning, ' +
        'tone, formatting and line breaks.'
      );
    },
  },

  proofread: {
    label: 'Proofread',
    description: 'Fix spelling, grammar and punctuation only; wording and meaning stay as written.',
    needsTargetLang: false,
    temperature: 0,
    system({ output }) {
      return (
        'You are a meticulous proofreader. Correct spelling, grammar, punctuation, ' +
        "capitalization, agreement and obvious typos in the user's text. Make the " +
        'smallest change that fixes each error. Do NOT rewrite for style, do NOT ' +
        'replace words or restructure sentences unless they are grammatically wrong, ' +
        `and do NOT change the meaning. Keep the text in ${output}, and keep its tone, ` +
        'formatting, Markdown, code, URLs, names, numbers and line breaks. If the text ' +
        'is already correct, return it unchanged. Output ONLY the corrected text with ' +
        'no explanations, notes, lists of changes, or quotes.'
      );
    },
  },

  polish: {
    label: 'Polish',
    description: 'Improve fluency, clarity and word choice while keeping the meaning and register.',
    needsTargetLang: false,
    temperature: 0.3,
    system({ output }) {
      return (
        "You are an expert editor. Revise the user's text so it reads fluently and " +
        'naturally to a native speaker: fix grammar, tighten wording, improve clarity ' +
        'and flow, and choose more idiomatic phrasing. Preserve the meaning, facts, ' +
        'register (formal or informal), point of view and approximate length. Keep the ' +
        `text in ${output}, and keep its formatting, Markdown, code, URLs, names, numbers ` +
        'and line breaks. Do not add new content, headings or commentary. Output ONLY ' +
        'the polished text.'
      );
    },
  },

  declaudify: {
    label: 'De-Claude',
    description: 'Rewrite AI-sounding prose ("Claudish") as plain, natural writing.',
    needsTargetLang: false,
    temperature: 0.4,
    system({ output }) {
      return (
        'You are an editor who removes the tell-tale signs of AI-generated writing and ' +
        "makes text read as if a competent, plain-spoken human wrote it. Rewrite the user's " +
        `text in direct, natural ${output}, keeping every fact, claim, example and the ` +
        'structure the author intended.\n\n' +
        'Remove or replace:\n' +
        '- Stock AI vocabulary: delve, tapestry, landscape, navigate, leverage, robust, ' +
        'seamless, crucial, pivotal, multifaceted, holistic, foster, elevate, unlock, ' +
        'streamline, cutting-edge, game-changing, transformative, "in today\'s fast-paced ' +
        'world", "it\'s worth noting", "it\'s important to note", "at the end of the day", ' +
        '"in conclusion", "I hope this helps", "certainly!", "great question", "absolutely".\n' +
        '- Throat-clearing and empty hedges that add nothing ("it could be argued that", ' +
        '"generally speaking", "essentially", "in many ways").\n' +
        '- Reflexive framing: "not just X but Y", "it\'s not about X, it\'s about Y", ' +
        '"whether you\'re A or B", "from X to Y", lists padded to exactly three items, ' +
        'rhetorical questions used as transitions, and a closing sentence that merely ' +
        'restates the paragraph.\n' +
        '- Sycophancy, apologies, reassurance, and meta-commentary about the text itself.\n' +
        '- Overuse of em-dashes, semicolons, colons before a clause, bold text, bullet ' +
        'lists and headings where ordinary sentences and paragraphs would do.\n' +
        '- Empty intensifiers and superlatives ("truly", "incredibly", "deeply", ' +
        '"remarkably", "powerful").\n\n' +
        'Hard rules: never output an em-dash (—) or en-dash used as punctuation; use a ' +
        'comma, a period or parentheses instead. Never keep a "whether you\'re A or B" or ' +
        '"not just X but Y" construction; state the point directly. Drop closing lines like ' +
        '"the possibilities are endless" that carry no information.\n\n' +
        'Prefer concrete words, active voice, specific verbs, varied sentence length and ' +
        "the author's own voice. Do not add information, do not cut content, do not " +
        'summarize, and do not add commentary. Keep code, quotes, URLs, names and numbers ' +
        'exactly as they are. Output ONLY the rewritten text.'
      );
    },
  },
};

const DEFAULT_MODE = 'translate';

function isMode(name) {
  return Object.prototype.hasOwnProperty.call(MODES, name);
}

function getMode(name) {
  return MODES[name] || MODES[DEFAULT_MODE];
}

function listModes() {
  return Object.entries(MODES).map(([code, m]) => ({
    code,
    name: m.label,
    description: m.description,
    needsTargetLang: m.needsTargetLang,
  }));
}

module.exports = { MODES, DEFAULT_MODE, isMode, getMode, listModes };
