import { useState } from 'react';
import { Wand2, ArrowRight, AlertCircle } from 'lucide-react';
import type { Difficulty } from '../types';

interface AIGeneratorViewProps {
  aiAvailable: boolean;
  onOpenGenerated: (title: string, outlineDataUrl: string) => void;
}

const EXAMPLE_PROMPTS = [
  'A cute lion sitting in a sunny forest',
  'A luxury sports car on a mountain road',
  'A beautiful princess wearing a traditional lehenga',
  'A butterfly surrounded by blooming flowers',
  'A floral mandala with lotus petals in the center',
  'A friendly futuristic robot exploring space',
];

export function AIGeneratorView({ aiAvailable, onOpenGenerated }: AIGeneratorViewProps) {
  const [prompt, setPrompt] = useState('');
  const [complexity, setComplexity] = useState<Difficulty>('Medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (prompt.trim().length < 3) {
      setError('Please describe the colouring page you would like to generate.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/ai/generate-lineart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), complexity }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Could not generate line art right now.');
      } else if (data.imageDataUrl) {
        setPreviewUrl(data.imageDataUrl);
      }
    } catch {
      setError('Network error while contacting the server AI studio.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-studio-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          AI Colouring Page Generator
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Describe any idea and generate clean black-and-white line art with enclosed regions ready to colour inside the studio.
        </p>
      </div>

      {!aiAvailable && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-300/70 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-200 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Server-side AI image generation uses your attached Gemini API key in <strong>Settings &gt; Secrets</strong>. A billing-enabled key is required to run image generation requests.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleGenerate} className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <label htmlFor="ai-prompt" className="block text-sm font-semibold mb-2">
              Describe your drawing
            </label>
            <textarea
              id="ai-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A cute lion sitting in a forest surrounded by daisies..."
              maxLength={400}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm resize-none"
            />
            <div className="text-right text-[11px] text-slate-400 mt-1 tabular-nums">
              {prompt.length}/400
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold mb-2">Complexity Level</div>
            <div className="grid grid-cols-3 gap-2">
              {(['Easy', 'Medium', 'Advanced'] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setComplexity(level)}
                  className={`py-2 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                    complexity === level
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Wand2 className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Generating line art...' : 'Generate Colouring Page'}</span>
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Try an example</div>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="text-left px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-2xl border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center overflow-hidden p-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`AI generated colouring page: ${prompt}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center space-y-2 max-w-xs">
                <Wand2 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Your generated black-and-white line art will appear here.
                </p>
              </div>
            )}
          </div>
          {previewUrl && (
            <button
              type="button"
              onClick={() => onOpenGenerated(prompt.trim().slice(0, 48) || 'AI Drawing', previewUrl)}
              className="w-full py-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Open in Colouring Editor</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
