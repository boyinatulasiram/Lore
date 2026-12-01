import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Calendar,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { loreApi } from '../services/api';
import { ArticleDetail } from '../types/lore';
import { CATEGORY_META } from '../utils/categories';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { MermaidDiagram } from '../components/MermaidDiagram';
import { DailyRiddleWidget } from '../components/DailyRiddleWidget';
import { useReadingProgress } from '../hooks/useReadingProgress';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { markAsRead, riddleAttempts, saveRiddleAttempt } = useReadingProgress();

  useEffect(() => {
    let cancelled = false;
    if (!slug) return;

    setLoading(true);
    setError(null);
    window.scrollTo({ top: 0 });

    loreApi
      .getArticleBySlug(slug)
      .then((res) => {
        if (!cancelled) {
          setArticle(res.data);
          markAsRead(res.data.slug);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load article.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, markAsRead]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(100);
        return;
      }
      const pct = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
      setScrollProgress(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [article]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5 animate-pulse">
        <div className="h-4 w-36 bg-warm-border rounded" />
        <div className="h-10 w-5/6 bg-warm-border rounded" />
        <div className="h-5 w-2/3 bg-warm-border/70 rounded" />
        <div className="h-64 w-full bg-card-white border border-warm-border rounded-lg" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-serif text-2xl text-forest">Article Not Found</h1>
        <p className="text-sm text-secondary-text">
          {error ?? 'We could not find the article you were looking for.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-forest text-card-white font-label text-sm hover:bg-forest-dark"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Today&apos;s Edition</span>
        </Link>
      </div>
    );
  }

  const meta = CATEGORY_META[article.category];
  const publishedDateStr = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : null;

  return (
    <>
      {/* Reading Progress Bar */}
      <div
        className="fixed top-0 left-0 h-1 bg-gold z-50 transition-[width] duration-100"
        style={{ width: `${scrollProgress}%` }}
        role="progressbar"
        aria-valuenow={Math.round(scrollProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Reading progress"
      />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Back link */}
        <div className="mb-6">
          <Link
            to={
              article.editionContext
                ? `/editions/${article.editionContext.editionDate}`
                : '/'
            }
            className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-wider text-secondary-text hover:text-forest transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {article.editionContext
                ? `Edition #${article.editionContext.editionNumber}`
                : "Today's Edition"}
            </span>
          </Link>
        </div>

        {/* Article Header */}
        <header className="space-y-4 pb-6 border-b border-warm-border">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-xs uppercase tracking-wider font-semibold ${meta.badgeBg} ${meta.badgeText}`}
            >
              <span>{meta.numberLabel}</span>
              <span>·</span>
              <span>{meta.name}</span>
            </span>
            <span className="font-label text-xs text-soft-brown uppercase tracking-wider">
              {meta.subtitle}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest leading-[1.2]">
            {article.title}
          </h1>

          {article.content.introduction && (
            <p className="text-base sm:text-lg text-secondary-text leading-relaxed">
              {article.content.introduction}
            </p>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-label text-secondary-text">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-soft-brown" />
              {article.estimatedReadingMinutes} min read
            </span>
            <span>Difficulty: {article.difficulty}</span>
            {publishedDateStr && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-forest" />
                {publishedDateStr}
              </span>
            )}
          </div>
        </header>

        {/* Architecture Diagram */}
        {article.content.mermaidDiagram?.code && (
          <MermaidDiagram
            code={article.content.mermaidDiagram.code}
            title={article.content.mermaidDiagram.title}
          />
        )}

        {/* Interactive Daily Riddle */}
        {article.content.riddle && (
          <DailyRiddleWidget
            slug={article.slug}
            riddle={article.content.riddle}
            savedAttempt={riddleAttempts[article.slug]}
            onAttempt={saveRiddleAttempt}
          />
        )}

        {/* Main Body Content */}
        {article.content.bodyMarkdown && (
          <div className="mt-7">
            <MarkdownRenderer markdown={article.content.bodyMarkdown} />
          </div>
        )}

        {/* Key Takeaways */}
        {article.content.keyTakeaways && article.content.keyTakeaways.length > 0 && (
          <section className="mt-10 rounded-lg border border-sage/50 bg-card-white p-5 sm:p-6 shadow-card">
            <div className="flex items-center gap-2 font-label text-xs uppercase tracking-wider text-forest font-semibold mb-3">
              <BookmarkCheck className="w-4 h-4 text-gold" />
              <span>Key Takeaways</span>
            </div>
            <ul className="space-y-2 text-sm sm:text-base text-ink/95 list-disc pl-5">
              {article.content.keyTakeaways.map((point, idx) => (
                <li key={idx} className="leading-relaxed">
                  {point}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* References & Sources */}
        {article.sources && article.sources.length > 0 && (
          <section className="mt-8 pt-6 border-t border-warm-border">
            <h2 className="font-label text-xs uppercase tracking-wider text-soft-brown font-semibold mb-3">
              References &amp; Further Reading
            </h2>
            <ul className="space-y-2">
              {article.sources.map((src, idx) => (
                <li key={idx} className="text-sm">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-forest hover:text-cranberry underline decoration-warm-border underline-offset-4 transition-colors"
                  >
                    <span>{src.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  {(src.publisher || src.publishedDate) && (
                    <span className="text-xs text-secondary-text ml-2">
                      ({[src.publisher, src.publishedDate].filter(Boolean).join(' · ')})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Previous / Next Article Navigation */}
        {article.editionContext && (
          <nav
            aria-label="Edition article navigation"
            className="mt-10 pt-6 border-t border-warm-border grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {article.editionContext.previousArticle ? (
              <Link
                to={`/articles/${article.editionContext.previousArticle.slug}`}
                className="group rounded-lg border border-warm-border bg-card-white p-4 hover:border-forest transition-colors"
              >
                <span className="inline-flex items-center gap-1 font-label text-[11px] uppercase tracking-wider text-secondary-text">
                  <ArrowLeft className="w-3 h-3" />
                  Previous
                </span>
                <p className="font-serif text-base font-semibold text-forest mt-1 group-hover:underline">
                  {article.editionContext.previousArticle.title}
                </p>
              </Link>
            ) : (
              <div />
            )}

            {article.editionContext.nextArticle && (
              <Link
                to={`/articles/${article.editionContext.nextArticle.slug}`}
                className="group rounded-lg border border-warm-border bg-card-white p-4 text-right hover:border-forest transition-colors"
              >
                <span className="inline-flex items-center gap-1 font-label text-[11px] uppercase tracking-wider text-secondary-text">
                  Next
                  <ArrowRight className="w-3 h-3" />
                </span>
                <p className="font-serif text-base font-semibold text-forest mt-1 group-hover:underline">
                  {article.editionContext.nextArticle.title}
                </p>
              </Link>
            )}
          </nav>
        )}
      </article>
    </>
  );
}
