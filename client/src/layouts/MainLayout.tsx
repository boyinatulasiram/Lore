import { ReactNode, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { LoreLogo } from '../components/LoreLogo';
import { SeasonalFairyGarland } from '../components/SeasonalTheme';

interface MainLayoutProps {
  children: ReactNode;
}

const navLinks = [
  { to: '/', label: "Today's Edition" },
  { to: '/archive', label: 'Archive' },
  { to: '/about', label: 'About' },
];

export function MainLayout({ children }: MainLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-parchment text-ink">
      <header className="sticky top-0 z-30 bg-parchment/95 backdrop-blur-sm border-b border-warm-border">
        <SeasonalFairyGarland />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="LORE Home" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-forest rounded">
            <LoreLogo />
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `font-label text-sm tracking-wide transition-colors ${
                    isActive
                      ? 'text-forest font-semibold underline decoration-gold decoration-2 underline-offset-8'
                      : 'text-secondary-text hover:text-forest'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="md:hidden p-2 rounded-md text-forest hover:bg-sage/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-warm-border bg-card-white px-4 py-3 space-y-1"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-md font-label text-sm ${
                    isActive
                      ? 'bg-forest/10 text-forest font-semibold'
                      : 'text-secondary-text hover:bg-parchment hover:text-forest'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 w-full">{children}</main>

      <footer className="border-t border-warm-border bg-card-white/70 mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-secondary-text">
          <div className="space-y-1">
            <p className="font-serif text-sm font-semibold text-forest">
              LORE — A little more knowledge, every day.
            </p>
            <p>No accounts. No tracking. Reading progress stays privately in your browser.</p>
          </div>
          <div className="flex items-center gap-5 font-label">
            <Link to="/archive" className="hover:text-forest transition-colors">
              Archive
            </Link>
            <Link to="/about" className="hover:text-forest transition-colors">
              About
            </Link>
            <Link to="/admin" className="hover:text-forest transition-colors">
              Editorial Desk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
