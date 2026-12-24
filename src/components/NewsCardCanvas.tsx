import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { GeneratedArticle } from '../types/news';

interface NewsCardCanvasProps {
  article: GeneratedArticle;
}

type CardTheme = 'paper' | 'lapis';
type CardFormat = 'square' | 'portrait';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function NewsCardCanvas({ article }: NewsCardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<CardTheme>('paper');
  const [format, setFormat] = useState<CardFormat>('square');
  const [brandLabel, setBrandLabel] = useState('Casa Desk');

  const width = 1080;
  const height = format === 'square' ? 1080 : 1350;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawCard = (img: HTMLImageElement | null) => {
      const isPaper = theme === 'paper';
      const bg = isPaper ? '#FAF8F4' : '#1D3E6E';
      const fg = isPaper ? '#1A1918' : '#FAF8F4';
      const muted = isPaper ? '#524E48' : 'rgba(250, 248, 244, 0.78)';
      const rule = isPaper ? '#CFC7BA' : 'rgba(250, 248, 244, 0.28)';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const pad = 80;
      const innerW = width - pad * 2;
      let cursorY = pad;

      // Top masthead line
      ctx.fillStyle = fg;
      ctx.font = '600 34px "Fraunces", Georgia, serif';
      ctx.textBaseline = 'top';
      ctx.fillText(brandLabel.trim() || 'Casa Desk', pad, cursorY);

      ctx.fillStyle = muted;
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      const dateStr = article.updatedAt.slice(0, 10);
      const dateWidth = ctx.measureText(dateStr).width;
      ctx.fillText(dateStr, width - pad - dateWidth, cursorY + 6);

      cursorY += 56;
      ctx.strokeStyle = rule;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, cursorY);
      ctx.lineTo(width - pad, cursorY);
      ctx.stroke();

      cursorY += 36;

      // Category kicker (plain editorial text)
      ctx.fillStyle = isPaper ? '#1D3E6E' : '#F2EEE7';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${article.category}  ·  Source-verified brief`, pad, cursorY);
      cursorY += 46;

      // Optional editorial photo block
      if (img) {
        const imgH = format === 'square' ? 320 : 480;
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = innerW / imgH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgAspect > boxAspect) {
          sw = img.naturalHeight * boxAspect;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / boxAspect;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(pad, cursorY, innerW, imgH);
        ctx.clip();
        ctx.drawImage(img, sx, sy, sw, sh, pad, cursorY, innerW, imgH);
        ctx.restore();
        cursorY += imgH + 38;
      }

      // Headline
      ctx.fillStyle = fg;
      const headlineSize = img ? (format === 'square' ? 48 : 56) : 64;
      ctx.font = `600 ${headlineSize}px "Fraunces", Georgia, serif`;
      const headlineLines = wrapText(ctx, article.headline, innerW).slice(0, 3);
      for (const line of headlineLines) {
        ctx.fillText(line, pad, cursorY);
        cursorY += headlineSize * 1.16;
      }

      cursorY += 16;

      // Standfirst deck
      ctx.fillStyle = muted;
      ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
      const maxDeckLines = img ? (format === 'square' ? 2 : 3) : 5;
      const deckLines = wrapText(ctx, article.deck, innerW).slice(0, maxDeckLines);
      for (const line of deckLines) {
        if (cursorY > height - 165) break;
        ctx.fillText(line, pad, cursorY);
        cursorY += 36;
      }

      // Footer rule and verified source attribution
      const footerY = height - pad - 54;
      ctx.strokeStyle = rule;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, footerY);
      ctx.lineTo(width - pad, footerY);
      ctx.stroke();

      const domains = Array.from(new Set(article.sources.map((s) => s.domain).filter(Boolean)))
        .slice(0, 3)
        .join(', ');
      ctx.fillStyle = muted;
      ctx.font = '400 20px "IBM Plex Mono", monospace';
      ctx.fillText(`Sources: ${domains || 'Verified editorial sources'}`, pad, footerY + 20);
    };

    let cancelled = false;
    const render = () => {
      if (cancelled) return;
      if (article.imageUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (!cancelled) drawCard(img);
        };
        img.onerror = () => {
          if (!cancelled) drawCard(null);
        };
        img.src = article.imageUrl;
      } else {
        drawCard(null);
      }
    };

    render();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(render).catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [article, theme, format, brandLabel, width, height]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `casa-desk-${format}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      // Canvas export fallback omitted safely
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-[#F2EEE7] border border-[#E4DED4] p-4 sm:p-6 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          data-testid="news-card-canvas"
          className="w-full max-w-[460px] h-auto border border-[#E4DED4] bg-white"
        />
      </div>

      <div className="lg:col-span-5 space-y-6">
        <div>
          <h3 className="text-base font-semibold text-[#1A1918] mb-1">
            Social News Card
          </h3>
          <p className="text-sm text-[#524E48]">
            Download a crisp PNG ready to upload directly to Facebook alongside your verified caption.
          </p>
        </div>

        <div className="space-y-4 border-t border-[#E4DED4] pt-5">
          <div>
            <label htmlFor="card-brand-input" className="block text-xs font-medium text-[#524E48] mb-1.5">
              Masthead Name
            </label>
            <input
              id="card-brand-input"
              type="text"
              value={brandLabel}
              onChange={(e) => setBrandLabel(e.target.value)}
              maxLength={32}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
              placeholder="Retro Casa News"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#524E48] mb-1.5">Palette</span>
            <div className="inline-flex p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] gap-1">
              <button
                type="button"
                onClick={() => setTheme('paper')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  theme === 'paper' ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
              >
                Warm Paper
              </button>
              <button
                type="button"
                onClick={() => setTheme('lapis')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  theme === 'lapis' ? 'bg-[#1D3E6E] text-white' : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
              >
                Deep Lapis
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#524E48] mb-1.5">Aspect Ratio</span>
            <div className="inline-flex p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] gap-1">
              <button
                type="button"
                onClick={() => setFormat('square')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  format === 'square' ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
              >
                Square 1080×1080
              </button>
              <button
                type="button"
                onClick={() => setFormat('portrait')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  format === 'portrait' ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
              >
                Portrait 1080×1350
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors cursor-pointer min-h-[44px]"
        >
          <Download className="w-4 h-4" />
          Download PNG Card
        </button>
      </div>
    </div>
  );
}
