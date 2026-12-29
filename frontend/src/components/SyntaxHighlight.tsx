import React from "react";

const TOKEN_RE =
  /(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|var|async|await|return|def|for|in|if|else|elif|raise|import|from|function|try|except|class|not|or|and|true|false|True|False|None|null|new)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\())/g;

const KEYWORDS = new Set([
  "const", "let", "var", "async", "await", "return", "def", "for", "in",
  "if", "else", "elif", "raise", "import", "from", "function", "try",
  "except", "class", "not", "or", "and", "true", "false", "True", "False",
  "None", "null", "new",
]);

/**
 * Lightweight, zero-dependency syntax highlighter tuned for both
 * Pearl Light and Obsidian Dark themes via CSS variables.
 */
export function highlightCode(line: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let color = "var(--syn-plain)";
    let fontStyle: "italic" | "normal" = "normal";

    if (token.startsWith("//") || token.startsWith("#")) {
      color = "var(--syn-comment)";
      fontStyle = "italic";
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
      color = "var(--syn-string)";
    } else if (KEYWORDS.has(token)) {
      color = "var(--syn-keyword)";
    } else if (/^\d/.test(token)) {
      color = "var(--syn-number)";
    } else {
      color = "var(--syn-fn)";
    }

    parts.push(
      <span key={`${match.index}-${token}`} style={{ color, fontStyle }}>
        {token}
      </span>
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}
