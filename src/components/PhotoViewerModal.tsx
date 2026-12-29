import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, MapPin, Trash2, X } from 'lucide-react';
import { FotoAccertamento } from '../types/accertamento';
import { formatBytes, formatDataOraIt } from '../lib/db';
import { formatCoord, getGoogleMapsUrl } from '../lib/gpsUtils';
import { downloadOriginalPhoto } from '../lib/imageUtils';

interface PhotoViewerModalProps {
  foto: FotoAccertamento[];
  activeIndex: number | null;
  codiceProgressivo?: string;
  onChangeIndex: (index: number | null) => void;
  onRequestDelete: (foto: FotoAccertamento) => void;
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  foto,
  activeIndex,
  codiceProgressivo = 'rilievo',
  onChangeIndex,
  onRequestDelete,
}) => {
  const [savedLabel, setSavedLabel] = useState('');
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowRight' && activeIndex < foto.length - 1) onChangeIndex(activeIndex + 1);
      if (e.key === 'ArrowLeft' && activeIndex > 0) onChangeIndex(activeIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, foto.length, onChangeIndex]);

  if (activeIndex === null || !foto[activeIndex]) return null;
  const current = foto[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0B1320] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Visualizzazione foto a schermo intero"
    >
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
        <div className="min-w-0">
          <div className="text-base font-bold">
            Foto {activeIndex + 1} di {foto.length}
          </div>
          <div className="text-xs text-white/80">
            {current.origine === 'camera' ? 'Scattata dall’app' : 'Importata dalla galleria'} ·{' '}
            {formatDataOraIt(current.scattataAt)}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const name = downloadOriginalPhoto(current, codiceProgressivo, activeIndex);
              setSavedLabel(`Salvata: ${name}`);
              window.setTimeout(() => setSavedLabel(''), 2500);
            }}
            className="flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0A3D82] px-3.5 text-sm font-bold text-white hover:bg-[#072D61] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Salva
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(current)}
            className="flex min-h-[48px] items-center gap-2 rounded-xl bg-[#A61B1B] px-3.5 text-sm font-bold text-white hover:bg-[#821313] whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            Elimina
          </button>
          <button
            type="button"
            onClick={() => onChangeIndex(null)}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-white/25 text-white hover:bg-white/10"
            aria-label="Chiudi visualizzatore"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black p-2">
        <img
          src={current.originalDataUrl}
          alt={`Foto accertamento ${activeIndex + 1}`}
          className="max-h-full max-w-full object-contain"
        />

        {activeIndex > 0 && (
          <button
            type="button"
            onClick={() => onChangeIndex(activeIndex - 1)}
            aria-label="Foto precedente"
            className="absolute left-3 flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white border border-white/30 hover:bg-black"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
        )}

        {activeIndex < foto.length - 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex(activeIndex + 1)}
            aria-label="Foto successiva"
            className="absolute right-3 flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white border border-white/30 hover:bg-black"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        )}
      </div>

      <div className="border-t border-white/15 bg-[#0B1320] px-4 py-3 pb-safe text-sm">
        {savedLabel && (
          <div className="mb-2 text-xs font-bold text-[#86EFAC]">{savedLabel}</div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-xs text-white/90 tabular-nums">
            {current.latitudine !== undefined && current.longitudine !== undefined ? (
              <span>
                GPS {formatCoord(current.latitudine, current.longitudine)}
                {current.precisioneMetri !== undefined ? ` (±${current.precisioneMetri} m)` : ''}
              </span>
            ) : (
              <span>Coordinate GPS non registrate su questo scatto</span>
            )}
            <span className="mx-2 text-white/40">·</span>
            <span>
              Orig. {formatBytes(current.dimensioneOriginaleBytes)} / PDF{' '}
              {formatBytes(current.dimensioneCompressaBytes)}
            </span>
          </div>

          {current.latitudine !== undefined && current.longitudine !== undefined && (
            <a
              href={getGoogleMapsUrl(current.latitudine, current.longitudine)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap"
            >
              <MapPin className="h-4 w-4" />
              Apri mappa
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
