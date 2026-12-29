import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Mail,
  MessageCircle,
  Share2,
} from 'lucide-react';
import {
  Accertamento,
  FotoAccertamento,
  ImpostazioniApp,
  LATO_STRADA_LABEL,
  STATO_LABEL,
  TIPO_STRADA_LABEL,
} from '../types/accertamento';
import { formatDataOraIt, saveAccertamento } from '../lib/db';
import { formatCoord, getGoogleMapsUrl } from '../lib/gpsUtils';
import {
  downloadBlob,
  generateAccertamentoPdf,
} from '../lib/pdfGenerator';
import { downloadAllPhotosAsZip } from '../lib/imageUtils';
import {
  buildMailtoUrl,
  buildReportSummaryText,
  buildWhatsAppTextUrl,
  copySummaryToClipboard,
  shareWithNativeSheet,
} from '../lib/shareUtils';
import { SignaturePad } from './SignaturePad';
import { ConfirmDialog } from './ConfirmDialog';

interface ReportPreviewViewProps {
  accertamento: Accertamento;
  foto: FotoAccertamento[];
  settings: ImpostazioniApp;
  onAccertamentoChange: (updated: Accertamento) => void;
  onBack: () => void;
  onEdit: () => void;
}

type PendingAction = 'email' | 'whatsapp' | 'whatsapp_business' | 'share' | null;

export const ReportPreviewView: React.FC<ReportPreviewViewProps> = ({
  accertamento,
  foto,
  settings,
  onAccertamentoChange,
  onBack,
  onEdit,
}) => {
  const [includiFotoSingole, setIncludiFotoSingole] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const summaryText = useMemo(
    () => buildReportSummaryText(accertamento, foto.length, settings),
    [accertamento, foto.length, settings]
  );

  const photoPages = useMemo(() => {
    const pages: FotoAccertamento[][] = [];
    for (let i = 0; i < foto.length; i += 4) {
      pages.push(foto.slice(i, i + 4));
    }
    return pages;
  }, [foto]);

  const totalPages = 1 + photoPages.length;

  const handleSignatureChange = async (dataUrl: string | undefined) => {
    const updated: Accertamento = {
      ...accertamento,
      firmaOperatoreDataUrl: dataUrl,
      aggiornatoAt: new Date().toISOString(),
    };
    await saveAccertamento(updated);
    onAccertamentoChange(updated);
  };

  const handleDownloadPdf = async () => {
    setGenerating(true);
    setNotice('');
    try {
      const pdf = await generateAccertamentoPdf(accertamento, foto, settings);
      downloadBlob(pdf.blob, pdf.fileName);
      setNotice(`PDF salvato: ${pdf.fileName} (${pdf.pageCount} pagine A4).`);
    } catch {
      setNotice('Errore durante la generazione del PDF. Riprova.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyText = async () => {
    const ok = await copySummaryToClipboard(summaryText);
    if (ok) {
      setCopied(true);
      setNotice('Riepilogo testuale copiato negli appunti.');
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setNotice('Impossibile copiare automaticamente: seleziona il testo dal riquadro.');
    }
  };

  const executeConfirmedSend = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;

    setGenerating(true);
    setNotice('');
    try {
      const pdf = await generateAccertamentoPdf(accertamento, foto, settings);

      if (action === 'share' || action === 'whatsapp' || action === 'whatsapp_business') {
        const res = await shareWithNativeSheet({
          accertamento,
          pdf,
          foto,
          includiFotoSingole,
          settings,
        });
        setNotice(res.messaggio);
        if (res.metodo === 'fallback' && (action === 'whatsapp' || action === 'whatsapp_business')) {
          await copySummaryToClipboard(summaryText);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2500);
        }
      } else if (action === 'email') {
        const res = await shareWithNativeSheet({
          accertamento,
          pdf,
          foto,
          includiFotoSingole,
          settings,
        });
        if (res.metodo === 'fallback') {
          window.location.href = buildMailtoUrl(accertamento, foto.length, settings);
          setNotice(
            `PDF "${pdf.fileName}" scaricato sul dispositivo e bozza Email aperta con oggetto e testo precompilati. Allega il PDF (e le foto se richieste) prima di inviare.`
          );
        } else {
          setNotice(res.messaggio);
        }
      }
    } catch {
      setNotice('Errore durante la preparazione del report per l’invio.');
    } finally {
      setGenerating(false);
    }
  };

  const getConfirmCopy = (action: PendingAction) => {
    const fotoLabel = includiFotoSingole && foto.length > 0 ? ` + ${foto.length} foto singole` : '';
    if (action === 'email') {
      return {
        title: 'Confermi invio via Email?',
        desc: `Verrà preparato il PDF "${accertamento.codiceProgressivo}"${fotoLabel} con oggetto e testo precompilati. Potrai verificare il destinatario prima dell’invio effettivo.`,
      };
    }
    if (action === 'whatsapp' || action === 'whatsapp_business') {
      const appName = action === 'whatsapp_business' ? 'WhatsApp Business' : 'WhatsApp';
      return {
        title: `Confermi condivisione su ${appName}?`,
        desc: `Verranno condivisi il PDF A4${fotoLabel} e il riepilogo testuale tramite il pannello di condivisione del dispositivo. Sceglierai tu il destinatario. Se l’app non riceve il testo insieme al file, potrai copiarlo o inviarlo separatamente.`,
      };
    }
    return {
      title: 'Confermi condivisione report?',
      desc: `Verrà generato il PDF A4 dell’accertamento ${accertamento.codiceProgressivo}${fotoLabel} per la condivisione.`,
    };
  };

  const confirmCopy = getConfirmCopy(pendingAction);

  return (
    <div className="space-y-6 pb-8">
      {/* Barra superiore */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 border-[#94A3B8] bg-white text-[#0B1320] hover:bg-[#F4F6F9]"
            aria-label="Torna indietro"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <div className="font-mono text-sm font-bold text-[#0A3D82] tabular-nums">
              Accertamento N. {accertamento.codiceProgressivo} · {totalPages}{' '}
              {totalPages === 1 ? 'pagina A4' : 'pagine A4'}
            </div>
            <h1 className="text-2xl font-extrabold text-[#0B1320]">
              Anteprima report PDF e invio
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-4 text-sm font-bold text-[#0B1320] hover:bg-[#F4F6F9] whitespace-nowrap"
        >
          <Edit3 className="h-4 w-4" />
          Modifica dati
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] px-4 py-3 text-sm font-bold text-[#0A3D82] no-print"
        >
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        {/* Colonna sinistra: Anteprima fedele pagine A4 */}
        <div className="space-y-6">
          {/* Pagina 1 */}
          <article className="mx-auto w-full max-w-[794px] rounded-xl border-2 border-[#94A3B8] bg-white p-6 shadow-sm sm:p-8">
            <div className="border-t-4 border-[#0A3D82] pt-3">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CBD5E1] pb-4">
                <div className="flex items-start gap-3">
                  {settings.logoDataUrl && (
                    <img
                      src={settings.logoDataUrl}
                      alt="Logo ente"
                      className="h-14 w-14 rounded-lg object-contain border border-[#CBD5E1]"
                    />
                  )}
                  <div>
                    <div className="text-lg font-extrabold uppercase text-[#0B1320]">
                      {settings.ente || 'Ente'}
                    </div>
                    <div className="text-sm font-medium text-[#334155]">
                      {settings.comando || 'Comando Polizia Locale'}
                    </div>
                    <div className="mt-1 text-xs font-extrabold uppercase tracking-wide text-[#0A3D82]">
                      Rapporto di accertamento violazione C.d.S.
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-lg font-extrabold text-[#0B1320] tabular-nums">
                    N. {accertamento.codiceProgressivo}
                  </div>
                  <div className="text-xs font-bold uppercase text-[#334155]">
                    {STATO_LABEL[accertamento.stato]}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-5 text-sm">
                <div>
                  <h2 className="bg-[#E8F0FB] px-2.5 py-1.5 text-xs font-extrabold uppercase text-[#0A3D82]">
                    1. Identificazione accertamento
                  </h2>
                  <dl className="mt-2 grid grid-cols-1 gap-3 border-b border-[#E2E8F0] pb-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Numero progressivo</dt>
                      <dd className="font-mono font-bold text-[#0B1320] tabular-nums">{accertamento.codiceProgressivo}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Data e ora</dt>
                      <dd className="font-semibold text-[#0B1320] tabular-nums">{formatDataOraIt(accertamento.dataOra)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Operatore / Matricola</dt>
                      <dd className="font-semibold text-[#0B1320]">{accertamento.operatore || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Targa veicolo</dt>
                      <dd className="font-mono font-bold text-[#0B1320] uppercase">{accertamento.targa || 'Non indicata'}</dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h2 className="bg-[#E8F0FB] px-2.5 py-1.5 text-xs font-extrabold uppercase text-[#0A3D82]">
                    2. Localizzazione stradale e GPS
                  </h2>
                  <dl className="mt-2 grid grid-cols-1 gap-3 border-b border-[#E2E8F0] pb-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Tipo strada</dt>
                      <dd className="font-semibold text-[#0B1320]">{TIPO_STRADA_LABEL[accertamento.tipoStrada]}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Km / Civico</dt>
                      <dd className="font-semibold text-[#0B1320]">{accertamento.kmOCivico || '—'}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Luogo (strada o via)</dt>
                      <dd className="font-semibold text-[#0B1320]">{accertamento.luogo || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Lato strada</dt>
                      <dd className="font-semibold text-[#0B1320]">{LATO_STRADA_LABEL[accertamento.latoStrada]}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Direzione di marcia</dt>
                      <dd className="font-semibold text-[#0B1320]">
                        {accertamento.tipoStrada === 'extraurbana'
                          ? accertamento.direzioneMarcia || 'Non indicata'
                          : 'Non applicabile (urbana)'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Coordinate GPS</dt>
                      <dd className="font-mono text-xs font-bold text-[#0B1320] tabular-nums">
                        {accertamento.gps ? (
                          <span className="inline-flex flex-wrap items-center gap-2">
                            {formatCoord(accertamento.gps.latitudine, accertamento.gps.longitudine)} (±
                            {accertamento.gps.precisioneMetri} m · {formatDataOraIt(accertamento.gps.rilevataAt)})
                            <a
                              href={getGoogleMapsUrl(
                                accertamento.gps.latitudine,
                                accertamento.gps.longitudine
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-sans text-[#0A3D82] underline"
                            >
                              Mappa
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </span>
                        ) : (
                          'Non rilevate'
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h2 className="bg-[#E8F0FB] px-2.5 py-1.5 text-xs font-extrabold uppercase text-[#0A3D82]">
                    3. Violazione Codice della Strada
                  </h2>
                  <dl className="mt-2 grid grid-cols-1 gap-3 border-b border-[#E2E8F0] pb-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Articolo violato</dt>
                      <dd className="font-mono font-bold text-[#0B1320]">
                        {accertamento.articolo ? `Art. ${accertamento.articolo}` : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Comma</dt>
                      <dd className="font-mono font-bold text-[#0B1320]">
                        {accertamento.comma ? `Comma ${accertamento.comma}` : '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-bold uppercase text-[#475569]">Descrizione infrazione</dt>
                      <dd className="leading-relaxed text-[#0B1320]">{accertamento.descrizione || '—'}</dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h2 className="bg-[#E8F0FB] px-2.5 py-1.5 text-xs font-extrabold uppercase text-[#0A3D82]">
                    4. Spazio firma operatore
                  </h2>
                  <div className="mt-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
                    {accertamento.firmaOperatoreDataUrl ? (
                      <div className="flex flex-col items-end">
                        <img
                          src={accertamento.firmaOperatoreDataUrl}
                          alt="Firma operatore"
                          className="h-20 object-contain"
                        />
                        <div className="mt-1 w-56 border-t border-[#0B1320] pt-1 text-center text-xs font-semibold text-[#334155]">
                          {accertamento.operatore || 'Operatore accertatore'}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-[#475569]">
                        Firma non ancora apposta. Usa il riquadro firma nel pannello azioni qui accanto.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#CBD5E1] pt-3 text-xs text-[#475569]">
                <span>Accertamento {accertamento.codiceProgressivo} · Uso interno di servizio</span>
                <span className="font-bold text-[#0B1320] tabular-nums">Pagina 1 di {totalPages}</span>
              </div>
            </div>
          </article>

          {/* Pagine foto 2x2 */}
          {photoPages.map((slice, pIdx) => (
            <article
              key={pIdx}
              className="mx-auto w-full max-w-[794px] rounded-xl border-2 border-[#94A3B8] bg-white p-6 shadow-sm sm:p-8"
            >
              <div className="border-t-4 border-[#0A3D82] pt-3">
                <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-3">
                  <div>
                    <div className="text-sm font-extrabold uppercase text-[#0B1320]">
                      {settings.ente} — {settings.comando}
                    </div>
                    <div className="text-xs font-extrabold uppercase text-[#0A3D82]">
                      Documentazione fotografica · Tavola {pIdx + 1} di {photoPages.length}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-extrabold text-[#0B1320] tabular-nums">
                    N. {accertamento.codiceProgressivo}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {slice.map((f, i) => (
                    <figure
                      key={f.id}
                      className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white p-2"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded bg-[#0B1320]">
                        <img
                          src={f.pdfCompressedDataUrl || f.originalDataUrl}
                          alt={`Foto ${pIdx * 4 + i + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <figcaption className="mt-2 space-y-0.5 text-xs">
                        <div className="font-bold text-[#0B1320]">
                          Foto {pIdx * 4 + i + 1} di {foto.length} ({f.origine === 'camera' ? 'Scatto app' : 'Galleria'})
                        </div>
                        <div className="font-mono text-[11px] text-[#334155] tabular-nums">
                          {formatDataOraIt(f.scattataAt)}
                        </div>
                        <div className="font-mono text-[11px] text-[#334155] tabular-nums">
                          {f.latitudine !== undefined && f.longitudine !== undefined
                            ? `GPS: ${formatCoord(f.latitudine, f.longitudine)}${
                                f.precisioneMetri !== undefined ? ` (±${f.precisioneMetri} m)` : ''
                              }`
                            : 'GPS: non registrato per questo file'}
                        </div>
                      </figcaption>
                    </figure>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#CBD5E1] pt-3 text-xs text-[#475569]">
                  <span>Accertamento {accertamento.codiceProgressivo} · Griglia 2×2</span>
                  <span className="font-bold text-[#0B1320] tabular-nums">
                    Pagina {pIdx + 2} di {totalPages}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Colonna destra: Firma, Export PDF, Invio */}
        <aside className="space-y-4 no-print">
          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5">
            <h2 className="text-lg font-extrabold text-[#0B1320]">Firma operatore</h2>
            <div className="mt-3">
              <SignaturePad
                value={accertamento.firmaOperatoreDataUrl}
                onChange={handleSignatureChange}
              />
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-3">
            <h2 className="text-lg font-extrabold text-[#0B1320]">Esporta e invia</h2>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={generating}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-4 text-base font-extrabold text-white hover:bg-[#072D61] disabled:opacity-60"
            >
              <Download className="h-5 w-5" />
              {generating ? 'Generazione PDF...' : 'Salva PDF A4 sul telefono'}
            </button>

            {foto.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  const zipName = await downloadAllPhotosAsZip(foto, accertamento.codiceProgressivo);
                  setNotice(`Tutte le ${foto.length} foto originali salvate sul dispositivo (${zipName}).`);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] px-4 text-sm font-extrabold text-[#0A3D82] hover:bg-[#D5E4F9]"
              >
                <Download className="h-4 w-4" />
                Salva tutte le {foto.length} foto (.zip)
              </button>
            )}

            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-sm font-bold text-[#0B1320]">
              <input
                type="checkbox"
                checked={includiFotoSingole}
                onChange={(e) => setIncludiFotoSingole(e.target.checked)}
                className="h-5 w-5 accent-[#0A3D82]"
              />
              <span>Allega anche le {foto.length} foto singole</span>
            </label>

            <button
              type="button"
              onClick={() => setPendingAction('email')}
              disabled={generating}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-4 text-base font-bold text-[#0B1320] hover:bg-[#F4F6F9]"
            >
              <Mail className="h-5 w-5" />
              Invia per Email (PDF precompilato)
            </button>

            <button
              type="button"
              onClick={() => setPendingAction('whatsapp')}
              disabled={generating}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0F6D3F] bg-[#E7F5EE] px-4 text-base font-bold text-[#0F6D3F] hover:bg-[#D4ECDF]"
            >
              <MessageCircle className="h-5 w-5" />
              Invia su WhatsApp
            </button>

            <button
              type="button"
              onClick={() => setPendingAction('whatsapp_business')}
              disabled={generating}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0F6D3F] bg-white px-4 text-base font-bold text-[#0F6D3F] hover:bg-[#E7F5EE]"
            >
              <MessageCircle className="h-5 w-5" />
              Invia su WhatsApp Business
            </button>

            <button
              type="button"
              onClick={() => setPendingAction('share')}
              disabled={generating}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#94A3B8] bg-[#F8FAFC] px-4 text-sm font-bold text-[#0B1320] hover:bg-[#E2E8F0]"
            >
              <Share2 className="h-4 w-4" />
              Altre app (condivisione sistema)
            </button>
          </div>

          {/* Riepilogo testuale separato se non trasmesso col PDF */}
          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#0B1320]">Riepilogo testuale</h3>
              <button
                type="button"
                onClick={handleCopyText}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border-2 border-[#0A3D82] bg-white px-3 text-xs font-bold text-[#0A3D82] hover:bg-[#E8F0FB] whitespace-nowrap"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copiato' : 'Copia testo'}
              </button>
            </div>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-[#F4F6F9] p-3 font-mono text-xs leading-relaxed text-[#0B1320]">
              {summaryText}
            </pre>
            <a
              href={buildWhatsAppTextUrl(accertamento, foto.length, settings)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0B1320] hover:bg-[#E2E8F0]"
            >
              <ExternalLink className="h-4 w-4" />
              Invia solo testo su WhatsApp
            </a>
            <p className="text-xs leading-relaxed text-[#475569]">
              Nota operativa: alcune versioni di WhatsApp ignorano il testo quando si allega un PDF.
              In tal caso usa “Copia testo” oppure “Invia solo testo su WhatsApp”.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={confirmCopy.title}
        description={confirmCopy.desc}
        confirmLabel="Procedi"
        tone="primary"
        onConfirm={executeConfirmedSend}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};
