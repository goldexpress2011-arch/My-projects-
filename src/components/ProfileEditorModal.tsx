import { useEffect, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { DEFAULT_PROFILE, type ProfileConfig } from '../lib/portfolioData';

interface ProfileEditorModalProps {
  open: boolean;
  profile: ProfileConfig;
  onSave: (next: ProfileConfig) => void;
  onClose: () => void;
}

export function ProfileEditorModal({ open, profile, onSave, onClose }: ProfileEditorModalProps) {
  const [draft, setDraft] = useState<ProfileConfig>(profile);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(profile);
      setError(null);
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.email.trim()) {
      setError('Name and email are required.');
      return;
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      email: draft.email.trim(),
    });
    onClose();
  };

  const update = (field: keyof ProfileConfig, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-5">
          <div>
            <h2 id="profile-editor-title" className="font-display text-xl font-bold text-zinc-950">
              Customize Portfolio Profile
            </h2>
            <p className="mt-1 text-xs text-zinc-600">
              Changes persist in your browser so you can replace sample details with your own.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">Full Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">Role Title</span>
              <input
                type="text"
                value={draft.role}
                onChange={(e) => update('role', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">Email</span>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => update('email', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">Phone</span>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => update('phone', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700">Location</span>
            <input
              type="text"
              value={draft.location}
              onChange={(e) => update('location', e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">GitHub URL</span>
              <input
                type="url"
                value={draft.github}
                onChange={(e) => update('github', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700">LinkedIn URL</span>
              <input
                type="url"
                value={draft.linkedin}
                onChange={(e) => update('linkedin', e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700">Education</span>
            <input
              type="text"
              value={draft.education}
              onChange={(e) => update('education', e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700">Hero Headline</span>
            <input
              type="text"
              value={draft.headline}
              onChange={(e) => update('headline', e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700">Short Bio</span>
            <textarea
              rows={3}
              value={draft.bio}
              onChange={(e) => update('bio', e.target.value)}
              className="w-full resize-none rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_PROFILE)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset to defaults
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
            >
              Save Profile
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
