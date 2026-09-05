// Minimal word-level diff (LCS) used to highlight what proofread / polish /
// de-Claude changed. Tokens are words and whitespace runs; CJK characters are
// treated as individual tokens so changes inside Chinese/Japanese text show up
// at character granularity. No dependencies; inputs are capped by the UI.

export type DiffOp = { type: 'equal' | 'insert' | 'delete'; text: string };

// Built at runtime: the tsconfig targets ES5, which rejects the `u` flag on
// regex literals, but every browser we serve supports Unicode property escapes.
const CJK = '\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}';
const TOKEN_RE = new RegExp(`\\s+|[${CJK}]|[^\\s${CJK}]+`, 'gu');

export function tokenize(text: string): string[] {
  return text.match(TOKEN_RE) ?? [];
}

const MAX_TOKENS = 4000;

export function diffWords(before: string, after: string): DiffOp[] {
  const a = tokenize(before);
  const b = tokenize(after);
  // Guard the O(n·m) table for pathological inputs.
  if (a.length * b.length > MAX_TOKENS * MAX_TOKENS) {
    return [
      { type: 'delete', text: before },
      { type: 'insert', text: after },
    ];
  }

  const n = a.length;
  const m = b.length;
  // dp[i][j] = LCS length of a[i:] and b[j:]
  const dp: Uint16Array[] = new Array(n + 1);
  for (let i = 0; i <= n; i++) dp[i] = new Uint16Array(m + 1);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const ops: DiffOp[] = [];
  const push = (type: DiffOp['type'], text: string) => {
    const last = ops[ops.length - 1];
    if (last && last.type === type) last.text += text;
    else ops.push({ type, text });
  };

  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push('equal', a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push('delete', a[i]);
      i++;
    } else {
      push('insert', b[j]);
      j++;
    }
  }
  while (i < n) push('delete', a[i++]);
  while (j < m) push('insert', b[j++]);
  return ops;
}
