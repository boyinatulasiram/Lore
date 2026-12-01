import { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { RiddleContent } from '../types/lore';
import { RiddleAttempt } from '../hooks/useReadingProgress';
import { CodeBlock } from './CodeBlock';
import { MarkdownRenderer } from './MarkdownRenderer';

interface DailyRiddleWidgetProps {
  slug: string;
  riddle: RiddleContent;
  savedAttempt?: RiddleAttempt;
  onAttempt: (slug: string, selectedOptionId: string, isCorrect: boolean) => void;
}

export function DailyRiddleWidget({
  slug,
  riddle,
  savedAttempt,
  onAttempt,
}: DailyRiddleWidgetProps) {
  const [selectedId, setSelectedId] = useState<string>(savedAttempt?.selectedOptionId ?? '');
  const [submitted, setSubmitted] = useState<boolean>(Boolean(savedAttempt));

  const isCorrect = submitted && selectedId === riddle.correctOptionId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSubmitted(true);
    onAttempt(slug, selectedId, selectedId === riddle.correctOptionId);
  };

  const handleReset = () => {
    setSelectedId('');
    setSubmitted(false);
  };

  return (
    <section
      aria-label="Interactive Daily Riddle"
      className="my-6 rounded-lg border border-warm-border bg-card-white p-5 sm:p-7 shadow-card"
    >
      <div className="flex items-center gap-2 text-forest font-label text-xs uppercase tracking-wider mb-3">
        <HelpCircle className="w-4 h-4 text-gold" />
        <span>Interactive Challenge</span>
      </div>

      <MarkdownRenderer markdown={riddle.promptMarkdown} />

      {riddle.codeSnippet && (
        <CodeBlock code={riddle.codeSnippet.code} language={riddle.codeSnippet.language} />
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-2.5">
        <fieldset disabled={submitted} className="space-y-2.5">
          <legend className="sr-only">Choose your answer</legend>
          {riddle.options.map((option) => {
            const isSelected = selectedId === option.id;
            const isAnswer = option.id === riddle.correctOptionId;

            let optionStyle =
              'border-warm-border bg-parchment/40 hover:border-sage hover:bg-parchment';
            if (submitted) {
              if (isAnswer) {
                optionStyle = 'border-forest bg-forest/10 text-forest-dark font-medium';
              } else if (isSelected && !isAnswer) {
                optionStyle = 'border-cranberry bg-cranberry/10 text-cranberry';
              } else {
                optionStyle = 'border-warm-border/60 bg-parchment/20 opacity-70';
              }
            } else if (isSelected) {
              optionStyle = 'border-forest bg-forest/5 ring-1 ring-forest';
            }

            return (
              <label
                key={option.id}
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${optionStyle}`}
              >
                <input
                  type="radio"
                  name={`riddle-${slug}`}
                  value={option.id}
                  checked={isSelected}
                  onChange={() => setSelectedId(option.id)}
                  className="mt-1 accent-forest"
                />
                <span className="text-sm sm:text-base leading-snug flex-1">{option.label}</span>
                {submitted && isAnswer && (
                  <CheckCircle2 className="w-5 h-5 text-forest shrink-0" />
                )}
                {submitted && isSelected && !isAnswer && (
                  <XCircle className="w-5 h-5 text-cranberry shrink-0" />
                )}
              </label>
            );
          })}
        </fieldset>

        {!submitted ? (
          <div className="pt-2">
            <button
              type="submit"
              disabled={!selectedId}
              className="px-5 py-2.5 rounded-md bg-forest text-card-white font-label text-sm font-medium hover:bg-forest-dark disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              Submit Answer
            </button>
          </div>
        ) : (
          <div className="mt-5 pt-5 border-t border-warm-border space-y-4">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-label uppercase tracking-wider font-semibold ${
                isCorrect
                  ? 'bg-forest/10 text-forest'
                  : 'bg-cranberry/10 text-cranberry'
              }`}
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Spot on!</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>Not quite — here is why</span>
                </>
              )}
            </div>

            <div className="rounded-lg bg-parchment/70 border border-warm-border p-4">
              <MarkdownRenderer markdown={riddle.explanationMarkdown} />
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-label text-secondary-text hover:text-forest transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try again</span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
