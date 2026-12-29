import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Filter,
  FolderPlus,
  Plus,
  Search,
  Trash2,
  Clock,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { Accertamento, FiltroAccertamenti, STATO_LABEL } from '../types/accertamento';
import { formatDataOraIt } from '../lib/db';

interface ListViewProps {
  items: Accertamento[];
  fotoCounts: Record<string, number>;
  onCreateNew: () => void;
  onEdit: (acc: Accertamento) => void;
  onPreview: (acc: Accertamento) => void;
  onRequestDelete: (acc: Accertamento) => void;
  onLoadDemo: () => void;
  loadingDemo: boolean;
}

export const ListView: React.FC<ListViewProps> = ({
  items,
  fotoCounts,
  onCreateNew,
  onEdit,
  onPreview,
  onRequestDelete,
  onLoadDemo,
  loadingDemo,
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filtro, setFiltro] = useState<FiltroAccertamenti>({
    query: '',
    dataDa: '',
    dataA: '',
    articolo: '',
    stato: 'tutti',
  });

  const filtered = useMemo(() => {
    const q = filtro.query.trim().toLowerCase();
    const art = filtro.articolo.trim().toLowerCase();

    return items.filter((item) => {
      if (filtro.stato !== 'tutti' && item.stato !== filtro.stato) return false;
      if (filtro.dataDa) {
        const d = item.dataOra.slice(0, 10);
        if (d < filtro.dataDa) return false;
      }
      if (filtro.dataA) {
        const d = item.dataOra.slice(0, 10);
        if (d > filtro.dataA) return false;
      }
      if (art) {
        const artMatch =
          item.articolo.toLowerCase().includes(art) ||
          `${item.articolo} ${item.comma}`.toLowerCase().includes(art);
        if (!artMatch) return false;
      }
      if (q) {
        const haystack = [
          item.codiceProgressivo,
          item.luogo,
          item.kmOCivico,
          item.articolo,
          item.comma,
          item.descrizione,
          item.targa,
          item.operatore,
          item.dataOra,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, filtro]);

  const countBozze = items.filter((i) => i.stato === 'bozza').length;
  const countCompletati = items.filter((i) => i.stato === 'completato').length;
  const hasActiveFilters =
    Boolean(filtro.dataDa) || Boolean(filtro.dataA) || Boolean(filtro.articolo) || filtro.stato !== 'tutti' || Boolean(filtro.query);

  const resetFilters = () =>
    setFiltro({ query: '', dataDa: '', dataA: '', articolo: '', stato: 'tutti' });

  return (
    <div className="space-y-6">
      {/* Testata operativa */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0B1320]">
            Accertamenti su strada
          </h1>
          <p className="mt-1 text-[15px] text-[#334155] tabular-nums">
            {items.length} registrati · {countCompletati} completati · {countBozze} bozze · Archivio locale offline
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-6 text-base font-extrabold text-white transition-colors hover:bg-[#072D61] active:scale-[0.99] md:w-auto whitespace-nowrap shrink-0"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
          Nuovo accertamento
        </button>
      </div>

      {/* Barra ricerca e filtri */}
      <div className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#475569]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filtro.query}
              onChange={(e) => setFiltro((f) => ({ ...f, query: e.target.value }))}
              placeholder="Cerca per luogo, articolo, targa o progressivo..."
              aria-label="Cerca accertamenti"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white pl-11 pr-4 text-base font-medium text-[#0B1320] placeholder:text-[#64748B] focus:border-[#0A3D82]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 px-4 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
              showFilters
                ? 'border-[#0A3D82] bg-[#E8F0FB] text-[#0A3D82]'
                : 'border-[#94A3B8] bg-white text-[#0B1320] hover:bg-[#F4F6F9]'
            }`}
          >
            <Filter className="h-5 w-5" aria-hidden="true" />
            Filtri avanzati
          </button>
        </div>

        {/* Segmento stato rapido */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(['tutti', 'bozza', 'completato'] as const).map((st) => {
            const active = filtro.stato === st;
            const label =
              st === 'tutti'
                ? `Tutti (${items.length})`
                : st === 'bozza'
                  ? `Bozze (${countBozze})`
                  : `Completati (${countCompletati})`;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFiltro((f) => ({ ...f, stato: st }))}
                className={`min-h-[44px] rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[#0B1320] text-white'
                    : 'border border-[#CBD5E1] bg-[#F4F6F9] text-[#0B1320] hover:bg-[#E2E8F0]'
                }`}
              >
                {label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-bold text-[#0A3D82] hover:underline whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Azzera filtri
            </button>
          )}
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-bold text-[#0B1320]">Dalla data</label>
              <input
                type="date"
                value={filtro.dataDa}
                onChange={(e) => setFiltro((f) => ({ ...f, dataDa: e.target.value }))}
                className="min-h-[48px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3 text-base font-medium text-[#0B1320]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-[#0B1320]">Alla data</label>
              <input
                type="date"
                value={filtro.dataA}
                onChange={(e) => setFiltro((f) => ({ ...f, dataA: e.target.value }))}
                className="min-h-[48px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3 text-base font-medium text-[#0B1320]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-[#0B1320]">Articolo CdS</label>
              <input
                type="text"
                value={filtro.articolo}
                onChange={(e) => setFiltro((f) => ({ ...f, articolo: e.target.value }))}
                placeholder="Es. 158 o 7"
                className="min-h-[48px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3 text-base font-medium text-[#0B1320]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Elenco o stato vuoto */}
      {items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#94A3B8] bg-white px-6 py-12 text-center">
          <FolderPlus className="mx-auto h-12 w-12 text-[#0A3D82]" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-extrabold text-[#0B1320]">
            Nessun accertamento in archivio
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-[#334155]">
            Crea il primo verbale di accertamento con GPS automatico, almeno 4 foto e report PDF A4
            pronto per Email o WhatsApp. Tutto resta salvato nella memoria privata del dispositivo.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCreateNew}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-5 text-center text-base font-extrabold text-white hover:bg-[#072D61] sm:w-auto"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              Inizia nuovo accertamento
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              disabled={loadingDemo}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-5 text-center text-base font-bold text-[#0B1320] hover:bg-[#F4F6F9] disabled:opacity-60 sm:w-auto"
            >
              {loadingDemo ? 'Creazione esempio...' : 'Carica esempio dimostrativo'}
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#CBD5E1] bg-white px-6 py-10 text-center">
          <p className="text-lg font-bold text-[#0B1320]">
            Nessun risultato corrisponde ai filtri selezionati.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 min-h-[48px] rounded-xl border-2 border-[#0A3D82] px-5 text-base font-bold text-[#0A3D82] hover:bg-[#E8F0FB]"
          >
            Mostra tutti gli accertamenti
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((acc) => {
            const nFoto = fotoCounts[acc.id] ?? 0;
            const isComplete = acc.stato === 'completato';
            return (
              <article
                key={acc.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border-2 border-[#CBD5E1] bg-white p-4 sm:p-5 transition-colors hover:border-[#0B1320]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-[#334155]">
                        <span className="font-mono font-bold text-[#0B1320] tabular-nums">
                          {acc.codiceProgressivo}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDataOraIt(acc.dataOra)}</span>
                      </div>
                      <h2 className="mt-1.5 text-xl font-extrabold text-[#0B1320] leading-snug">
                        {acc.luogo || 'Luogo non ancora inserito'}
                        {acc.kmOCivico ? `, ${acc.kmOCivico}` : ''}
                      </h2>
                    </div>

                    <div
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold ${
                        isComplete
                          ? 'bg-[#E7F5EE] text-[#0F6D3F]'
                          : 'bg-[#FEF3DC] text-[#8A4B00]'
                      }`}
                    >
                      {isComplete ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      {STATO_LABEL[acc.stato]}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-medium text-[#334155]">
                    <span className="font-bold text-[#0B1320]">
                      {acc.articolo
                        ? `Art. ${acc.articolo}${acc.comma ? ` c.${acc.comma}` : ''} CdS`
                        : 'Articolo da indicare'}
                    </span>
                    {acc.targa && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-bold text-[#0B1320] uppercase">
                          {acc.targa}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span
                      className={`tabular-nums font-bold ${
                        nFoto >= 4 ? 'text-[#0F6D3F]' : 'text-[#8A4B00]'
                      }`}
                    >
                      {nFoto} foto {nFoto < 4 ? '(min. 4)' : ''}
                    </span>
                  </div>

                  {acc.descrizione && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#334155]">
                      {acc.descrizione}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#E2E8F0] pt-4">
                  <button
                    type="button"
                    onClick={() => onEdit(acc)}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border-2 border-[#0B1320] bg-white px-2 sm:px-3 text-[13px] sm:text-sm font-bold text-[#0B1320] hover:bg-[#F4F6F9] whitespace-nowrap"
                  >
                    <span>Modifica</span>
                    <ChevronRight className="hidden h-4 w-4 shrink-0 min-[400px]:inline" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreview(acc)}
                    className="flex min-h-[48px] min-w-0 flex-[1.15] items-center justify-center gap-1.5 rounded-xl bg-[#0A3D82] px-2 sm:px-3 text-[13px] sm:text-sm font-bold text-white hover:bg-[#072D61] whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="max-[359px]:hidden">Report </span>PDF
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(acc)}
                    aria-label={`Elimina accertamento ${acc.codiceProgressivo}`}
                    className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border-2 border-[#FDEAEA] bg-[#FDEAEA] text-[#A61B1B] hover:border-[#A61B1B]"
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
