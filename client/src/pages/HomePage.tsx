import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Calendar, Clock, RefreshCw, Sparkles } from 'lucide-react';
import { loreApi } from '../services/api';
import { EditionDto } from '../types/lore';
import { CategoryCard } from '../components/CategoryCard';
import {
  SeasonalHeroIllustration,
  SeasonalWreathBadge,
} from '../components/SeasonalTheme';
import { useReadingProgress } from '../hooks/useReadingProgress';

function formatReadableDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function HomePage() {
  const { date } = useParams<{ date?: string }>();
  const [edition, setEdition] = useState<EditionDto | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { readSlugs } = useReadingProgress();

  const loadEdition = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (date) {
        const res = await loreApi.getEditionByDate(date);
        setEdition(res.data);
        setIsFallback(false);
      } else {
        const res = await loreApi.getTodaysEdition();
        setEdition(res.data.edition);
        setIsFallback(res.data.isFallback);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this edition.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadEdition();
  }, [loadEdition]);

  const readCount = edition
    ? edition.articles.filter((a) => Boolean(readSlugs[a.slug])).length
    : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Hero Section */}
      <section className="relative rounded-xl border border-warm-border bg-card-white p-6 sm:p-10 shadow-card overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <SeasonalWreathBadge />
              {edition && (
                <span className="inline-flex items-center gap-1.5 text-xs font-label uppercase tracking-wider text-soft-brown bg-parchment px-2.5 py-0.5 rounded-full border border-warm-border">
                  Edition #{edition.editionNumber}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-forest leading-[1.18]">
              Every day holds something worth discovering.
            </h1>

            <p className="text-base sm:text-lg text-secondary-text leading-relaxed">
              Six little discoveries to make you a little smarter today.
            </p>

            {edition && (
              <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-label text-secondary-text">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-forest" />
                  {formatReadableDate(edition.editionDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-soft-brown" />
                  ~{edition.totalReadingMinutes} min total read
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-gold" />
                  {readCount}/6 read today
                </span>
              </div>
            )}
          </div>

          <div className="self-center md:self-auto shrink-0">
            <SeasonalHeroIllustration />
          </div>
        </div>
      </section>

      {/* Fallback Edition Notice */}
      {isFallback && edition && (
        <div
          role="status"
          className="mt-6 rounded-lg border border-gold/50 bg-gold/10 px-4 py-3 text-sm text-soft-brown flex items-center gap-2.5"
        >
          <Sparkles className="w-4 h-4 text-gold shrink-0" />
          <span>
            Today&apos;s edition is still being curated. You are reading our most recent published
            edition from <strong>{formatReadableDate(edition.editionDate)}</strong>.
          </span>
        </div>
      )}

      {/* Collection Header */}
      <div className="mt-10 mb-5 flex items-center justify-between">
        <h2 className="font-label text-xs uppercase tracking-[0.18em] text-soft-brown font-semibold">
          Your Daily Collection
        </h2>
        {date && (
          <Link
            to="/"
            className="font-label text-xs text-forest hover:underline underline-offset-4"
          >
            Back to Today&apos;s Edition →
          </Link>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-lg border border-warm-border bg-card-white p-6 animate-pulse space-y-3"
            >
              <div className="h-4 w-32 bg-warm-border/60 rounded" />
              <div className="h-6 w-3/4 bg-warm-border/60 rounded" />
              <div className="h-4 w-full bg-warm-border/40 rounded" />
              <div className="h-4 w-2/3 bg-warm-border/40 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-lg border border-cranberry/30 bg-card-white p-8 text-center space-y-4">
          <h3 className="font-serif text-xl text-forest">
            Our library shelves are momentarily unreachable
          </h3>
          <p className="text-sm text-secondary-text max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={loadEdition}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-forest text-card-white font-label text-sm hover:bg-forest-dark transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Empty Database State */}
      {!loading && !error && !edition && (
        <div className="rounded-lg border border-warm-border bg-card-white p-8 text-center space-y-3">
          <h3 className="font-serif text-xl text-forest">
            The first edition is being prepared
          </h3>
          <p className="text-sm text-secondary-text max-w-md mx-auto">
            No published editions are available yet. Please check back shortly, or visit the
            Editorial Desk to publish the first edition.
          </p>
        </div>
      )}

      {/* Six Category Cards */}
      {!loading && !error && edition && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {edition.articles.map((article) => (
            <CategoryCard
              key={article.id}
              article={article}
              isRead={Boolean(readSlugs[article.slug])}
            />
          ))}
        </div>
      )}
    </div>
  );
}
