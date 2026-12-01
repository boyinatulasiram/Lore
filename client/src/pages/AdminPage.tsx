import { useCallback, useEffect, useState } from 'react';
import { Check, Lock, LogOut, RefreshCw, Send, Sparkles, XCircle } from 'lucide-react';
import {
  adminApi,
  AdminArticleDto,
  AdminEditionDto,
  AdminUserDto,
  GenerationJobDto,
} from '../services/adminApi';
import { CATEGORY_META } from '../utils/categories';

export function AdminPage() {
  const [admin, setAdmin] = useState<AdminUserDto | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [editions, setEditions] = useState<AdminEditionDto[]>([]);
  const [selectedEdition, setSelectedEdition] = useState<AdminEditionDto | null>(null);
  const [editingArticle, setEditingArticle] = useState<AdminArticleDto | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editBody, setEditBody] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [jobs, setJobs] = useState<GenerationJobDto[]>([]);
  const [genDate, setGenDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [edRes, jobsRes] = await Promise.all([
        adminApi.listEditions(),
        adminApi.listGenerationJobs().catch(() => ({ data: [] as GenerationJobDto[] })),
      ]);
      setEditions(edRes.data);
      setJobs(jobsRes.data);
      if (edRes.data.length > 0 && !selectedEdition) {
        const detail = await adminApi.getEdition(edRes.data[0].id);
        setSelectedEdition(detail.data);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load editorial desk.');
    }
  }, [selectedEdition]);

  useEffect(() => {
    adminApi
      .me()
      .then((res) => {
        setAdmin(res.data.admin);
        loadDashboard();
      })
      .catch(() => {
        setAdmin(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await adminApi.login(username, password);
      setAdmin(res.data.admin);
      setPassword('');
      await loadDashboard();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handleLogout = async () => {
    await adminApi.logout();
    setAdmin(null);
    setSelectedEdition(null);
  };

  const selectEditionById = async (id: string) => {
    setErrorMsg(null);
    setFeedback(null);
    setEditingArticle(null);
    try {
      const res = await adminApi.getEdition(id);
      setSelectedEdition(res.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load edition.');
    }
  };

  const startEditing = (article: AdminArticleDto) => {
    setEditingArticle(article);
    setEditTitle(article.title);
    setEditSummary(article.summary);
    setEditBody(article.content?.bodyMarkdown ?? '');
    setRejectReason('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle || !selectedEdition) return;
    setErrorMsg(null);
    try {
      await adminApi.updateArticle(editingArticle.id, {
        title: editTitle,
        summary: editSummary,
        content: {
          ...editingArticle.content,
          bodyMarkdown: editBody,
        },
      });
      setFeedback('Article changes saved.');
      setEditingArticle(null);
      await selectEditionById(selectedEdition.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save changes.');
    }
  };

  const handleApprove = async (articleId: string) => {
    if (!selectedEdition) return;
    setErrorMsg(null);
    try {
      await adminApi.approveArticle(articleId);
      setFeedback('Article approved.');
      await selectEditionById(selectedEdition.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleReject = async (articleId: string) => {
    if (!selectedEdition || !rejectReason.trim()) {
      setErrorMsg('Please enter a rejection reason.');
      return;
    }
    setErrorMsg(null);
    try {
      await adminApi.rejectArticle(articleId, rejectReason.trim());
      setFeedback('Article rejected.');
      setRejectReason('');
      await selectEditionById(selectedEdition.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rejection failed.');
    }
  };

  const handlePublishEdition = async () => {
    if (!selectedEdition) return;
    setErrorMsg(null);
    try {
      await adminApi.publishEdition(selectedEdition.id);
      setFeedback(`Edition #${selectedEdition.editionNumber} published!`);
      await selectEditionById(selectedEdition.id);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Publish failed.');
    }
  };

  const handleTriggerGeneration = async () => {
    setErrorMsg(null);
    try {
      await adminApi.triggerGeneration(genDate);
      setFeedback(`Generation job queued for ${genDate}.`);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to queue generation.');
    }
  };

  const handleRetryJob = async (jobId: string) => {
    setErrorMsg(null);
    try {
      await adminApi.retryGeneration(jobId);
      setFeedback('Generation job retried.');
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Retry failed.');
    }
  };

  if (checkingAuth) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-secondary-text">
        Verifying editorial session...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form
          onSubmit={handleLogin}
          className="rounded-xl border border-warm-border bg-card-white p-6 sm:p-8 shadow-card space-y-5"
        >
          <div className="flex items-center gap-2 text-forest">
            <Lock className="w-5 h-5 text-gold" />
            <h1 className="font-serif text-2xl font-semibold">Editorial Desk</h1>
          </div>
          <p className="text-sm text-secondary-text">
            Sign in with administrator credentials to review, edit, and publish daily editions.
          </p>

          {authError && (
            <div className="p-3 rounded bg-cranberry/10 border border-cranberry/30 text-xs text-cranberry">
              {authError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block font-label text-xs uppercase tracking-wider text-soft-brown">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md border border-warm-border bg-parchment/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-label text-xs uppercase tracking-wider text-soft-brown">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md border border-warm-border bg-parchment/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-forest text-card-white font-label text-sm font-medium hover:bg-forest-dark transition-colors"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-warm-border pb-4">
        <div>
          <p className="font-label text-xs uppercase tracking-wider text-soft-brown">
            Signed in as {admin.username}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-forest">Editorial Desk</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-warm-border text-xs font-label text-secondary-text hover:text-cranberry"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg border border-forest/30 bg-forest/10 text-sm text-forest">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-lg border border-cranberry/30 bg-cranberry/10 text-sm text-cranberry">
          {errorMsg}
        </div>
      )}

      {/* Generation Controls */}
      <section className="rounded-xl border border-warm-border bg-card-white p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gold" />
            <h2 className="font-serif text-lg font-semibold text-forest">
              Content Generation Pipeline
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={genDate}
              onChange={(e) => setGenDate(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-warm-border bg-parchment/50 text-xs font-label"
            />
            <button
              type="button"
              onClick={handleTriggerGeneration}
              className="px-3.5 py-1.5 rounded-md bg-forest text-card-white font-label text-xs hover:bg-forest-dark"
            >
              Generate Edition
            </button>
          </div>
        </div>

        {jobs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-warm-border font-label text-soft-brown uppercase">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2 pr-3">Attempts</th>
                  <th className="py-2 pr-3">Error</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 5).map((job) => (
                  <tr key={job.id} className="border-b border-warm-border/50">
                    <td className="py-2 pr-3 font-mono">{job.editionDate.slice(0, 10)}</td>
                    <td className="py-2 pr-3 font-label">{job.status}</td>
                    <td className="py-2 pr-3">{job.aiProvider ?? '-'}</td>
                    <td className="py-2 pr-3">{job.attemptCount}</td>
                    <td className="py-2 pr-3 text-cranberry max-w-xs truncate">
                      {job.lastError ?? '-'}
                    </td>
                    <td className="py-2">
                      {job.status === 'FAILED' && (
                        <button
                          type="button"
                          onClick={() => handleRetryJob(job.id)}
                          className="inline-flex items-center gap-1 text-forest hover:underline font-label"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Editions Selector & Review */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="space-y-2">
          <h2 className="font-label text-xs uppercase tracking-wider text-soft-brown">
            Editions
          </h2>
          {editions.map((ed) => (
            <button
              key={ed.id}
              type="button"
              onClick={() => selectEditionById(ed.id)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selectedEdition?.id === ed.id
                  ? 'border-forest bg-card-white shadow-card'
                  : 'border-warm-border bg-parchment/60 hover:bg-card-white'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-label">
                <span className="font-semibold text-forest">#{ed.editionNumber}</span>
                <span className="text-soft-brown">{ed.status}</span>
              </div>
              <p className="text-xs text-secondary-text mt-1">{ed.editionDate}</p>
            </button>
          ))}
        </aside>

        <div className="lg:col-span-3 space-y-5">
          {selectedEdition ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warm-border bg-card-white p-5 shadow-card">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-forest">
                    Edition #{selectedEdition.editionNumber} ({selectedEdition.editionDate})
                  </h2>
                  <p className="text-xs font-label text-secondary-text mt-1">
                    Status: <strong>{selectedEdition.status}</strong> ·{' '}
                    {
                      selectedEdition.articles.filter((a) => a.article.status === 'APPROVED')
                        .length
                    }
                    /6 approved
                  </p>
                </div>

                {selectedEdition.status !== 'PUBLISHED' && (
                  <button
                    type="button"
                    onClick={handlePublishEdition}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-forest text-card-white font-label text-sm hover:bg-forest-dark"
                  >
                    <Send className="w-4 h-4" />
                    Publish Edition
                  </button>
                )}
              </div>

              {editingArticle && (
                <form
                  onSubmit={handleSaveEdit}
                  className="rounded-xl border border-forest bg-card-white p-5 space-y-4 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-forest">
                      Editing: {editingArticle.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingArticle(null)}
                      className="text-xs font-label text-secondary-text hover:text-forest"
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-warm-border text-sm"
                    placeholder="Title"
                  />
                  <textarea
                    rows={2}
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-warm-border text-sm"
                    placeholder="Summary"
                  />
                  <textarea
                    rows={10}
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-warm-border font-mono text-xs"
                    placeholder="Body Markdown"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-forest text-card-white font-label text-xs hover:bg-forest-dark"
                  >
                    Save Changes
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {selectedEdition.articles.map(({ article }) => {
                  const cat = CATEGORY_META[article.category];
                  return (
                    <div
                      key={article.id}
                      className="rounded-lg border border-warm-border bg-card-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-label text-xs uppercase tracking-wider text-soft-brown">
                          {cat.numberLabel} · {cat.name}
                        </span>
                        <span className="font-label text-xs px-2 py-0.5 rounded bg-parchment border border-warm-border">
                          {article.status}
                        </span>
                      </div>

                      <h3 className="font-serif text-lg font-semibold text-forest">
                        {article.title}
                      </h3>
                      <p className="text-sm text-secondary-text">{article.summary}</p>

                      {article.rejectionReason && (
                        <p className="text-xs text-cranberry">
                          Rejection reason: {article.rejectionReason}
                        </p>
                      )}

                      {selectedEdition.status !== 'PUBLISHED' && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-warm-border/60">
                          <button
                            type="button"
                            onClick={() => startEditing(article)}
                            className="px-3 py-1.5 rounded border border-warm-border text-xs font-label hover:border-forest"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprove(article.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-forest/10 text-forest text-xs font-label hover:bg-forest/20"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Reason to reject..."
                              className="px-2.5 py-1 rounded border border-warm-border text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleReject(article.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-cranberry/10 text-cranberry text-xs font-label hover:bg-cranberry/20"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-warm-border bg-card-white p-8 text-center text-sm text-secondary-text">
              Select an edition from the left to review its articles.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
