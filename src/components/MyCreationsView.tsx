import { useMemo, useState } from 'react';
import { Heart, Copy, Trash2, Download, Pencil, Check, Palette } from 'lucide-react';
import type { CreationRecord } from '../types';
import { triggerDownload } from '../utils/exportArtwork';
import { ArtworkPreview } from './ArtworkPreview';

interface MyCreationsViewProps {
  creations: CreationRecord[];
  onResume: (creation: CreationRecord) => void;
  onRename: (id: string, title: string) => void;
  onDuplicate: (creation: CreationRecord) => void;
  onDelete: (id: string) => void;
  onToggleFavourite: (id: string) => void;
  onStartNew: () => void;
}

type FilterKey = 'all' | 'completed' | 'in-progress' | 'upload' | 'ai' | 'name-art' | 'favourites';

export function MyCreationsView({
  creations,
  onResume,
  onRename,
  onDuplicate,
  onDelete,
  onToggleFavourite,
  onStartNew,
}: MyCreationsViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filtered = useMemo(() => {
    return creations.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'completed') return c.status === 'completed';
      if (filter === 'in-progress') return c.status === 'in-progress';
      if (filter === 'favourites') return c.isFavourite;
      return c.source === filter;
    });
  }, [creations, filter]);

  const filters: Array<{ id: FilterKey; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'completed', label: 'Completed' },
    { id: 'in-progress', label: 'In Progress' },
    { id: 'upload', label: 'Uploaded' },
    { id: 'name-art', label: 'Name Art' },
    { id: 'ai', label: 'AI Art' },
    { id: 'favourites', label: 'Favourites' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-studio-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            My Creations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {creations.length} saved artwork{creations.length === 1 ? '' : 's'} stored locally in IndexedDB
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer self-start"
        >
          New Colouring
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition ${
              filter === f.id
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-16 text-center space-y-3">
          <Palette className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No creations in this view yet.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Explore the Colouring Library
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="creations-grid">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="group rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onResume(item)}
                  className="w-full cursor-pointer"
                >
                  <ArtworkPreview title={item.title} imageUrl={item.thumbnailDataUrl} className="aspect-square" />
                </button>
                <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 flex-1 flex flex-col">
                  {isEditing ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onRename(item.id, draftTitle.trim() || item.title);
                            setEditingId(null);
                          }
                        }}
                        className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-indigo-500 bg-white dark:bg-slate-950"
                        autoFocus
                      />
                      <button
                        type="button"
                        aria-label="Save title"
                        onClick={() => {
                          onRename(item.id, draftTitle.trim() || item.title);
                          setEditingId(null);
                        }}
                        className="p-1 rounded bg-indigo-600 text-white cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {item.status === 'completed' ? 'Completed' : `${item.progressPercent}% in progress`} · {item.source}
                      </p>
                    </div>
                  )}

                  <div className="mt-auto pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(item.id)}
                      aria-label={`Favourite ${item.title}`}
                      className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                        item.isFavourite ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${item.isFavourite ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setDraftTitle(item.title);
                      }}
                      aria-label={`Rename ${item.title}`}
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(item)}
                      aria-label={`Duplicate ${item.title}`}
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDownload(item.thumbnailDataUrl, `${item.title.replace(/\s+/g, '-').toLowerCase()}.jpg`)}
                      aria-label={`Download ${item.title}`}
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
