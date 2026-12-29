import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  LocateFixed,
  MapPin,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Accertamento,
  FotoAccertamento,
  LATO_STRADA_LABEL,
  LatoStrada,
  TIPO_STRADA_LABEL,
  TipoStrada,
} from '../types/accertamento';
import {
  deleteFoto,
  formatBytes,
  formatDataOraIt,
  saveAccertamento,
  saveFoto,
} from '../lib/db';
import {
  formatCoord,
  getGoogleMapsUrl,
  rilevaPosizioneGps,
  SOGLIA_PRECISIONE_SCARSA_METRI,
} from '../lib/gpsUtils';
import {
  buildFotoFromDataUrl,
  buildFotoFromFile,
  downloadAllPhotosAsZip,
  downloadOriginalPhoto,
} from '../lib/imageUtils';
import { CameraModal } from './CameraModal';
import { PhotoViewerModal } from './PhotoViewerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface FormViewProps {
  initial: Accertamento;
  initialFoto: FotoAccertamento[];
  isNew: boolean;
  onSaved: (acc: Accertamento, foto: FotoAccertamento[]) => void;
  onOpenPreview: (acc: Accertamento, foto: FotoAccertamento[]) => void;
  onBack: () => void;
}

export const FormView: React.FC<FormViewProps> = ({
  initial,
  initialFoto,
  isNew,
  onSaved,
  onOpenPreview,
  onBack,
}) => {
  const [form, setForm] = useState<Accertamento>(initial);
  const [foto, setFoto] = useState<FotoAccertamento[]>(initialFoto);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'err'; testo: string } | null>(null);
  const [fotoFeedback, setFotoFeedback] = useState<{
    titolo: string;
    dettaglio: string;
    completo: boolean;
  } | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [fotoToDelete, setFotoToDelete] = useState<FotoAccertamento | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const gpsAutoStartedRef = useRef(false);

  const fetchGps = async (applyAddressIfEmpty: boolean) => {
    setGpsLoading(true);
    setGpsError('');
    const result = await rilevaPosizioneGps();
    setGpsLoading(false);

    if (result.ok) {
      setForm((prev) => {
        const nextLuogo =
          applyAddressIfEmpty && !prev.luogo.trim() && result.posizione.indirizzoProposto
            ? result.posizione.indirizzoProposto
            : prev.luogo;
        return {
          ...prev,
          luogo: nextLuogo,
          gps: result.posizione,
        };
      });
    } else {
      setGpsError(result.messaggio);
    }
  };

  // Rilevamento GPS automatico all'apertura di un nuovo accertamento
  useEffect(() => {
    if (isNew && !form.gps && !gpsAutoStartedRef.current) {
      gpsAutoStartedRef.current = true;
      fetchGps(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildFotoStatusFeedback = (labelAzione: string, totalCount: number) => {
    const remaining = Math.max(0, 4 - totalCount);
    return {
      titolo: `${labelAzione} (${totalCount} foto salvate)`,
      dettaglio:
        remaining > 0
          ? `Ne ${remaining === 1 ? 'manca ancora 1' : `mancano ancora ${remaining}`} per raggiungere il minimo di 4.`
          : 'Minimo di 4 foto raggiunto. Puoi aggiungerne altre se necessario.',
      completo: remaining === 0,
    };
  };

  const handleCameraCapture = async (dataUrl: string) => {
    const nextOrder = foto.length + 1;
    const newFoto = await buildFotoFromDataUrl({
      dataUrl,
      accertamentoId: form.id,
      ordine: nextOrder,
      origine: 'camera',
      gps: form.gps,
    });
    await saveFoto(newFoto);
    let updatedTotal = nextOrder;
    setFoto((prev) => {
      updatedTotal = prev.length + 1;
      return [...prev, newFoto];
    });
    const status = buildFotoStatusFeedback(`Foto ${updatedTotal} acquisita`, updatedTotal);
    setFotoFeedback(status);
    setFeedback({ tipo: 'ok', testo: `${status.titolo}. ${status.dettaglio}` });
  };

  const handleCameraFallbackFile = async (file: File) => {
    const nextOrder = foto.length + 1;
    const newFoto = await buildFotoFromFile({
      file,
      accertamentoId: form.id,
      ordine: nextOrder,
      origine: 'camera',
      gps: form.gps,
    });
    await saveFoto(newFoto);
    let updatedTotal = nextOrder;
    setFoto((prev) => {
      updatedTotal = prev.length + 1;
      return [...prev, newFoto];
    });
    setCameraOpen(false);
    const status = buildFotoStatusFeedback(`Foto ${updatedTotal} acquisita`, updatedTotal);
    setFotoFeedback(status);
    setFeedback({ tipo: 'ok', testo: `${status.titolo}. ${status.dettaglio}` });
  };

  const handleGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const added: FotoAccertamento[] = [];
    let order = foto.length;
    for (const file of files) {
      order += 1;
      const f = await buildFotoFromFile({
        file,
        accertamentoId: form.id,
        ordine: order,
        origine: 'galleria',
        gps: null,
      });
      await saveFoto(f);
      added.push(f);
    }
    const updatedTotal = foto.length + added.length;
    setFoto((prev) => [...prev, ...added]);
    const label =
      added.length === 1 ? '1 foto importata dalla galleria' : `${added.length} foto importate dalla galleria`;
    const status = buildFotoStatusFeedback(label, updatedTotal);
    setFotoFeedback(status);
    setFeedback({
      tipo: 'ok',
      testo: `${status.titolo}. ${status.dettaglio}`,
    });
    e.target.value = '';
  };

  const confirmDeleteFoto = async () => {
    if (!fotoToDelete) return;
    await deleteFoto(fotoToDelete.id);
    setFoto((prev) => prev.filter((item) => item.id !== fotoToDelete.id));
    setViewerIndex(null);
    setFotoToDelete(null);
  };

  const handleDownloadAllPhotos = async () => {
    if (foto.length === 0) return;
    const zipName = await downloadAllPhotosAsZip(foto, form.codiceProgressivo);
    setFeedback({
      tipo: 'ok',
      testo: `Tutte le ${foto.length} foto originali salvate sul dispositivo (${zipName}).`,
    });
  };

  const persist = async (statoOverride?: 'bozza' | 'completato'): Promise<Accertamento | null> => {
    const targetStato = statoOverride ?? form.stato;

    if (targetStato === 'completato') {
      if (!form.luogo.trim()) {
        setFeedback({ tipo: 'err', testo: 'Inserisci il luogo (strada o via) prima di completare.' });
        return null;
      }
      if (!form.articolo.trim()) {
        setFeedback({ tipo: 'err', testo: 'Inserisci l’articolo violato prima di completare.' });
        return null;
      }
      if (foto.length < 4) {
        setFeedback({
          tipo: 'err',
          testo: `Per completare l’accertamento servono almeno 4 foto (attuali: ${foto.length}). Puoi comunque salvare come Bozza.`,
        });
        return null;
      }
    }

    setSaving(true);
    setFeedback(null);
    const updated: Accertamento = {
      ...form,
      targa: form.targa.trim().toUpperCase(),
      stato: targetStato,
      aggiornatoAt: new Date().toISOString(),
    };
    await saveAccertamento(updated);
    setForm(updated);
    setSaving(false);
    return updated;
  };

  const handleSave = async (statoTarget: 'bozza' | 'completato') => {
    const saved = await persist(statoTarget);
    if (!saved) return;
    onSaved(saved, foto);
    setFeedback({
      tipo: 'ok',
      testo:
        statoTarget === 'completato'
          ? 'Accertamento salvato come COMPLETATO.'
          : 'Bozza salvata nella memoria locale.',
    });
  };

  const handleGoPreview = async () => {
    const saved = await persist();
    if (!saved) return;
    onOpenPreview(saved, foto);
  };

  const poorPrecision =
    form.gps !== null && form.gps.precisioneMetri > SOGLIA_PRECISIONE_SCARSA_METRI;

  return (
    <div className="space-y-6 pb-8">
      {/* Barra superiore form */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-[#94A3B8] bg-white text-[#0B1320] hover:bg-[#F4F6F9]"
            aria-label="Torna all'elenco"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <div className="font-mono text-sm font-bold text-[#0A3D82] tabular-nums">
              Progressivo N. {form.codiceProgressivo}
            </div>
            <h1 className="text-2xl font-extrabold text-[#0B1320]">
              {isNew ? 'Nuovo accertamento' : 'Modifica accertamento'}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoPreview}
          disabled={saving}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] px-5 text-base font-extrabold text-[#0A3D82] hover:bg-[#D5E4F9] whitespace-nowrap"
        >
          <FileText className="h-5 w-5" />
          Anteprima PDF
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.tipo === 'err' ? 'alert' : 'status'}
          className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-[15px] font-bold ${
            feedback.tipo === 'ok'
              ? 'border-[#0F6D3F] bg-[#E7F5EE] text-[#0F6D3F]'
              : 'border-[#A61B1B] bg-[#FDEAEA] text-[#A61B1B]'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <span>{feedback.testo}</span>
        </div>
      )}

      {/* Sezione GPS */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1320]">Posizione GPS del rilievo</h2>
            <p className="text-sm text-[#334155]">
              Rilevamento automatico con latitudine, longitudine, precisione e indirizzo proposto.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchGps(true)}
            disabled={gpsLoading}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#0B1320] px-4 text-sm font-bold text-white hover:bg-[#1E293B] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <LocateFixed className="h-5 w-5" />
            {gpsLoading ? 'Rilevamento GPS...' : 'Aggiorna posizione'}
          </button>
        </div>

        {gpsError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border-2 border-[#8A4B00] bg-[#FEF3DC] p-3.5 text-sm font-bold text-[#8A4B00]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}

        {form.gps ? (
          <div className="mt-4 space-y-3">
            {poorPrecision && (
              <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#8A4B00] bg-[#FEF3DC] px-3.5 py-2.5 text-sm font-bold text-[#8A4B00]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  Precisione GPS scarsa (±{form.gps.precisioneMetri} m). Spostati all’aperto e tocca
                  “Aggiorna posizione”.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F4F6F9] p-3">
                <div className="text-xs font-bold text-[#475569]">Coordinate (WGS84)</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#0B1320] tabular-nums">
                  {formatCoord(form.gps.latitudine, form.gps.longitudine)}
                </div>
              </div>
              <div className="rounded-xl bg-[#F4F6F9] p-3">
                <div className="text-xs font-bold text-[#475569]">Precisione</div>
                <div
                  className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                    poorPrecision ? 'text-[#8A4B00]' : 'text-[#0F6D3F]'
                  }`}
                >
                  ± {form.gps.precisioneMetri} metri
                </div>
              </div>
              <div className="rounded-xl bg-[#F4F6F9] p-3">
                <div className="text-xs font-bold text-[#475569]">Ora rilevamento</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#0B1320] tabular-nums">
                  {formatDataOraIt(form.gps.rilevataAt)}
                </div>
              </div>
            </div>

            {form.gps.indirizzoProposto && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#334155]">
                <span>
                  Indirizzo proposto: <strong className="text-[#0B1320]">{form.gps.indirizzoProposto}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      luogo: prev.gps?.indirizzoProposto || prev.luogo,
                    }))
                  }
                  className="min-h-[40px] rounded-lg border border-[#0A3D82] px-3 text-xs font-bold text-[#0A3D82] hover:bg-[#E8F0FB]"
                >
                  Copia nel campo Luogo
                </button>
              </div>
            )}

            <a
              href={getGoogleMapsUrl(form.gps.latitudine, form.gps.longitudine)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#0A3D82] bg-white px-4 text-sm font-bold text-[#0A3D82] hover:bg-[#E8F0FB]"
            >
              <MapPin className="h-4 w-4" />
              Apri posizione su mappa
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : (
          !gpsLoading &&
          !gpsError && (
            <p className="mt-3 text-sm font-medium text-[#475569]">
              Nessuna coordinata acquisita. Premi “Aggiorna posizione” per rilevare il GPS.
            </p>
          )
        )}
      </section>

      {/* Sezione Dati principali */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold text-[#0B1320]">Dati dell’accertamento</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="dataOra" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Data e ora accertamento
            </label>
            <input
              id="dataOra"
              type="datetime-local"
              value={form.dataOra}
              onChange={(e) => setForm((prev) => ({ ...prev, dataOra: e.target.value }))}
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-semibold text-[#0B1320]"
            />
          </div>

          <div>
            <label htmlFor="operatore" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Nome o matricola operatore
            </label>
            <input
              id="operatore"
              type="text"
              value={form.operatore}
              onChange={(e) => setForm((prev) => ({ ...prev, operatore: e.target.value }))}
              placeholder="Es. Ag. M. Rossi (Matr. 412)"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
        </div>

        {/* Tipo strada */}
        <div>
          <span className="mb-1.5 block text-sm font-bold text-[#0B1320]">Tipo di strada</span>
          <div className="grid grid-cols-2 gap-2.5">
            {(['urbana', 'extraurbana'] as TipoStrada[]).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, tipoStrada: tipo }))}
                className={`min-h-[52px] rounded-xl border-2 px-4 text-base font-bold transition-colors ${
                  form.tipoStrada === tipo
                    ? 'border-[#0A3D82] bg-[#0A3D82] text-white'
                    : 'border-[#94A3B8] bg-white text-[#0B1320] hover:bg-[#F4F6F9]'
                }`}
              >
                {TIPO_STRADA_LABEL[tipo]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px]">
          <div>
            <label htmlFor="luogo" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Luogo (strada o via)
            </label>
            <input
              id="luogo"
              type="text"
              value={form.luogo}
              onChange={(e) => setForm((prev) => ({ ...prev, luogo: e.target.value }))}
              placeholder="Es. Via Giuseppe Garibaldi o SP 12"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>

          <div>
            <label htmlFor="kmOCivico" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Km o n. civico
            </label>
            <input
              id="kmOCivico"
              type="text"
              value={form.kmOCivico}
              onChange={(e) => setForm((prev) => ({ ...prev, kmOCivico: e.target.value }))}
              placeholder={form.tipoStrada === 'extraurbana' ? 'Es. Km 14+300' : 'Es. Civ. 24'}
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
        </div>

        {/* Lato della strada */}
        <div>
          <span className="mb-1.5 block text-sm font-bold text-[#0B1320]">Lato della strada</span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(['destro', 'sinistro', 'centro_carreggiata'] as LatoStrada[]).map((lato) => (
              <button
                key={lato}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, latoStrada: lato }))}
                className={`min-h-[52px] rounded-xl border-2 px-3 text-[15px] font-bold transition-colors ${
                  form.latoStrada === lato
                    ? 'border-[#0A3D82] bg-[#E8F0FB] text-[#0A3D82]'
                    : 'border-[#94A3B8] bg-white text-[#0B1320] hover:bg-[#F4F6F9]'
                }`}
              >
                {LATO_STRADA_LABEL[lato]}
              </button>
            ))}
          </div>
        </div>

        {form.tipoStrada === 'extraurbana' && (
          <div>
            <label htmlFor="direzione" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Direzione di marcia (strada extraurbana)
            </label>
            <input
              id="direzione"
              type="text"
              value={form.direzioneMarcia}
              onChange={(e) => setForm((prev) => ({ ...prev, direzioneMarcia: e.target.value }))}
              placeholder="Es. Direzione Nord / verso Bologna"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
        )}
      </section>

      {/* Sezione Violazione */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold text-[#0B1320]">
          Ipotesi di violazione al Codice della Strada
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="articolo" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Articolo violato
            </label>
            <input
              id="articolo"
              type="text"
              value={form.articolo}
              onChange={(e) => setForm((prev) => ({ ...prev, articolo: e.target.value }))}
              placeholder="Es. 158"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-lg font-bold text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="comma" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Comma
            </label>
            <input
              id="comma"
              type="text"
              value={form.comma}
              onChange={(e) => setForm((prev) => ({ ...prev, comma: e.target.value }))}
              placeholder="Es. 1 lett. f"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-lg font-bold text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="targa" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Targa veicolo (facoltativa)
            </label>
            <input
              id="targa"
              type="text"
              value={form.targa}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, targa: e.target.value.toUpperCase() }))
              }
              placeholder="Es. AB 123 CD"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-lg font-bold uppercase tracking-wider text-[#0B1320]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="descrizione" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
            Breve descrizione dell’infrazione
          </label>
          <textarea
            id="descrizione"
            rows={3}
            value={form.descrizione}
            onChange={(e) => setForm((prev) => ({ ...prev, descrizione: e.target.value }))}
            placeholder="Descrivi brevemente i fatti rilevati sul posto..."
            className="w-full rounded-xl border-2 border-[#94A3B8] bg-white p-3.5 text-base font-medium leading-relaxed text-[#0B1320]"
          />
        </div>
      </section>

      {/* Sezione Fotografie */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1320]">
              Fotografie del rilievo ({foto.length} / min. 4)
            </h2>
            <p className="text-sm text-[#334155]">
              Originali conservati in memoria privata; copie compresse generate automaticamente per il PDF.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-lg px-3 py-1.5 text-sm font-extrabold tabular-nums ${
              foto.length >= 4
                ? 'bg-[#E7F5EE] text-[#0F6D3F]'
                : 'bg-[#FEF3DC] text-[#8A4B00]'
            }`}
          >
            {foto.length >= 4 ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {foto.length >= 4
              ? 'Minimo raggiunto'
              : 4 - foto.length === 1
                ? 'Manca 1 foto'
                : `Mancano ${4 - foto.length} foto`}
          </span>
        </div>

        {/* Barra di avanzamento delle 4 foto minime */}
        <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-3.5 space-y-2">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {[1, 2, 3, 4].map((slot) => {
              const done = foto.length >= slot;
              return (
                <div
                  key={slot}
                  className={`flex min-h-[48px] min-w-0 flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-lg border-2 px-1 py-1 text-xs sm:text-sm font-extrabold tabular-nums transition-colors ${
                    done
                      ? 'border-[#0F6D3F] bg-[#E7F5EE] text-[#0F6D3F]'
                      : 'border-dashed border-[#94A3B8] bg-white text-[#64748B]'
                  }`}
                >
                  {done && <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />}
                  <span className="whitespace-nowrap">Foto {slot}</span>
                </div>
              );
            })}
          </div>
          <p
            className={`text-sm font-bold tabular-nums ${
              foto.length >= 4 ? 'text-[#0F6D3F]' : 'text-[#8A4B00]'
            }`}
          >
            {foto.length >= 4
              ? `Minimo obbligatorio completato (${foto.length} foto acquisite). Puoi aggiungerne altre.`
              : `Rimanenti per il minimo: ${4 - foto.length} ${
                  4 - foto.length === 1 ? 'foto' : 'foto'
                } su 4 (${foto.length} già acquisite).`}
          </p>
        </div>

        {/* Feedback immediato acquisizione foto dentro la sezione */}
        {fotoFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-xl border-2 px-4 py-3 text-sm ${
              fotoFeedback.completo
                ? 'border-[#0F6D3F] bg-[#E7F5EE] text-[#0F6D3F]'
                : 'border-[#0A3D82] bg-[#E8F0FB] text-[#0A3D82]'
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-extrabold">{fotoFeedback.titolo}</div>
              <div className="font-medium">{fotoFeedback.dettaglio}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-4 text-base font-extrabold text-white hover:bg-[#072D61]"
          >
            <Camera className="h-6 w-6" />
            Scatta foto
          </button>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleGalleryFiles}
          />
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-4 text-base font-extrabold text-[#0B1320] hover:bg-[#F4F6F9]"
          >
            <ImagePlus className="h-6 w-6" />
            Scegli dalla galleria
          </button>
        </div>

        {foto.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadAllPhotos}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] px-4 text-sm font-extrabold text-[#0A3D82] hover:bg-[#D5E4F9]"
          >
            <Download className="h-4 w-4" />
            Salva tutte le {foto.length} foto sul telefono (.zip)
          </button>
        )}

        {foto.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center text-sm font-medium text-[#475569]">
            Nessuna foto ancora allegata. Scatta almeno 4 foto (panoramica, posizione veicolo,
            segnaletica e dettaglio targa).
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {foto.map((f, idx) => (
              <div
                key={f.id}
                className="overflow-hidden rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC]"
              >
                <button
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  className="block w-full aspect-[4/3] overflow-hidden bg-black focus:outline-none"
                  aria-label={`Apri foto ${idx + 1} a schermo intero`}
                >
                  <img
                    src={f.pdfCompressedDataUrl || f.originalDataUrl}
                    alt={`Rilievo fotografico ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="space-y-2 p-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0B1320] truncate">
                      Foto {idx + 1} · {f.origine === 'camera' ? 'App' : 'Galleria'}
                    </div>
                    <div className="font-mono text-[11px] text-[#475569] truncate tabular-nums">
                      {formatBytes(f.dimensioneCompressaBytes)} PDF
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const fileName = downloadOriginalPhoto(f, form.codiceProgressivo, idx);
                        setFeedback({ tipo: 'ok', testo: `Foto ${idx + 1} salvata: ${fileName}` });
                      }}
                      aria-label={`Salva foto ${idx + 1} sul telefono`}
                      className="flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#E8F0FB] text-[#0A3D82] hover:bg-[#D5E4F9]"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFotoToDelete(f)}
                      aria-label={`Elimina foto ${idx + 1}`}
                      className="flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#FDEAEA] text-[#A61B1B] hover:bg-[#FBD5D5]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Azioni salvataggio */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => handleSave('bozza')}
          disabled={saving}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-5 text-base font-extrabold text-[#0B1320] hover:bg-[#F4F6F9] disabled:opacity-60"
        >
          <Save className="h-5 w-5" />
          Salva bozza
        </button>

        <button
          type="button"
          onClick={() => handleSave('completato')}
          disabled={saving}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#0F6D3F] px-5 text-base font-extrabold text-white hover:bg-[#0A532F] disabled:opacity-60"
        >
          <CheckCircle2 className="h-5 w-5" />
          Salva completato
        </button>

        <button
          type="button"
          onClick={handleGoPreview}
          disabled={saving}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-5 text-base font-extrabold text-white hover:bg-[#072D61] disabled:opacity-60"
        >
          <FileText className="h-5 w-5" />
          Report PDF e invio
        </button>
      </div>

      <CameraModal
        open={cameraOpen}
        gps={form.gps}
        codiceProgressivo={form.codiceProgressivo}
        fotoCount={foto.length}
        minFoto={4}
        lastPhotoPreview={
          foto.length > 0
            ? foto[foto.length - 1].pdfCompressedDataUrl || foto[foto.length - 1].originalDataUrl
            : undefined
        }
        onCapture={handleCameraCapture}
        onFallbackFile={handleCameraFallbackFile}
        onClose={() => setCameraOpen(false)}
      />

      <PhotoViewerModal
        foto={foto}
        activeIndex={viewerIndex}
        codiceProgressivo={form.codiceProgressivo}
        onChangeIndex={setViewerIndex}
        onRequestDelete={(f) => setFotoToDelete(f)}
      />

      <ConfirmDialog
        open={Boolean(fotoToDelete)}
        title="Eliminare questa foto?"
        description="La foto verrà rimossa definitivamente dalla memoria privata del dispositivo e non comparirà nel report PDF."
        confirmLabel="Elimina foto"
        tone="danger"
        onConfirm={confirmDeleteFoto}
        onCancel={() => setFotoToDelete(null)}
      />
    </div>
  );
};
