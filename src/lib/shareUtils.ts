import {
  Accertamento,
  FotoAccertamento,
  ImpostazioniApp,
  LATO_STRADA_LABEL,
  TIPO_STRADA_LABEL,
} from '../types/accertamento';
import { formatDataOraIt } from './db';
import { formatCoord, getGoogleMapsUrl } from './gpsUtils';
import { dataUrlToFile } from './imageUtils';
import { downloadBlob, GeneratedPdfResult } from './pdfGenerator';

export function buildReportSummaryText(
  acc: Accertamento,
  fotoCount: number,
  settings: ImpostazioniApp
): string {
  const lines: string[] = [
    `${settings.ente} — ${settings.comando}`,
    `ACCERTAMENTO VIOLAZIONE C.D.S. N. ${acc.codiceProgressivo}`,
    `Data e ora: ${formatDataOraIt(acc.dataOra)}`,
    `Strada: ${TIPO_STRADA_LABEL[acc.tipoStrada]}`,
    `Luogo: ${acc.luogo}${acc.kmOCivico ? ` (Km/Civico ${acc.kmOCivico})` : ''}`,
    `Lato: ${LATO_STRADA_LABEL[acc.latoStrada]}${
      acc.direzioneMarcia ? ` — Dir. marcia: ${acc.direzioneMarcia}` : ''
    }`,
    `Violazione: Art. ${acc.articolo || '—'}${acc.comma ? ` comma ${acc.comma}` : ''} C.d.S.`,
  ];

  if (acc.descrizione) lines.push(`Descrizione: ${acc.descrizione}`);
  if (acc.targa) lines.push(`Targa veicolo: ${acc.targa.toUpperCase()}`);
  if (acc.operatore) lines.push(`Operatore: ${acc.operatore}`);
  if (acc.gps) {
    lines.push(
      `GPS: ${formatCoord(acc.gps.latitudine, acc.gps.longitudine)} (±${acc.gps.precisioneMetri} m)`
    );
    lines.push(`Mappa: ${getGoogleMapsUrl(acc.gps.latitudine, acc.gps.longitudine)}`);
  }
  lines.push(`Foto allegate: ${fotoCount}`);
  return lines.join('\n');
}

export function buildEmailSubject(acc: Accertamento): string {
  const art = acc.articolo ? `Art. ${acc.articolo}${acc.comma ? ` c.${acc.comma}` : ''}` : 'CdS';
  return `Accertamento ${acc.codiceProgressivo} — ${art} — ${acc.luogo || 'Rilievo stradale'}`;
}

export function canShareFiles(files: File[]): boolean {
  if (typeof navigator === 'undefined' || !('share' in navigator) || !('canShare' in navigator)) {
    return false;
  }
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

export async function shareWithNativeSheet(params: {
  accertamento: Accertamento;
  pdf: GeneratedPdfResult;
  foto: FotoAccertamento[];
  includiFotoSingole: boolean;
  settings: ImpostazioniApp;
}): Promise<{ ok: boolean; metodo: 'nativo' | 'fallback'; messaggio: string }> {
  const text = buildReportSummaryText(params.accertamento, params.foto.length, params.settings);
  const subject = buildEmailSubject(params.accertamento);

  const files: File[] = [params.pdf.file];
  if (params.includiFotoSingole) {
    params.foto.forEach((f, idx) => {
      const safeName = `${params.accertamento.codiceProgressivo.replace('/', '_')}_foto_${String(
        idx + 1
      ).padStart(2, '0')}.jpg`;
      files.push(dataUrlToFile(f.originalDataUrl, safeName));
    });
  }

  if (canShareFiles(files)) {
    try {
      await navigator.share({
        title: subject,
        text,
        files,
      });
      return {
        ok: true,
        metodo: 'nativo',
        messaggio:
          'Condivisione avviata. Se l’app destinataria non ha importato anche il testo insieme al PDF, usa il pulsante "Copia riepilogo".',
      };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { ok: false, metodo: 'nativo', messaggio: 'Condivisione annullata.' };
      }
    }
  }

  // Fallback desktop o browser senza File Share API
  downloadBlob(params.pdf.blob, params.pdf.fileName);
  return {
    ok: false,
    metodo: 'fallback',
    messaggio:
      'Su questo browser la condivisione diretta con allegati non è disponibile: il PDF è stato scaricato sul dispositivo. Allegalo manualmente in Email o WhatsApp e copia il riepilogo testuale qui sotto.',
  };
}

export async function copySummaryToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function buildMailtoUrl(acc: Accertamento, fotoCount: number, settings: ImpostazioniApp): string {
  const subject = encodeURIComponent(buildEmailSubject(acc));
  const body = encodeURIComponent(buildReportSummaryText(acc, fotoCount, settings));
  return `mailto:?subject=${subject}&body=${body}`;
}

export function buildWhatsAppTextUrl(
  acc: Accertamento,
  fotoCount: number,
  settings: ImpostazioniApp
): string {
  const text = encodeURIComponent(buildReportSummaryText(acc, fotoCount, settings));
  return `https://wa.me/?text=${text}`;
}
