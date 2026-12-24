import React, { useMemo, useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { normalizeDomain } from '../utils/verification';
import { ALL_NEWS_CATEGORIES } from '../utils/navigation';
import type { NewsCategory, SourceScope, TrustedSource, TrustTier } from '../types/news';

interface SourcesViewProps {
  sources: TrustedSource[];
  onAddSource: (source: TrustedSource) => void;
  onToggleSource: (sourceId: string) => void;
  onDeleteSource: (sourceId: string) => void;
}

const CATEGORIES: NewsCategory[] = ALL_NEWS_CATEGORIES;

type ScopeFilter = 'all' | SourceScope;

function resolveSourceScope(src: TrustedSource): SourceScope {
  if (src.scope === 'international' || src.scope === 'morocco') return src.scope;
  return src.domain.endsWith('.ma') ? 'morocco' : 'international';
}

export function SourcesView({
  sources,
  onAddSource,
  onToggleSource,
  onDeleteSource,
}: SourcesViewProps) {
  const [name, setName] = useState('');
  const [domainInput, setDomainInput] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Morocco Brief');
  const [tier, setTier] = useState<TrustTier>('regional');
  const [language, setLanguage] = useState<'AR/FR' | 'FR' | 'EN' | 'AR'>('FR');
  const [scope, setScope] = useState<SourceScope>('international');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    let morocco = 0;
    let international = 0;
    for (const s of sources) {
      if (resolveSourceScope(s) === 'international') international++;
      else morocco++;
    }
    return { all: sources.length, morocco, international };
  }, [sources]);

  const filteredSources = useMemo(() => {
    if (scopeFilter === 'all') return sources;
    return sources.filter((s) => resolveSourceScope(s) === scopeFilter);
  }, [sources, scopeFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanDomain = normalizeDomain(domainInput);

    if (!cleanName) {
      setError('Enter the publication name.');
      return;
    }
    if (!cleanDomain || !cleanDomain.includes('.')) {
      setError('Enter a valid domain such as example.ma or reuters.com.');
      return;
    }
    if (sources.some((s) => s.domain === cleanDomain)) {
      setError(`${cleanDomain} is already in your trusted sources list.`);
      return;
    }

    onAddSource({
      id: `src-${Date.now()}`,
      name: cleanName,
      domain: cleanDomain,
      category,
      tier,
      language,
      scope,
      enabled: true,
    });

    setName('');
    setDomainInput('');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="border-b border-[#E2DDD5] pb-6 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8442C]">
          Editorial Source Directory
        </p>
        <h1 className="font-serif-display text-3xl md:text-4xl font-semibold text-[#121212]">
          Trusted Moroccan &amp; International Sources
        </h1>
        <p className="text-sm text-[#3A3A3A] max-w-2xl">
          Enabled Moroccan and international newspapers are prioritized during crawls and cross-checked automatically during fact verification across Arabic, French, and English editions.
        </p>
      </div>

      {/* Add Source Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2DDD5] p-6 space-y-4" noValidate>
        <h2 className="text-base font-semibold text-[#121212]">Add a Publication</h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label htmlFor="source-name" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Publication Name
            </label>
            <input
              id="source-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Financial Times"
              className="w-full px-3 py-2 text-sm bg-white border border-[#C9C1B4] text-[#121212]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="source-domain" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Domain
            </label>
            <input
              id="source-domain"
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="ft.com"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#C9C1B4] text-[#121212]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="source-category" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Beat
            </label>
            <select
              id="source-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#C9C1B4] text-[#121212]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="source-scope" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Scope
            </label>
            <select
              id="source-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as SourceScope)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#C9C1B4] text-[#121212]"
            >
              <option value="international">International</option>
              <option value="morocco">Moroccan</option>
            </select>
          </div>

          <div className="md:col-span-3 grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="source-tier" className="block text-xs font-medium text-[#524E48] mb-1.5">
                Tier
              </label>
              <select
                id="source-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as TrustTier)}
                className="w-full px-2.5 py-2 text-sm bg-white border border-[#C9C1B4] text-[#121212]"
              >
                <option value="primary">Primary</option>
                <option value="regional">Regional</option>
                <option value="community">Community</option>
              </select>
            </div>
            <div>
              <label htmlFor="source-lang" className="block text-xs font-medium text-[#524E48] mb-1.5">
                Lang
              </label>
              <select
                id="source-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'AR/FR' | 'FR' | 'EN' | 'AR')}
                className="w-full px-2.5 py-2 text-sm bg-white border border-[#C9C1B4] text-[#121212]"
              >
                <option value="AR/FR">AR/FR</option>
                <option value="FR">FR</option>
                <option value="AR">AR</option>
                <option value="EN">EN</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 text-sm text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#163A63] hover:bg-[#0F2A49] rounded-sm cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Source
          </button>
        </div>
      </form>

      {/* Scope Filter Underline Tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E2DDD5]">
        <div className="flex items-center gap-6">
          {(
            [
              { id: 'all', label: 'All Sources', count: counts.all },
              { id: 'morocco', label: 'Moroccan', count: counts.morocco },
              { id: 'international', label: 'International', count: counts.international },
            ] as Array<{ id: ScopeFilter; label: string; count: number }>
          ).map((tab) => {
            const isActive = scopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`relative pb-3 text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[#121212] font-semibold'
                    : 'text-[#66635E] hover:text-[#121212] font-medium'
                }`}
              >
                {tab.label}
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-[#66635E]">
                  {tab.count}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#A8442C]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sources Directory Table */}
      <div className="overflow-x-auto border border-[#E2DDD5] bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2DDD5] bg-[#F9F6F0] text-[11px] uppercase tracking-[0.06em] font-semibold text-[#524E48]">
              <th className="py-3 px-4">Active</th>
              <th className="py-3 px-4">Publication</th>
              <th className="py-3 px-4">Scope</th>
              <th className="py-3 px-4">Domain</th>
              <th className="py-3 px-4">Beat</th>
              <th className="py-3 px-4">Tier</th>
              <th className="py-3 px-4">Language</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD5] text-sm">
            {filteredSources.map((src) => {
              const resolvedScope = resolveSourceScope(src);
              return (
                <tr key={src.id} className="hover:bg-[#F9F6F0]/70">
                  <td className="py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={src.enabled}
                      onChange={() => onToggleSource(src.id)}
                      aria-label={`Enable ${src.name} for crawls`}
                      className="w-4 h-4 accent-[#163A63] cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#121212] whitespace-nowrap">
                    {src.name}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-xs font-medium whitespace-nowrap ${
                      resolvedScope === 'international' ? 'text-[#163A63]' : 'text-[#A8442C]'
                    }`}
                  >
                    {resolvedScope === 'international' ? 'International' : 'Moroccan'}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#524E48] whitespace-nowrap">
                    {src.domain}
                  </td>
                  <td className="py-3.5 px-4 text-[#3A3A3A] whitespace-nowrap">
                    {src.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#524E48] capitalize whitespace-nowrap">
                    {src.tier}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#524E48] whitespace-nowrap">
                    {src.language}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteSource(src.id)}
                      className="inline-flex items-center justify-center p-1.5 text-[#66635E] hover:text-[#991B1B] cursor-pointer"
                      aria-label={`Remove source ${src.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
