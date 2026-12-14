import React from 'react';

export interface ArticleContentStyle {
  headingColor: string;
  bodyColor: string;
  quoteColor: string;
  fontSizePx: number;
}

export const DEFAULT_ARTICLE_STYLE: ArticleContentStyle = {
  headingColor: '#0F1B2E',
  bodyColor: '#334155',
  quoteColor: '#D9381E',
  fontSizePx: 17,
};

const STYLE_PREFIX = '<!--hk-style:';
const STYLE_SUFFIX = '-->';

export function parseBlogBody(raw: string): {
  style: ArticleContentStyle;
  content: string;
} {
  if (!raw) return { style: { ...DEFAULT_ARTICLE_STYLE }, content: '' };
  const trimmed = raw.trimStart();
  if (trimmed.startsWith(STYLE_PREFIX)) {
    const endIdx = trimmed.indexOf(STYLE_SUFFIX);
    if (endIdx > STYLE_PREFIX.length) {
      const jsonStr = trimmed.slice(STYLE_PREFIX.length, endIdx);
      const rest = trimmed.slice(endIdx + STYLE_SUFFIX.length).replace(/^\r?\n/, '');
      try {
        const parsed = JSON.parse(jsonStr) as Partial<ArticleContentStyle>;
        return {
          style: {
            headingColor: parsed.headingColor || DEFAULT_ARTICLE_STYLE.headingColor,
            bodyColor: parsed.bodyColor || DEFAULT_ARTICLE_STYLE.bodyColor,
            quoteColor: parsed.quoteColor || DEFAULT_ARTICLE_STYLE.quoteColor,
            fontSizePx:
              typeof parsed.fontSizePx === 'number' && parsed.fontSizePx >= 14 && parsed.fontSizePx <= 24
                ? parsed.fontSizePx
                : DEFAULT_ARTICLE_STYLE.fontSizePx,
          },
          content: rest,
        };
      } catch {
        // fall through to plain content
      }
    }
  }
  return { style: { ...DEFAULT_ARTICLE_STYLE }, content: raw };
}

export function serializeBlogBody(content: string, style: ArticleContentStyle): string {
  return `${STYLE_PREFIX}${JSON.stringify(style)}${STYLE_SUFFIX}\n${content}`;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Supports [color=#hex]text[/color], **bold**, and *italic*
  const tokenRegex = /(\[color=(#[0-9a-fA-F]{3,8})\]([\s\S]*?)\[\/color\]|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[2] && match[3] !== undefined) {
      nodes.push(
        <span key={`c-${keyIdx++}`} style={{ color: match[2], fontWeight: 600 }}>
          {match[3]}
        </span>,
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold">
          {match[4]}
        </strong>,
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {match[5]}
        </em>,
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export const BlogRichContent: React.FC<{
  rawBody: string;
  headingFontClass?: string;
}> = ({ rawBody, headingFontClass = 'font-serif' }) => {
  const { style, content } = parseBlogBody(rawBody);
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5" style={{ color: style.bodyColor, fontSize: `${style.fontSizePx}px` }}>
      {blocks.map((block, idx) => {
        if (block.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className={`pt-2 text-xl font-semibold sm:text-2xl ${headingFontClass}`}
              style={{ color: style.headingColor }}
            >
              {renderInlineFormatting(block.slice(4))}
            </h3>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className={`pt-3 text-2xl font-semibold sm:text-3xl ${headingFontClass}`}
              style={{ color: style.headingColor }}
            >
              {renderInlineFormatting(block.slice(3))}
            </h2>
          );
        }
        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-r-lg border-l-4 bg-slate-50/90 px-5 py-4 italic leading-relaxed"
              style={{ borderLeftColor: style.quoteColor }}
            >
              {renderInlineFormatting(block.replace(/^>\s*/gm, ''))}
            </blockquote>
          );
        }
        if (block.split('\n').every((line) => line.trim().startsWith('- '))) {
          const items = block
            .split('\n')
            .map((l) => l.trim().replace(/^- /, ''));
          return (
            <ul key={idx} className="space-y-2 pl-1">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-[1.75]">
                  <span
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: style.quoteColor }}
                  />
                  <span>{renderInlineFormatting(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="leading-[1.85]">
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
};
