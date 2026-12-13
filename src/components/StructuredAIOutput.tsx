import React from 'react';

interface StructuredAIOutputProps {
  content: string;
  isStreaming?: boolean;
}

type ParsedBlock =
  | { type: 'heading'; text: string }
  | { type: 'bullets'; items: Array<{ label?: string; text: string }> }
  | { type: 'paragraph'; label?: string; text: string };

/**
 * Strips raw markdown clutter (###, **, *, backticks, horizontal rules)
 * and turns inline bold spans into safe React nodes with zero raw HTML injection.
 */
function cleanRawSymbols(line: string): string {
  return line
    .replace(/^#{1,6}\s*/g, '')
    .replace(/^>\s*/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/#{2,}/g, '')
    .trim();
}

function splitLabelAndValue(raw: string): { label?: string; text: string } {
  const cleaned = cleanRawSymbols(raw);
  // Match concise "Label: Description" patterns (label <= 44 chars, no sentence punctuation)
  const match = cleaned.match(/^([A-Za-z0-9][A-Za-z0-9\s/&()-]{1,42}):\s+(.+)$/);
  if (match) {
    return { label: match[1].trim(), text: match[2].trim() };
  }
  return { text: cleaned };
}

function parseStructuredText(content: string): ParsedBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ParsedBlock[] = [];
  let currentBullets: Array<{ label?: string; text: string }> = [];

  const flushBullets = () => {
    if (currentBullets.length > 0) {
      blocks.push({ type: 'bullets', items: currentBullets });
      currentBullets = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Skip empty lines or raw markdown horizontal rules (---, ***, ___)
    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) {
      flushBullets();
      continue;
    }

    // Detect explicit markdown headings (### Title), ALL-CAPS short headers, or standalone "Title:" headers
    const isHashHeading = /^#{1,6}\s+/.test(trimmed);
    const isNumberedHeading =
      /^(?:\d{1,2}\.|Section\s+\d+:?)\s+[A-Z]/.test(trimmed) &&
      trimmed.length <= 75 &&
      !trimmed.endsWith('.');
    const isStandaloneBoldHeading =
      /^\*\*[^*]{3,65}\*\*:?$/.test(trimmed) ||
      (/^[A-Z][A-Za-z0-9\s&/()-]{2,45}:$/.test(trimmed) && !trimmed.includes('.'));

    if (isHashHeading || isNumberedHeading || isStandaloneBoldHeading) {
      flushBullets();
      const headingText = cleanRawSymbols(trimmed).replace(/:$/, '').trim();
      if (headingText) {
        blocks.push({ type: 'heading', text: headingText });
      }
      continue;
    }

    // Detect bullets (-, *, •, or numbered list items with prose)
    const bulletMatch = trimmed.match(/^(?:[-*•▪▸]|(?:\d{1,2}[.)]))\s+(.+)$/);
    if (bulletMatch) {
      const parsedItem = splitLabelAndValue(bulletMatch[1]);
      if (parsedItem.text) {
        currentBullets.push(parsedItem);
      }
      continue;
    }

    // Regular paragraph (also checks if it's a clean "Label: value" row)
    flushBullets();
    const parsedPara = splitLabelAndValue(trimmed);
    if (parsedPara.text) {
      blocks.push({
        type: 'paragraph',
        label: parsedPara.label,
        text: parsedPara.text,
      });
    }
  }

  flushBullets();
  return blocks;
}

export default function StructuredAIOutput({
  content,
  isStreaming = false,
}: StructuredAIOutputProps) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-[#4D5361]">
        {isStreaming ? 'Preparing a clear, structured summary…' : ''}
      </p>
    );
  }

  const blocks = parseStructuredText(content);

  return (
    <div className="space-y-3.5 text-[14px] leading-[1.65] text-[#111318]">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={index}
              className={`font-display text-[15px] font-bold text-[#0F5132] tracking-tight ${
                index > 0 ? 'pt-3 border-t border-[#DCDAD0]' : ''
              }`}
            >
              {block.text}
            </h4>
          );
        }

        if (block.type === 'bullets') {
          return (
            <ul key={index} className="space-y-2 pl-1">
              {block.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[#2A3247]">
                  <span
                    aria-hidden="true"
                    className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0F5132] shrink-0"
                  />
                  <span className="leading-relaxed">
                    {item.label ? (
                      <>
                        <strong className="font-semibold text-[#111318]">{item.label}: </strong>
                        {item.text}
                      </>
                    ) : (
                      item.text
                    )}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-[#2A3247] leading-relaxed">
            {block.label ? (
              <>
                <strong className="font-semibold text-[#111318]">{block.label}: </strong>
                {block.text}
              </>
            ) : (
              block.text
            )}
          </p>
        );
      })}
    </div>
  );
}
