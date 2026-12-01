import { Link } from 'react-router-dom';
import { CATEGORY_LIST } from '../utils/categories';

export function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <header className="space-y-3 border-b border-warm-border pb-6">
        <p className="font-label text-xs uppercase tracking-[0.18em] text-soft-brown">
          About LORE
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">
          A cosy daily library for curious minds.
        </h1>
        <p className="text-base sm:text-lg text-secondary-text leading-relaxed">
          LORE is a free daily technology and computer science journal. Every edition curates six
          focused discoveries—designed to be read in 20–30 quiet minutes without feeds, pop-ups,
          or accounts.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-forest">
          The Six Daily Experiences
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CATEGORY_LIST.map((cat) => (
            <div
              key={cat.key}
              className="rounded-lg border border-warm-border bg-card-white p-4 shadow-card"
            >
              <span className="font-label text-xs uppercase tracking-wider text-soft-brown">
                {cat.numberLabel} · {cat.subtitle}
              </span>
              <h3 className="font-serif text-lg font-semibold text-forest mt-1">{cat.name}</h3>
              <p className="text-sm text-secondary-text mt-1 leading-relaxed">
                {cat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-warm-border bg-card-white p-6 space-y-3 shadow-card">
        <h2 className="font-serif text-xl font-semibold text-forest">
          Privacy &amp; Editorial Integrity
        </h2>
        <p className="text-sm text-secondary-text leading-relaxed">
          LORE requires no registration, collects no email addresses or personal profiles, and
          tracks no cross-site behavior. Your reading progress and riddle attempts are stored
          locally in your browser&apos;s <code className="font-mono text-xs">localStorage</code>.
        </p>
        <p className="text-sm text-secondary-text leading-relaxed">
          Every edition goes through schema validation, topic deduplication, source verification,
          and human editorial approval before publication.
        </p>
      </section>

      <div>
        <Link
          to="/"
          className="inline-flex items-center px-5 py-2.5 rounded-md bg-forest text-card-white font-label text-sm hover:bg-forest-dark transition-colors"
        >
          Read Today&apos;s Edition →
        </Link>
      </div>
    </div>
  );
}
