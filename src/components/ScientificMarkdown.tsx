import React, { useMemo } from 'react';
import katex from 'katex';

interface ScientificMarkdownProps {
  content: string;
  className?: string;
  inlineOnly?: boolean;
}

/**
 * Robust, safe math formula renderer using KaTeX.
 * Supports:
 * - Block math: `$$...$$`, `\\[...\\]`
 * - Inline math: `$...$`, `\\(...\\)`
 * - Preserves currency: `$15`, `$5.99`, `$100` are never mistaken for LaTeX
 * - Safe fallback: Invalid LaTeX never crashes the app (throwOnError: false + try/catch)
 * - Full Markdown: Headings, bold, italic, code blocks, lists, blockquotes, tables
 */
export const ScientificMarkdown: React.FC<ScientificMarkdownProps> = ({
  content,
  className = '',
  inlineOnly = false,
}) => {
  const renderedContent = useMemo(() => {
    if (!content) return null;
    return renderMarkdownWithMath(content, inlineOnly);
  }, [content, inlineOnly]);

  return <div className={`scientific-markdown ${className}`}>{renderedContent}</div>;
};

/**
 * Helper component for rendering a single TeX string safely
 */
export const KaTeXMath: React.FC<{ tex: string; displayMode?: boolean }> = ({ tex, displayMode = false }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex.trim(), {
        displayMode,
        throwOnError: false,
        errorColor: '#ef4444',
      });
    } catch {
      return null;
    }
  }, [tex, displayMode]);

  if (!html) {
    return (
      <span className="font-mono text-amber-400 bg-amber-950/40 px-1 py-0.5 rounded text-xs">
        {displayMode ? `$$${tex}$$` : `$${tex}$`}
      </span>
    );
  }

  if (displayMode) {
    return (
      <span
        className="block my-3 py-2 px-3 overflow-x-auto text-center rounded-xl bg-slate-950/60 border border-slate-800/80 shadow-inner"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className="inline-block px-1 align-baseline text-indigo-200"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

/**
 * Tokenizes text into plain text and LaTeX math blocks.
 * Preserves currency like `$15`, `$5.50`, `$100`.
 */
function tokenizeMath(text: string): Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> {
  const tokens: Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> = [];
  let remaining = text;

  // Patterns:
  // 1. Block: `$$...$$` or `\[...\]`
  // 2. Inline: `\(...\)`
  // 3. Inline: `$math$` where opening $ is not followed by a digit or space, and closing $ is not preceded by space
  // Regex to match the next occurrence of any math delimiter
  const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\$|\w)\$(?!\s|\$|\d+(?:[.,]\d+)?\b)(?:\\\$|[^\$\n])+?(?<!\s|\$)\$)/;

  while (remaining.length > 0) {
    const match = remaining.match(mathRegex);
    if (!match || match.index === undefined) {
      tokens.push({ type: 'text', content: remaining });
      break;
    }

    const matchIndex = match.index;
    const matchStr = match[0];

    // Push preceding text if any
    if (matchIndex > 0) {
      tokens.push({ type: 'text', content: remaining.slice(0, matchIndex) });
    }

    if (matchStr.startsWith('$$') && matchStr.endsWith('$$')) {
      tokens.push({ type: 'block-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('\\[') && matchStr.endsWith('\\]')) {
      tokens.push({ type: 'block-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('\\(') && matchStr.endsWith('\\)')) {
      tokens.push({ type: 'inline-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('$') && matchStr.endsWith('$')) {
      tokens.push({ type: 'inline-math', content: matchStr.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', content: matchStr });
    }

    remaining = remaining.slice(matchIndex + matchStr.length);
  }

  return tokens;
}

/**
 * Renders inline text with math and inline formatting (bold, italic, code)
 */
function renderInlineWithMath(text: string, keyPrefix: string = ''): React.ReactNode[] {
  const mathTokens = tokenizeMath(text);
  const elements: React.ReactNode[] = [];

  mathTokens.forEach((token, tIdx) => {
    const key = `${keyPrefix}-t-${tIdx}`;
    if (token.type === 'block-math') {
      elements.push(<KaTeXMath key={key} tex={token.content} displayMode={true} />);
    } else if (token.type === 'inline-math') {
      elements.push(<KaTeXMath key={key} tex={token.content} displayMode={false} />);
    } else {
      // Parse markdown inline features: bold, italic, code, links
      elements.push(...parseInlineMarkdown(token.content, key));
    }
  });

  return elements;
}

/**
 * Parses inline markdown: bold (**text**), italic (*text*), code (`code`)
 */
function parseInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  // Tokenize bold, code, italic
  const inlineRegex = /(\*\*.*?\*\*|`.*?`|\*.*?\*|__.*?__|_.*?_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let subIndex = 0;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result.push(
        <React.Fragment key={`${keyPrefix}-txt-${subIndex++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }

    const matched = match[0];
    if (matched.startsWith('`') && matched.endsWith('`')) {
      result.push(
        <code
          key={`${keyPrefix}-code-${subIndex++}`}
          className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700/60"
        >
          {matched.slice(1, -1)}
        </code>
      );
    } else if (
      (matched.startsWith('**') && matched.endsWith('**')) ||
      (matched.startsWith('__') && matched.endsWith('__'))
    ) {
      result.push(
        <strong key={`${keyPrefix}-b-${subIndex++}`} className="font-bold text-white">
          {matched.slice(2, -2)}
        </strong>
      );
    } else if (
      (matched.startsWith('*') && matched.endsWith('*')) ||
      (matched.startsWith('_') && matched.endsWith('_'))
    ) {
      result.push(
        <em key={`${keyPrefix}-i-${subIndex++}`} className="italic text-slate-200">
          {matched.slice(1, -1)}
        </em>
      );
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key={`${keyPrefix}-end-${subIndex++}`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return result;
}

/**
 * Main parser: handles blocks (headings, lists, tables, blockquotes, code blocks, math blocks)
 */
function renderMarkdownWithMath(content: string, inlineOnly: boolean): React.ReactNode {
  if (inlineOnly) {
    return <>{renderInlineWithMath(content, 'inline')}</>;
  }

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Empty lines
    if (!trimmed) {
      i++;
      continue;
    }

    // 2. Multiline code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      elements.push(
        <div key={`code-block-${i}`} className="my-3 rounded-2xl bg-slate-950 border border-slate-800 p-4 overflow-x-auto shadow-md">
          {lang && (
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2 border-b border-slate-800 pb-1">
              {lang}
            </div>
          )}
          <pre className="font-mono text-xs text-indigo-300 leading-relaxed">
            {codeLines.join('\n')}
          </pre>
        </div>
      );
      continue;
    }

    // 3. Multiline display math block ($$...$$ or \[...\])
    if (trimmed === '$$' || trimmed === '\\[') {
      const closing = trimmed === '$$' ? '$$' : '\\]';
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== closing) {
        mathLines.push(lines[i]);
        i++;
      }
      i++; // skip closing
      elements.push(
        <KaTeXMath key={`katex-multiline-${i}`} tex={mathLines.join('\n')} displayMode={true} />
      );
      continue;
    }

    // Single-line block math ($$tex$$ or \[tex\])
    if (
      (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) ||
      (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4)
    ) {
      const tex = trimmed.startsWith('$$') ? trimmed.slice(2, -2) : trimmed.slice(2, -2);
      elements.push(<KaTeXMath key={`katex-block-${i}`} tex={tex} displayMode={true} />);
      i++;
      continue;
    }

    // 4. Markdown Table (| header | header |)
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && lines[i + 1]?.includes('---')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      elements.push(renderTable(tableLines, `tbl-${i}`));
      continue;
    }

    // 5. Headings
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-xl sm:text-2xl font-black text-white mt-4 mb-2 pb-1.5 border-b border-slate-800 flex items-center gap-2">
          {renderInlineWithMath(trimmed.slice(2), `h1-${i}`)}
        </h1>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-lg sm:text-xl font-extrabold text-white mt-3.5 mb-2 text-indigo-200">
          {renderInlineWithMath(trimmed.slice(3), `h2-${i}`)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-base font-bold text-white mt-3 mb-1.5 flex items-center gap-1.5 text-cyan-200">
          {renderInlineWithMath(trimmed.slice(4), `h3-${i}`)}
        </h3>
      );
      i++;
      continue;
    }

    // 6. Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="my-3 pl-4 border-l-2 border-indigo-500 bg-indigo-950/20 py-2 pr-3 rounded-r-xl text-xs sm:text-sm text-slate-300 italic"
        >
          {renderInlineWithMath(quoteLines.join(' '), `quote-${i}`)}
        </blockquote>
      );
      continue;
    }

    // 7. Bullet or Numbered Lists
    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const isNumbered = /^\d+\.\s+/.test(trimmed);
      const listItems: string[] = [];

      while (
        i < lines.length &&
        lines[i].trim() &&
        (/^[-*•]\s+/.test(lines[i].trim()) || /^\d+\.\s+/.test(lines[i].trim()))
      ) {
        const itemLine = lines[i].trim().replace(/^([-*•]|\d+\.)\s+/, '');
        listItems.push(itemLine);
        i++;
      }

      if (isNumbered) {
        elements.push(
          <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-5 list-decimal text-xs sm:text-sm text-slate-300">
            {listItems.map((item, idx) => (
              <li key={`ol-item-${idx}`} className="leading-relaxed">
                {renderInlineWithMath(item, `ol-item-${i}-${idx}`)}
              </li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-slate-300 marker:text-indigo-400">
            {listItems.map((item, idx) => (
              <li key={`ul-item-${idx}`} className="leading-relaxed">
                {renderInlineWithMath(item, `ul-item-${i}-${idx}`)}
              </li>
            ))}
          </ul>
        );
      }
      continue;
    }

    // 8. Normal paragraph
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('\\[') &&
      !lines[i].trim().startsWith('> ') &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }

    elements.push(
      <p key={`p-${i}`} className="my-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
        {renderInlineWithMath(pLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <>{elements}</>;
}

/**
 * Helper to render markdown tables
 */
function renderTable(tableLines: string[], key: string): React.ReactNode {
  if (tableLines.length < 2) return null;

  const parseRow = (line: string) =>
    line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());

  const headers = parseRow(tableLines[0]);
  const rows = tableLines.slice(2).map(parseRow);

  return (
    <div key={key} className="my-3 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70 shadow-md">
      <table className="w-full text-left text-xs text-slate-300 divide-y divide-slate-800">
        <thead className="bg-slate-900/90 text-white font-bold">
          <tr>
            {headers.map((h, idx) => (
              <th key={`th-${idx}`} className="px-3.5 py-2.5">
                {renderInlineWithMath(h, `th-${idx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {rows.map((row, rIdx) => (
            <tr key={`tr-${rIdx}`} className="hover:bg-slate-900/40 transition-colors">
              {row.map((cell, cIdx) => (
                <td key={`td-${rIdx}-${cIdx}`} className="px-3.5 py-2">
                  {renderInlineWithMath(cell, `td-${rIdx}-${cIdx}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
