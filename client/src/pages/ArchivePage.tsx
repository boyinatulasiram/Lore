import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, X } from 'lucide-react';
import { loreApi } from '../services/api';
import { ArticleCategory, ArticleSummary, EditionDto } from '../types/lore';
import { CATEGORY_LIST, CATEGORY_META } from '../utils/categories';
import { CategoryCard } from '../components/CategoryCard';
import { useReadingProgress } from '../hooks/useReadingProgress';

export function ArchivePage() {
  const [editions, setEditions] = useState<EditionDto[]>([]);
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ArticleCategory | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { readSlugs } = useReadingProgress();

  const isFiltered = submittedQuery.trim().length > 0 || selectedCategory !== 'ALL';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        if (submittedQuery.trim().length > 0) {
          const res = await loreApi.searchArticles({
            q: submittedQuery.trim(),
            category: selectedCategory === 'ALL' ? undefined : selectedCategory,
            limit: 24,
          });
          if (!cancelled) setArticles(res.data);
        } else if (selectedCategory !== 'ALL') {
          const res = await loreApi.listArticles({
            category: selectedCategory,
            limit: 24,
          });
          if (!cancelled) setArticles(res.data);
        } else {
          const res = await loreApi.listEditions(1, 20);
          if (!cancelled) setEditions(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load archive.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [submittedQuery, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(searchQuery);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSubmittedQuery('');
    setSelectedCategory('ALL');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <header className="space-y-3">
        <p className="font-label text-xs uppercase tracking-[0.18em] text-soft-brown">
          The Library Catalogue
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">
          Archive &amp; Search
        </h1>
        <p className="text-secondary-text max-w-2xl">
          Browse previous daily editions, filter by knowledge category, or search across every
          published discovery.
        </p>
      </header>

      {/* Search and Category Filter */}
      <div className="rounded-xl border border-warm-border bg-card-white p-4 sm:p-5 shadow-card space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-secondary-text absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles by title, topic, or tag..."
              aria-label="Search articles"
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-warm-border bg-parchment/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-md bg-forest text-card-white font-label text-sm font-medium hover:bg-forest-dark transition-colors"
          >
            Search
          </button>
          {isFiltered && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md border border-warm-border text-sm font-label text-secondary-text hover:text-forest"
            >
              <X className="w-4 h-4" />
              Clear
            </button>
          )}
        </form>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-full font-label text-xs transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-forest text-card-white'
                : 'bg-parchment text-secondary-text border border-warm-border hover:border-forest'
            }`}
          >
            All Editions
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3 py-1.5 rounded-full font-label text-xs transition-colors ${
                selectedCategory === cat.key
                  ? 'bg-forest text-card-white'
                  : 'bg-parchment text-secondary-text border border-warm-border hover:border-forest'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-lg border border-warm-border bg-card-white animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-cranberry/30 bg-card-white p-6 text-center text-sm text-cranberry">
          {error}
        </div>
      ) : isFiltered ? (
        articles.length === 0 ? (
          <div className="rounded-lg border border-warm-border bg-card-white p-8 text-center space-y-2">
            <h2 className="font-serif text-xl text-forest">No matching discoveries</h2>
            <p className="text-sm text-secondary-text">
              Try a different keyword or clear the category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {articles.map((article) => (
              <CategoryCard
                key={article.id}
                article={article}
                isRead={Boolean(readSlugs[article.slug])}
              />
            ))}
          </div>
        )
      ) : editions.length === 0 ? (
        <div className="rounded-lg border border-warm-border bg-card-white p-8 text-center space-y-2">
          <h2 className="font-serif text-xl text-forest">No archived editions yet</h2>
          <p className="text-sm text-secondary-text">
            Published daily editions will appear here as our library grows.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {editions.map((edition) => (
            <section
              key={edition.id}
              className="rounded-xl border border-warm-border bg-card-white p-5 sm:p-6 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-warm-border">
                <div className="flex items-center gap-3">
                  <span className="font-label text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-forest/10 text-forest font-semibold">
                    Edition #{edition.editionNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-label text-secondary-text">
                    <Calendar className="w-4 h-4 text-soft-brown" />
                    {edition.editionDate}
                  </span>
                </div>
                <Link
                  to={`/editions/${edition.editionDate}`}
                  className="font-label text-xs text-forest hover:underline underline-offset-4"
                >
                  Open full edition →
                </Link>
              </div>

              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {edition.articles.map((art) => {
                  const catMeta = CATEGORY_META[art.category];
                  return (
                    <li key={art.id}>
                      <Link
                        to={`/articles/${art.slug}`}
                        className="block p-3 rounded-lg border border-warm-border/70 hover:border-forest bg-parchment/40 transition-colors"
                      >
                        <span className="font-label text-[10px] uppercase tracking-wider text-soft-brown">
                          {catMeta.name}
                        </span>
                        <p className="font-serif text-sm font-semibold text-forest mt-0.5 line-clamp-1">
                          {art.title}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
