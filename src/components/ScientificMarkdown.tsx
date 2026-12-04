import React, { useMemo } from 'react';
import katex from 'katex';

interface ScientificMarkdownProps {
  content: string;
  className?: string;
  inlineOnly?: boolean;
}

export const ScientificMarkdown: React.FC<ScientificMarkdownProps> = ({
  content,
  className = '',
  inlineOnly = false,
}) => {
  const renderedContent = useMemo(() => {
    if (!content) return null;
    return renderMarkdownWithMath(content, inlineOnly);
  }, [content, inlineOnly]);

  if (inlineOnly) {
    return <span className={`scientific-markdown ${className}`}>{renderedContent}</span>;
  }

  return <div className={`scientific-markdown ${className}`}>{renderedContent}</div>;
};

export const KaTeXMath: React.FC<{ tex: string; displayMode?: boolean }> = ({ tex, displayMode = false }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex.trim(), {
        displayMode,
        throwOnError: false,
        errorColor: '#ef4444',
        trust: false,
        maxExpand: 1000,
        maxSize: 10,
        strict: 'ignore',
      });
    } catch {
      return null;
    }
  }, [tex, displayMode]);

  if (!html) {
    return (
      <span className="font-mono text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/40 px-1.5 py-0.5 rounded text-xs">
        {displayMode ? `$$${tex}$$` : `$${tex}$`}
      </span>
    );
  }

  if (displayMode) {
    return (
      <span
        className="block my-3 py-2.5 px-3 overflow-x-auto text-center rounded-lg bg-[#EAEFF5] dark:bg-[#101827] border border-[#D8E0EB] dark:border-[#283852] text-[#0F172A] dark:text-[#F1F5F9]"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className="inline-block px-1 align-baseline text-[#1D4ED8] dark:text-[#93C5FD]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

function tokenizeMath(text: string): Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> {
  const tokens: Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> = [];
  let remaining = text;
  const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\$|\w)\$(?!\s|\$|\d+(?:[.,]\d+)?\b)(?:\\\$|[^$\n])+?(?<!\s|\$)\$)/;

  while (remaining.length > 0) {
    const match = remaining.match(mathRegex);
    if (!match || match.index === undefined) {
      tokens.push({ type: 'text', content: remaining });
      break;
    }

    const matchIndex = match.index;
    const matchStr = match[0];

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
      elements.push(...parseInlineMarkdown(token.content, key));
    }
  });

  return elements;
}

function parseInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const result: React.ReactNode[] = [];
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
          className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#EAEFF5] dark:bg-[#101827] text-[#3B6FD8] dark:text-[#93C5FD] border border-[#D8E0EB] dark:border-[#283852]"
        >
          {matched.slice(1, -1)}
        </code>
      );
    } else if (
      (matched.startsWith('**') && matched.endsWith('**')) ||
      (matched.startsWith('__') && matched.endsWith('__'))
    ) {
      result.push(
        <strong key={`${keyPrefix}-b-${subIndex++}`} className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {matched.slice(2, -2)}
        </strong>
      );
    } else if (
      (matched.startsWith('*') && matched.endsWith('*')) ||
      (matched.startsWith('_') && matched.endsWith('_'))
    ) {
      result.push(
        <em key={`${keyPrefix}-i-${subIndex++}`} className="italic text-[#334155] dark:text-[#CBD5E1]">
          {matched.slice(1, -1)}
        </em>
      );
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key={`${keyPrefix}-end-${subIndex}`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return result;
}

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

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <div key={`code-block-${i}`} className="my-3 rounded-lg bg-[#EAEFF5] dark:bg-[#101827] border border-[#D8E0EB] dark:border-[#283852] p-3.5 overflow-x-auto">
          {lang && (
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-2 border-b border-[#D8E0EB] dark:border-[#283852] pb-1">
              {lang}
            </div>
          )}
          <pre className="font-mono text-xs text-[#0F172A] dark:text-[#CBD5E1] leading-relaxed">
            {codeLines.join('\n')}
          </pre>
        </div>
      );
      continue;
    }

    if (trimmed === '$$' || trimmed === '\\[') {
      const closing = trimmed === '$$' ? '$$' : '\\]';
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== closing) {
        mathLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <KaTeXMath key={`katex-multiline-${i}`} tex={mathLines.join('\n')} displayMode={true} />
      );
      continue;
    }

    if (
      (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) ||
      (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4)
    ) {
      const tex = trimmed.slice(2, -2);
      elements.push(<KaTeXMath key={`katex-block-${i}`} tex={tex} displayMode={true} />);
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && lines[i + 1]?.includes('---')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      elements.push(renderTable(tableLines, `tbl-${i}`));
      continue;
    }

    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-4 mb-2 pb-1.5 border-b border-[#D8E0EB] dark:border-[#283852]">
          {renderInlineWithMath(trimmed.slice(2), `h1-${i}`)}
        </h1>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-3.5 mb-1.5">
          {renderInlineWithMath(trimmed.slice(3), `h2-${i}`)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-sm sm:text-base font-semibold text-[#3B6FD8] dark:text-[#5B8DEF] mt-3 mb-1">
          {renderInlineWithMath(trimmed.slice(4), `h3-${i}`)}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="my-3 px-4 py-2.5 rounded-lg border border-[#D8E0EB] dark:border-[#283852] bg-[#EAEFF5]/60 dark:bg-[#101827]/70 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] italic"
        >
          {renderInlineWithMath(quoteLines.join(' '), `quote-${i}`)}
        </blockquote>
      );
      continue;
    }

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
          <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-5 list-decimal text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
            {listItems.map((item, idx) => (
              <li key={`ol-item-${idx}`} className="leading-relaxed">
                {renderInlineWithMath(item, `ol-item-${i}-${idx}`)}
              </li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] marker:text-[#5B8DEF]">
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
      <p key={`p-${i}`} className="my-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#CBD5E1] leading-relaxed">
        {renderInlineWithMath(pLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <>{elements}</>;
}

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
    <div key={key} className="my-3 overflow-x-auto rounded-lg border border-[#D8E0EB] dark:border-[#283852] bg-[#FFFFFF] dark:bg-[#101827]">
      <table className="w-full text-left text-xs text-[#334155] dark:text-[#CBD5E1] divide-y divide-[#D8E0EB] dark:divide-[#283852]">
        <thead className="bg-[#EAEFF5] dark:bg-[#182438] text-[#0F172A] dark:text-[#F1F5F9] font-semibold">
          <tr>
            {headers.map((h, idx) => (
              <th key={`th-${idx}`} className="px-3.5 py-2.5">
                {renderInlineWithMath(h, `th-${idx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D8E0EB] dark:divide-[#283852]">
          {rows.map((row, rIdx) => (
            <tr key={`tr-${rIdx}`} className="hover:bg-[#F5F7FA] dark:hover:bg-[#1E2C45]/50 transition-colors">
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
