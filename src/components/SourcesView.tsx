import React, { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { normalizeDomain } from '../utils/verification';
import type { NewsCategory, TrustedSource, TrustTier } from '../types/news';

interface SourcesViewProps {
  sources: TrustedSource[];
  onAddSource: (source: TrustedSource) => void;
  onToggleSource: (sourceId: string) => void;
  onDeleteSource: (sourceId: string) => void;
}

const CATEGORIES: NewsCategory[] = [
  'Morocco Brief',
  'Casablanca & Heritage',
  'Tech & AI',
  'Football & 2030',
  'Business & E-Commerce',
];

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
  const [error, setError] = useState<string | null>(null);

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
      enabled: true,
    });

    setName('');
    setDomainInput('');
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="border-b border-[#E4DED4] pb-6 space-y-2">
        <h1 className="font-serif-display text-3xl md:text-4xl font-medium text-[#1A1918]">
          Trusted News Sources
        </h1>
        <p className="text-sm text-[#524E48] max-w-2xl">
          Enabled domains are prioritized whenever you crawl the web for fresh stories. Keep primary Moroccan newsrooms and global wire services active for stronger cross-checking.
        </p>
      </div>

      {/* Add Source Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E4DED4] p-6 space-y-4" noValidate>
        <h2 className="text-base font-semibold text-[#1A1918]">Add a Publication</h2>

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
              placeholder="e.g. Challenge"
              className="w-full px-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="source-domain" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Domain
            </label>
            <input
              id="source-domain"
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="challenge.ma"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="source-category" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Beat
            </label>
            <select
              id="source-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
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
                className="w-full px-2.5 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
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
                className="w-full px-2.5 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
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
          <div
            role="alert"
            className="flex items-center gap-2 text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Source
          </button>
        </div>
      </form>

      {/* Sources Directory Table */}
      <div className="overflow-x-auto border border-[#E4DED4] bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E4DED4] bg-[#FAF8F4] text-xs font-medium text-[#524E48]">
              <th className="py-3 px-4">Active</th>
              <th className="py-3 px-4">Publication</th>
              <th className="py-3 px-4">Domain</th>
              <th className="py-3 px-4">Beat</th>
              <th className="py-3 px-4">Tier</th>
              <th className="py-3 px-4">Language</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DED4] text-sm">
            {sources.map((src) => (
              <tr key={src.id} className="hover:bg-[#FAF8F4]/60">
                <td className="py-3.5 px-4">
                  <input
                    type="checkbox"
                    checked={src.enabled}
                    onChange={() => onToggleSource(src.id)}
                    aria-label={`Enable ${src.name} for crawls`}
                    className="w-4 h-4 accent-[#1D3E6E] cursor-pointer"
                  />
                </td>
                <td className="py-3.5 px-4 font-medium text-[#1A1918] whitespace-nowrap">
                  {src.name}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-[#524E48] whitespace-nowrap">
                  {src.domain}
                </td>
                <td className="py-3.5 px-4 text-[#524E48] whitespace-nowrap">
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
                    className="inline-flex items-center justify-center p-1.5 text-[#6B655D] hover:text-[#991B1B] cursor-pointer"
                    aria-label={`Remove source ${src.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
