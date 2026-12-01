import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { AlertTriangle } from 'lucide-react';

mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  themeVariables: {
    primaryColor: '#FAF7EF',
    primaryTextColor: '#2B2B28',
    primaryBorderColor: '#405D48',
    lineColor: '#8B7561',
    secondaryColor: '#FFFDF8',
    tertiaryColor: '#A8B99A',
    fontFamily: 'Inter, system-ui, sans-serif',
  },
});

interface MermaidDiagramProps {
  code: string;
  title?: string;
}

export function MermaidDiagram({ code, title }: MermaidDiagramProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSvg(null);
    setError(null);

    async function renderDiagram() {
      try {
        const result = await mermaid.render(`lore_mermaid_${uniqueId}`, code);
        if (!cancelled) {
          setSvg(result.svg);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render diagram');
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [code, uniqueId]);

  return (
    <figure className="my-7 rounded-lg border border-warm-border bg-card-white p-4 sm:p-5 shadow-card">
      {title && (
        <figcaption className="font-label text-xs uppercase tracking-wider text-soft-brown mb-3">
          Architecture Diagram · {title}
        </figcaption>
      )}

      {error ? (
        <div className="rounded border border-cranberry/30 bg-cranberry/5 p-4 text-sm text-ink space-y-2">
          <div className="flex items-center gap-2 text-cranberry font-label text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            <span>Diagram Preview Unavailable</span>
          </div>
          <pre className="text-xs font-mono text-secondary-text overflow-x-auto whitespace-pre-wrap">
            {code}
          </pre>
        </div>
      ) : svg ? (
        <div
          className="overflow-x-auto flex justify-center [&>svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="h-32 flex items-center justify-center text-xs font-label text-secondary-text">
          Rendering diagram...
        </div>
      )}
    </figure>
  );
}
