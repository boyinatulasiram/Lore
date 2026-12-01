import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { ArticleSummary } from '../types/lore';
import { CATEGORY_META } from '../utils/categories';

interface CategoryCardProps {
  article: ArticleSummary;
  isRead?: boolean;
}

export function CategoryCard({ article, isRead = false }: CategoryCardProps) {
  const meta = CATEGORY_META[article.category];

  return (
    <Link
      to={`/articles/${article.slug}`}
      className={`group flex flex-col justify-between bg-card-white border border-warm-border border-t-4 ${meta.accentBorder} rounded-lg p-5 sm:p-6 shadow-card hover:shadow-card-hover transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-[11px] uppercase tracking-wider font-semibold ${meta.badgeBg} ${meta.badgeText}`}
          >
            <span>{meta.numberLabel}</span>
            <span>·</span>
            <span>{meta.name}</span>
          </span>

          {isRead && (
            <span
              className="inline-flex items-center gap-1 text-xs font-label text-forest"
              title="Read"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Read</span>
            </span>
          )}
        </div>

        <p className="font-label text-[11px] uppercase tracking-wider text-soft-brown mb-1.5">
          {meta.subtitle}
        </p>

        <h3 className="font-serif text-lg sm:text-xl font-semibold text-forest group-hover:text-forest-dark leading-snug mb-2.5">
          {article.title}
        </h3>

        <p className="text-sm text-secondary-text leading-relaxed line-clamp-3">
          {article.summary}
        </p>
      </div>

      <div className="mt-5 pt-3.5 border-t border-warm-border/70 flex items-center justify-between text-xs font-label text-secondary-text">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-soft-brown" />
            {article.estimatedReadingMinutes} min
          </span>
          <span className="text-warm-border">•</span>
          <span>{article.difficulty}</span>
        </div>

        <span className="inline-flex items-center gap-1 text-forest font-medium group-hover:translate-x-0.5 transition-transform">
          <span>Read</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
