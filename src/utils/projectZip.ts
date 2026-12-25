export type ZipLocale = 'ru' | 'mn' | 'en';

function pickZipLocale(lang: ZipLocale, ru: string, mn: string, en: string): string {
  if (lang === 'mn') return mn;
  if (lang === 'en') return en;
  return ru;
}

export interface ProjectFile {
  path: string;
  language: string;
  content: string;
}

export interface ProjectAuditReport {
  fileCount: number;
  totalLines: number;
  warnings: string[];
  clean: boolean;
}

function normalizePath(rawPath: string): string {
  return rawPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\.\.\//g, '')
    .replace(/^\.\//, '')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parseCodeFenceInfo(rawInfo: string): { lang: string; filePath: string | null } {
  const info = rawInfo.trim();
  if (!info) return { lang: '', filePath: null };

  // Pattern 1: ```tsx file="src/App.tsx" or file='src/App.tsx' or file=src/App.tsx
  const fileAttrMatch = info.match(/file\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s]+))/i);
  if (fileAttrMatch) {
    const filePath = (fileAttrMatch[1] || fileAttrMatch[2] || fileAttrMatch[3] || '').trim();
    const lang = info.slice(0, fileAttrMatch.index).trim().split(/\s+/)[0] || '';
    return { lang, filePath: filePath || null };
  }

  // Pattern 2: ```ts:src/server.ts
  const colonMatch = info.match(/^([a-zA-Z0-9_+-]+):([^\s]+\.[a-zA-Z0-9]+)$/);
  if (colonMatch) {
    return { lang: colonMatch[1], filePath: colonMatch[2] };
  }

  // Pattern 3: ```src/utils/helper.ts
  if (/^[a-zA-Z0-9_./-]+\.[a-zA-Z0-9]{1,8}$/.test(info) && info.includes('.')) {
    const ext = info.split('.').pop() || '';
    return { lang: ext, filePath: info };
  }

  const lang = info.split(/\s+/)[0] || '';
  return { lang, filePath: null };
}

/**
 * Extracts named multi-file code blocks from Markdown responses.
 * Deduplicates by normalized path (latest version wins for patch/follow-up replies).
 */
export function extractProjectFilesFromMarkdown(markdown: string): ProjectFile[] {
  const lines = String(markdown || '').split('\n');
  const fileMap = new Map<string, ProjectFile>();
  let idx = 0;

  while (idx < lines.length) {
    const trimmed = lines[idx].trim();
    if (trimmed.startsWith('```')) {
      const parsed = parseCodeFenceInfo(trimmed.slice(3));
      const codeLines: string[] = [];
      idx++;
      while (idx < lines.length && !lines[idx].trim().startsWith('```')) {
        codeLines.push(lines[idx]);
        idx++;
      }
      idx++;

      let filePath = parsed.filePath;
      if (!filePath && codeLines.length > 0) {
        const firstLine = codeLines[0].trim();
        const commentPathMatch = firstLine.match(
          /^(?:\/\/|#|<!--|\/\*)\s*(?:file\s*:\s*)?([a-zA-Z0-9_./-]+\.[a-zA-Z0-9]{1,8})\s*(?:-->|\*\/)?$/i
        );
        if (commentPathMatch?.[1]) {
          filePath = commentPathMatch[1];
        }
      }

      if (filePath) {
        const cleanPath = normalizePath(filePath);
        if (cleanPath) {
          fileMap.set(cleanPath, {
            path: cleanPath,
            language: parsed.lang || cleanPath.split('.').pop() || 'text',
            content: codeLines.join('\n'),
          });
        }
      }
      continue;
    }
    idx++;
  }

  return Array.from(fileMap.values());
}

function checkBalancedCodeDelimiters(code: string, lang: ZipLocale = 'ru'): { ok: boolean; reason?: string } {
  const stack: Array<{ ch: string; line: number }> = [];
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let line = 1;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === '\n') {
      line += 1;
      inLineComment = false;
      continue;
    }
    if (inLineComment) continue;
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') {
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') {
        i++;
      } else if (ch === '`') {
        inTemplate = false;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === '{' || ch === '(' || ch === '[') {
      stack.push({ ch, line });
    } else if (ch === '}' || ch === ')' || ch === ']') {
      const expected = ch === '}' ? '{' : ch === ')' ? '(' : '[';
      const top = stack.pop();
      if (!top || top.ch !== expected) {
        return {
          ok: false,
          reason: pickZipLocale(
            lang,
            `Несогласованная скобка '${ch}' на строке ${line}`,
            `${line}-р мөрөнд '${ch}' хаалт таарахгүй байна`,
            `Mismatched bracket '${ch}' at line ${line}`
          ),
        };
      }
    }
  }

  if (inBlockComment) {
    return {
      ok: false,
      reason: pickZipLocale(
        lang,
        'Незакрытый комментарий /* ... */',
        'Хаагдаагүй /* ... */ тайлбар байна',
        'Unclosed /* ... */ comment'
      ),
    };
  }
  if (inSingle || inDouble || inTemplate) {
    return {
      ok: false,
      reason: pickZipLocale(
        lang,
        'Незакрытая строковая кавычка',
        'Хаагдаагүй тэмдэгт мөрийн хашилт байна',
        'Unclosed string literal quote'
      ),
    };
  }
  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return {
      ok: false,
      reason: pickZipLocale(
        lang,
        `Незакрытая скобка '${unclosed.ch}' (строка ${unclosed.line})`,
        `Хаагдаагүй '${unclosed.ch}' хаалт (${unclosed.line}-р мөр)`,
        `Unclosed bracket '${unclosed.ch}' (line ${unclosed.line})`
      ),
    };
  }
  return { ok: true };
}

function resolveRelativeImportPath(fromPath: string, importSpec: string): string {
  const fromParts = normalizePath(fromPath).split('/');
  fromParts.pop(); // remove filename
  const relParts = importSpec.replace(/\\/g, '/').split('/');
  for (const seg of relParts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      fromParts.pop();
    } else {
      fromParts.push(seg);
    }
  }
  return fromParts.join('/').toLowerCase();
}

/**
 * Runs a deterministic, CSP-safe static quality check on generated project files
 * to spot placeholder stubs, syntax/JSON errors, broken links/imports, and unsafe DOM sinks.
 */
export function auditProjectFiles(files: ProjectFile[], lang: ZipLocale = 'ru'): ProjectAuditReport {
  const warnings: string[] = [];
  let totalLines = 0;
  const knownPaths = new Set(files.map((f) => normalizePath(f.path).toLowerCase()));

  for (const file of files) {
    const content = file.content || '';
    const normPath = normalizePath(file.path).toLowerCase();
    totalLines += content.split('\n').length;

    if (/(?:\/\/\s*TODO\b|\/\/\s*FIXME\b|\/\/\s*остальной\s+код|\.\.\.\s*existing\s+code|NotImplementedError)/i.test(content)) {
      warnings.push(
        pickZipLocale(
          lang,
          `В ${file.path} обнаружен незавершённый фрагмент (TODO/заглушка)`,
          `${file.path} файлд дуусаагүй хэсэг (TODO/орлуулагч) илэрлээ`,
          `Incomplete placeholder or TODO found in ${file.path}`
        )
      );
    }

    if (normPath.endsWith('.json')) {
      try {
        JSON.parse(content);
      } catch (err: any) {
        warnings.push(
          pickZipLocale(
            lang,
            `Ошибка JSON в ${file.path}: ${err?.message || 'невалидный синтаксис'}`,
            `${file.path} дотор JSON алдаа: ${err?.message || 'буруу синтакс'}`,
            `JSON error in ${file.path}: ${err?.message || 'invalid syntax'}`
          )
        );
      }
    } else if (/\.(?:js|mjs|cjs|ts|tsx|jsx|css)$/i.test(normPath)) {
      const bal = checkBalancedCodeDelimiters(content, lang);
      if (!bal.ok && bal.reason) {
        warnings.push(
          pickZipLocale(
            lang,
            `В ${file.path}: ${bal.reason}`,
            `${file.path} файлд: ${bal.reason}`,
            `In ${file.path}: ${bal.reason}`
          )
        );
      }
    } else if (/\.(?:html|htm)$/i.test(normPath)) {
      const scriptOpenCount = (content.match(/<script\b[^>]*>/gi) || []).length;
      const scriptCloseCount = (content.match(/<\/script>/gi) || []).length;
      if (scriptOpenCount > scriptCloseCount) {
        warnings.push(
          pickZipLocale(
            lang,
            `В ${file.path} обнаружен незакрытый тег <script>`,
            `${file.path} файлд хаагдаагүй <script> таг илэрлээ`,
            `Unclosed <script> tag detected in ${file.path}`
          )
        );
      }
      if (/<html\b/i.test(content) && !/<\/html>/i.test(content)) {
        warnings.push(
          pickZipLocale(
            lang,
            `В ${file.path} отсутствует закрывающий тег </html> (документ оборван)`,
            `${file.path} файлд </html> хаах таг дутуу байна (баримт тасарсан)`,
            `Missing closing </html> tag in ${file.path} (truncated HTML document)`
          )
        );
      }
      const inlineScripts = [...content.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
      inlineScripts.forEach((scriptMatch, idx) => {
        const scriptBody = scriptMatch[1] || '';
        if (!scriptBody.trim()) return;
        const bal = checkBalancedCodeDelimiters(scriptBody, lang);
        if (!bal.ok && bal.reason) {
          warnings.push(
            pickZipLocale(
              lang,
              `В ${file.path} (inline-script #${idx + 1}): ${bal.reason}`,
              `${file.path} дотор (inline-script #${idx + 1}): ${bal.reason}`,
              `In ${file.path} (inline-script #${idx + 1}): ${bal.reason}`
            )
          );
        }
      });
    }

    if (/\.(?:js|mjs|ts|tsx|jsx|html)$/i.test(normPath)) {
      if (/\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(/i.test(content)) {
        warnings.push(
          pickZipLocale(
            lang,
            `В ${file.path} используется небезопасный вызов (eval / new Function / document.write)`,
            `${file.path} файлд аюултай дуудалт ашиглагдсан байна (eval / new Function / document.write)`,
            `Unsafe call used in ${file.path} (eval / new Function / document.write)`
          )
        );
      }
    }

    if (/\.(?:js|mjs|ts|tsx|jsx)$/i.test(normPath)) {
      const relImports = [...content.matchAll(/import\s+(?:[\s\S]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/g)];
      for (const m of relImports) {
        const spec = m[1];
        if (/\.(?:css|scss|sass|svg|png|jpg|json)$/i.test(spec)) {
          const resolvedAsset = resolveRelativeImportPath(file.path, spec);
          if (!knownPaths.has(resolvedAsset)) {
            warnings.push(
              pickZipLocale(
                lang,
                `В ${file.path} импортирован отсутствующий ресурс: ${spec}`,
                `${file.path} файлд байхгүй нөөц импортолсон байна: ${spec}`,
                `Missing asset imported in ${file.path}: ${spec}`
              )
            );
          }
          continue;
        }
        const base = resolveRelativeImportPath(file.path, spec);
        const candidates = [
          base,
          `${base}.js`,
          `${base}.mjs`,
          `${base}.ts`,
          `${base}.tsx`,
          `${base}.jsx`,
          `${base}/index.js`,
          `${base}/index.ts`,
          `${base}/index.tsx`,
        ];
        if (!candidates.some((c) => knownPaths.has(c))) {
          warnings.push(
            pickZipLocale(
              lang,
              `В ${file.path} импортирован отсутствующий модуль: ${spec}`,
              `${file.path} файлд байхгүй модуль импортолсон байна: ${spec}`,
              `Missing module imported in ${file.path}: ${spec}`
            )
          );
        }
      }
    }
  }

  const htmlFile =
    files.find((f) => normalizePath(f.path).toLowerCase() === 'index.html') ||
    files.find((f) => normalizePath(f.path).toLowerCase().endsWith('.html'));

  if (htmlFile) {
    const localRefMatches = [
      ...htmlFile.content.matchAll(/<link[^>]*href=["']([^"']+\.css)["'][^>]*>/gi),
      ...htmlFile.content.matchAll(/<script[^>]*src=["']([^"']+\.(?:js|mjs))["'][^>]*>/gi),
    ];
    for (const match of localRefMatches) {
      const ref = match[1];
      if (!ref || /^https?:\/\//i.test(ref) || ref.startsWith('//')) continue;
      const cleanRef = normalizePath(ref).toLowerCase();
      if (!knownPaths.has(cleanRef)) {
        const baseName = cleanRef.split('/').pop() || '';
        const hasByBase = Array.from(knownPaths).some((p) => p.endsWith(`/${baseName}`) || p === baseName);
        if (!hasByBase) {
          warnings.push(
            pickZipLocale(
              lang,
              `В ${htmlFile.path} подключён отсутствующий файл: ${ref}`,
              `${htmlFile.path} файлд байхгүй файл холбосон байна: ${ref}`,
              `Missing file referenced in ${htmlFile.path}: ${ref}`
            )
          );
        }
      }
    }
  }

  return {
    fileCount: files.length,
    totalLines,
    warnings,
    clean: warnings.length === 0,
  };
}

export function buildPreviewErrorBridgeScript(previewId: string, lang: ZipLocale = 'ru'): string {
  const safeId = previewId.replace(/[^a-zA-Z0-9_-]/g, '');
  const lineLabel = pickZipLocale(lang, 'строка', 'мөр', 'line');
  const runtimeErrLabel = pickZipLocale(lang, 'Ошибка выполнения', 'Ажиллах үеийн алдаа', 'Runtime error');
  const rejectionLabel = pickZipLocale(lang, 'Необработанное отклонение Promise', 'Баригдаагүй Promise алдаа', 'Unhandled promise rejection');
  const unknownEventLabel = pickZipLocale(lang, 'Неизвестное событие', 'Тодорхойгүй үйлдэл', 'Unknown event');
  return `<script data-archi-bridge="true">(function(){var id="${safeId}";function fmt(a){if(typeof a==="string")return a;if(a&&a.message)return a.message;try{return JSON.stringify(a);}catch(e){return String(a);}}function send(kind,msg){try{window.parent&&window.parent.postMessage({type:"archi-preview-runtime",previewId:id,kind:kind,message:String(msg||${JSON.stringify(unknownEventLabel)}).slice(0,500)},"*");}catch(e){}}window.addEventListener("error",function(ev){send("error",(ev&&ev.message?ev.message:${JSON.stringify(runtimeErrLabel)})+(ev&&ev.lineno?" (${lineLabel} "+ev.lineno+")":""));});window.addEventListener("unhandledrejection",function(ev){var r=ev&&ev.reason;send("error",r&&r.message?r.message:String(r||${JSON.stringify(rejectionLabel)}));});["error","warn","log"].forEach(function(level){var orig=console[level];if(typeof orig!=="function")return;console[level]=function(){try{var args=Array.prototype.slice.call(arguments).map(fmt).join(" ");send(level==="error"?"console.error":level==="warn"?"console.warn":"console.log",args);}catch(e){}return orig.apply(console,arguments);};});})();</script>`;
}

export function injectPreviewErrorBridge(html: string, previewId?: string, lang: ZipLocale = 'ru'): string {
  if (!previewId) return html;
  const bridge = buildPreviewErrorBridgeScript(previewId, lang);
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (m) => `${m}\n${bridge}`);
  }
  return `${bridge}\n${html}`;
}

function stripRelativeEsModuleSyntax(code: string): string {
  return code
    .replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]\.{1,2}\/[^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
}

/**
 * Bundles multi-file HTML + CSS + JS projects into a single runnable HTML document
 * for live iframe preview or standalone HTML export.
 */
export function buildLivePreviewFromProjectFiles(
  files: ProjectFile[],
  options?: { previewId?: string; lang?: ZipLocale }
): string | null {
  if (!files || files.length === 0) return null;

  const normalized = files.map((f) => ({
    ...f,
    path: normalizePath(f.path),
  }));

  const htmlFile =
    normalized.find((f) => f.path.toLowerCase() === 'index.html') ||
    normalized.find((f) => f.path.toLowerCase().endsWith('/index.html')) ||
    normalized.find((f) => f.path.toLowerCase().endsWith('.html'));

  if (!htmlFile) return null;

  // Do not attempt raw iframe preview for React/Vite TypeScript entry HTML that expects bundler transform
  const htmlLower = htmlFile.content.toLowerCase();
  const hasTypeScriptEntry =
    /src=["'][^"']*\.tsx?["']/i.test(htmlLower) &&
    normalized.some((f) => /\.tsx?$/i.test(f.path));
  if (hasTypeScriptEntry) {
    return null;
  }

  let html = htmlFile.content;
  const usedPaths = new Set<string>([htmlFile.path.toLowerCase()]);

  const cssFiles = normalized.filter((f) => f.path.toLowerCase().endsWith('.css'));
  for (const css of cssFiles) {
    const baseName = css.path.split('/').pop() || css.path;
    const linkPattern = new RegExp(
      `<link[^>]*href=["'](?:\\.?\\/)?(?:${escapeRegExp(css.path)}|${escapeRegExp(baseName)})["'][^>]*>`,
      'gi'
    );
    if (linkPattern.test(html)) {
      html = html.replace(linkPattern, `<style data-file="${css.path}">\n${css.content}\n</style>`);
      usedPaths.add(css.path.toLowerCase());
    }
  }

  const remainingCss = cssFiles.filter((f) => !usedPaths.has(f.path.toLowerCase()));
  if (remainingCss.length > 0) {
    const styleBlock = remainingCss
      .map((css) => `<style data-file="${css.path}">\n${css.content}\n</style>`)
      .join('\n');
    if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, `${styleBlock}\n</head>`);
    } else {
      html = `${styleBlock}\n${html}`;
    }
  }

  const jsFiles = normalized.filter(
    (f) =>
      /\.(?:js|mjs)$/i.test(f.path) &&
      !/^(?:server|backend|api)\//i.test(f.path) &&
      !/(?:vite|eslint|tailwind|postcss|jest|vitest)\.config\./i.test(f.path) &&
      !/\.(?:test|spec)\.(?:js|mjs)$/i.test(f.path)
  );

  for (const js of jsFiles) {
    const baseName = js.path.split('/').pop() || js.path;
    const processedJs = stripRelativeEsModuleSyntax(js.content).replace(/<\/script>/gi, '<\\/script>');
    const scriptPattern = new RegExp(
      `<script[^>]*src=["'](?:\\.?\\/)?(?:${escapeRegExp(js.path)}|${escapeRegExp(baseName)})["'][^>]*>\\s*<\\/script>`,
      'gi'
    );
    if (scriptPattern.test(html)) {
      html = html.replace(scriptPattern, `<script data-file="${js.path}">\n${processedJs}\n</script>`);
      usedPaths.add(js.path.toLowerCase());
    }
  }

  const remainingJs = jsFiles.filter((f) => !usedPaths.has(f.path.toLowerCase()));
  if (remainingJs.length > 0) {
    const scriptBlock = remainingJs
      .map((js) => {
        const processedJs = stripRelativeEsModuleSyntax(js.content).replace(/<\/script>/gi, '<\\/script>');
        return `<script data-file="${js.path}">\n${processedJs}\n</script>`;
      })
      .join('\n');
    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `${scriptBlock}\n</body>`);
    } else {
      html = `${html}\n${scriptBlock}`;
    }
  }

  return injectPreviewErrorBridge(html, options?.previewId, options?.lang ?? 'ru');
}

/**
 * Builds a clean standalone HTML file without bridge instrumentation for offline sharing.
 */
export function buildStandaloneHtmlBundle(files: ProjectFile[]): string | null {
  return buildLivePreviewFromProjectFiles(files);
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Generates a standard PKZIP (.zip) Blob using Store (method 0) and UTF-8 paths.
 */
export function createProjectZipBlob(files: ProjectFile[]): Blob {
  const encoder = new TextEncoder();
  const seen = new Set<string>();
  const cleanFiles: Array<{ nameBytes: Uint8Array; dataBytes: Uint8Array; crc: number }> = [];

  for (const file of files) {
    const cleanPath = normalizePath(file.path) || `file-${cleanFiles.length + 1}.txt`;
    if (seen.has(cleanPath)) continue;
    seen.add(cleanPath);

    const nameBytes = encoder.encode(cleanPath);
    const dataBytes = encoder.encode(file.content ?? '');
    cleanFiles.push({
      nameBytes,
      dataBytes,
      crc: crc32(dataBytes),
    });
  }

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of cleanFiles) {
    const { nameBytes, dataBytes, crc } = entry;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: Store (0)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, cleanFiles.length, true);
  ev.setUint16(10, cleanFiles.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map(
    (part) => part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength) as ArrayBuffer
  );

  return new Blob(blobParts, { type: 'application/zip' });
}
