import { Link, Route, Routes } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { ArticlePage } from './pages/ArticlePage';
import { ArchivePage } from './pages/ArchivePage';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="font-serif text-3xl text-forest">Page Not Found</h1>
      <p className="text-sm text-secondary-text">
        The shelf you are looking for does not exist in our library.
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-4 py-2 rounded-md bg-forest text-card-white font-label text-sm hover:bg-forest-dark"
      >
        Return Home
      </Link>
    </div>
  );
}

export function App() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/editions/:date" element={<HomePage />} />
        <Route path="/articles/:slug" element={<ArticlePage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MainLayout>
  );
}
