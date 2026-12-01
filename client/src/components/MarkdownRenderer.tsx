import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';

interface MarkdownRendererProps {
  markdown: string;
}

export function MarkdownRenderer({ markdown }: MarkdownRendererProps) {
  return (
    <div className="space-y-4 text-ink leading-relaxed text-[16px] sm:text-[17px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => (
            <h2 className="font-serif text-2xl font-semibold text-forest mt-8 mb-3 pt-2 border-t border-warm-border/60">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-serif text-xl font-semibold text-forest mt-6 mb-2">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-[1.75] text-ink/95">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-6 space-y-1.5 text-ink/95">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 space-y-1.5 text-ink/95">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-[1.7]">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-gold bg-card-white px-4 py-3 my-4 rounded-r text-soft-brown italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => {
            const safeHref =
              href && (href.startsWith('https://') || href.startsWith('http://'))
                ? href
                : undefined;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-forest underline decoration-gold decoration-2 underline-offset-2 hover:text-cranberry transition-colors"
              >
                {children}
              </a>
            );
          },
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            if (match || text.includes('\n')) {
              return <CodeBlock code={text} language={match?.[1] ?? 'text'} />;
            }
            return (
              <code className="px-1.5 py-0.5 rounded bg-[#EFE9DA] text-forest-dark font-mono text-[0.88em]">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-5 rounded-lg border border-warm-border">
              <table className="w-full text-sm text-left border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-parchment px-3.5 py-2.5 font-label text-xs uppercase tracking-wider text-forest border-b border-warm-border">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 border-b border-warm-border/60">{children}</td>
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
