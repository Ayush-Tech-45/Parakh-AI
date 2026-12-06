import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  title?: string;
  language?: string;
  code: string;
  maxHeightClass?: string;
}

export function CodeBlock({
  title,
  language,
  code,
  maxHeightClass = 'max-h-[420px]',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div className="border border-[#E7EAF0] rounded-lg overflow-hidden bg-[#17202A] text-[#F1F5F9]">
      {(title || language) && (
        <div className="flex items-center justify-between px-4 py-2 bg-[#1E293B] border-b border-[#2D3A4F]">
          <div className="flex items-center gap-2 text-xs text-[#CBD5E1] font-mono truncate">
            {title && <span className="font-medium text-white truncate">{title}</span>}
            {title && language && <span aria-hidden="true">·</span>}
            {language && <span className="text-[#94A3B8]">{language}</span>}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs text-[#CBD5E1] hover:text-white px-2 py-1 rounded transition-colors whitespace-nowrap shrink-0"
            aria-label={`Copy ${title ?? 'code'}`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15956B]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <pre
        className={`p-4 text-[13px] leading-relaxed font-mono overflow-auto ${maxHeightClass}`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
