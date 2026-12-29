import { jsPDF } from 'jspdf';
import {
  Accertamento,
  FotoAccertamento,
  ImpostazioniApp,
  LATO_STRADA_LABEL,
  STATO_LABEL,
  TIPO_STRADA_LABEL,
} from '../types/accertamento';
import { formatDataOraIt } from './db';
import { formatCoord } from './gpsUtils';

export interface GeneratedPdfResult {
  blob: Blob;
  file: File;
  fileName: string;
  pageCount: number;
}

function sanitizeFileName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

export async function generateAccertamentoPdf(
  accertamento: Accertamento,
  foto: FotoAccertamento[],
  settings: ImpostazioniApp
): Promise<GeneratedPdfResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;

  const drawHeader = (pageTitle?: string) => {
    // Barra blu istituzionale sottile in testa
    doc.setFillColor(10, 61, 130);
    doc.rect(margin, margin, contentW, 2.2, 'F');

    let textStartX = margin;
    if (settings.logoDataUrl) {
      try {
        doc.addImage(settings.logoDataUrl, margin, margin + 5, 18, 18);
        textStartX = margin + 22;
      } catch {
        // Ignora logo non valido
      }
    }

    doc.setTextColor(11, 19, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text((settings.ente || 'Ente').toUpperCase(), textStartX, margin + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    doc.text(settings.comando || 'Comando Polizia Locale', textStartX, margin + 15.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(10, 61, 130);
    doc.text(
      pageTitle || 'RAPPORTO DI ACCERTAMENTO VIOLAZIONE C.D.S.',
      textStartX,
      margin + 21.5
    );

    // Numero progressivo a destra
    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(11, 19, 32);
    doc.text(`N. ${accertamento.codiceProgressivo}`, pageW - margin, margin + 11, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Stato: ${STATO_LABEL[accertamento.stato].toUpperCase()}`,
      pageW - margin,
      margin + 16.5,
      { align: 'right' }
    );

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.line(margin, margin + 26, pageW - margin, margin + 26);
  };

  // --- PAGINA 1: DATI ACCERTAMENTO ---
  drawHeader();
  let y = margin + 34;

  const drawSectionTitle = (title: string) => {
    doc.setFillColor(232, 240, 251);
    doc.rect(margin, y - 4.5, contentW, 7.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(10, 61, 130);
    doc.text(title.toUpperCase(), margin + 2.5, y + 0.5);
    y += 7;
  };

  const drawFieldPair = (label1: string, val1: string, label2: string, val2: string) => {
    const colW = contentW / 2 - 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(label1.toUpperCase(), margin + 1.5, y);
    doc.text(label2.toUpperCase(), margin + contentW / 2 + 2, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 19, 32);
    const l1 = doc.splitTextToSize(val1 || '—', colW);
    const l2 = doc.splitTextToSize(val2 || '—', colW);
    doc.text(l1, margin + 1.5, y + 4.8);
    doc.text(l2, margin + contentW / 2 + 2, y + 4.8);

    const rows = Math.max(l1.length, l2.length, 1);
    y += 5.5 + rows * 4.7;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, y - 2.3, pageW - margin, y - 2.3);
  };

  const drawFieldFull = (label: string, val: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(label.toUpperCase(), margin + 1.5, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 19, 32);
    const lines = doc.splitTextToSize(val || '—', contentW - 3);
    doc.text(lines, margin + 1.5, y + 4.8);
    y += 5.5 + Math.max(lines.length, 1) * 4.7;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, y - 2.3, pageW - margin, y - 2.3);
  };

  drawSectionTitle('1. Identificazione accertamento');
  drawFieldPair(
    'Numero progressivo',
    accertamento.codiceProgressivo,
    'Data e ora accertamento',
    formatDataOraIt(accertamento.dataOra)
  );
  drawFieldPair(
    'Operatore / Matricola',
    accertamento.operatore || 'Non indicato',
    'Targa veicolo',
    accertamento.targa ? accertamento.targa.toUpperCase() : 'Non indicata'
  );

  y += 3;
  drawSectionTitle('2. Localizzazione stradale e GPS');
  drawFieldPair(
    'Tipo di strada',
    TIPO_STRADA_LABEL[accertamento.tipoStrada],
    'Km o numero civico',
    accertamento.kmOCivico || '—'
  );
  drawFieldFull('Luogo (strada o via)', accertamento.luogo || '—');
  drawFieldPair(
    'Lato della strada',
    LATO_STRADA_LABEL[accertamento.latoStrada],
    'Direzione di marcia',
    accertamento.tipoStrada === 'extraurbana'
      ? accertamento.direzioneMarcia || 'Non indicata'
      : accertamento.direzioneMarcia || 'Non applicabile (urbana)'
  );

  if (accertamento.gps) {
    drawFieldPair(
      'Coordinate GPS (WGS84)',
      formatCoord(accertamento.gps.latitudine, accertamento.gps.longitudine),
      'Precisione / Ora rilievo GPS',
      `± ${accertamento.gps.precisioneMetri} m · ${formatDataOraIt(accertamento.gps.rilevataAt)}`
    );
    if (accertamento.gps.indirizzoProposto) {
      drawFieldFull('Indirizzo proposto dal GPS', accertamento.gps.indirizzoProposto);
    }
  } else {
    drawFieldFull('Coordinate GPS', 'Posizione GPS non rilevata al momento della compilazione.');
  }

  y += 3;
  drawSectionTitle('3. Ipotesi di violazione al Codice della Strada');
  drawFieldPair(
    'Articolo violato',
    accertamento.articolo ? `Art. ${accertamento.articolo}` : '—',
    'Comma',
    accertamento.comma ? `Comma ${accertamento.comma}` : '—'
  );
  drawFieldFull('Breve descrizione dell’infrazione', accertamento.descrizione || '—');

  y += 3;
  drawSectionTitle('4. Documentazione fotografica');
  const minNote =
    foto.length === 0
      ? 'Nessuna fotografia allegata.'
      : foto.length === 1
        ? '1 fotografia allegata (riportata nella pagina successiva).'
        : `${foto.length} fotografie allegate (riportate in griglia 2×2 nelle pagine successive).`;
  drawFieldFull('Riepilogo allegati fotografici', minNote);

  // Spazio firma in fondo alla pagina 1
  const sigTop = 228;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.rect(margin, sigTop, contentW, 44);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('FIRMA DELL’OPERATORE ACCERTATORE', margin + 4, sigTop + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(11, 19, 32);
  doc.text(accertamento.operatore || 'Operatore in servizio', margin + 4, sigTop + 13);
  doc.text(`Data compilazione: ${formatDataOraIt(accertamento.dataOra)}`, margin + 4, sigTop + 39);

  if (accertamento.firmaOperatoreDataUrl) {
    try {
      doc.addImage(
        accertamento.firmaOperatoreDataUrl,
        'PNG',
        pageW - margin - 78,
        sigTop + 8,
        72,
        28
      );
    } catch {
      // ignore invalid sig
    }
  }
  doc.setDrawColor(11, 19, 32);
  doc.setLineWidth(0.3);
  doc.line(pageW - margin - 80, sigTop + 37, pageW - margin - 6, sigTop + 37);

  // --- PAGINE SUCCESSIVE: FOTO IN GRIGLIA 2x2 ---
  const perPage = 4;
  const totalPhotoPages = Math.ceil(foto.length / perPage);
  const gridTop = margin + 33;
  const gap = 7;
  const cellW = (contentW - gap) / 2;
  const cellH = 108;

  for (let p = 0; p < totalPhotoPages; p++) {
    doc.addPage();
    drawHeader(`DOCUMENTAZIONE FOTOGRAFICA — TAVOLA ${p + 1} DI ${totalPhotoPages}`);

    const slice = foto.slice(p * perPage, p * perPage + perPage);
    for (let i = 0; i < slice.length; i++) {
      const f = slice[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = margin + col * (cellW + gap);
      const cy = gridTop + row * (cellH + gap);

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.4);
      doc.rect(x, cy, cellW, cellH);

      // Area foto
      const imgPad = 2.5;
      const imgBoxW = cellW - imgPad * 2;
      const imgBoxH = 81;

      try {
        const aspect = f.larghezza > 0 && f.altezza > 0 ? f.larghezza / f.altezza : 4 / 3;
        let drawW = imgBoxW;
        let drawH = drawW / aspect;
        if (drawH > imgBoxH) {
          drawH = imgBoxH;
          drawW = drawH * aspect;
        }
        const offsetX = x + imgPad + (imgBoxW - drawW) / 2;
        const offsetY = cy + imgPad + (imgBoxH - drawH) / 2;
        doc.addImage(
          f.pdfCompressedDataUrl || f.originalDataUrl,
          'JPEG',
          offsetX,
          offsetY,
          drawW,
          drawH,
          undefined,
          'FAST'
        );
      } catch {
        doc.setFontSize(9);
        doc.setTextColor(166, 27, 27);
        doc.text('Errore caricamento immagine', x + imgPad + 4, cy + 40);
      }

      // Didascalia metadata foto
      const capY = cy + imgPad + imgBoxH + 5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(11, 19, 32);
      doc.text(
        `Foto ${p * perPage + i + 1} di ${foto.length} (${f.origine === 'camera' ? 'Scatto app' : 'Galleria'})`,
        x + 3,
        capY
      );

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`Data/ora: ${formatDataOraIt(f.scattataAt)}`, x + 3, capY + 5);
      const coordLine =
        f.latitudine !== undefined && f.longitudine !== undefined
          ? `GPS: ${f.latitudine.toFixed(6)}, ${f.longitudine.toFixed(6)}${
              f.precisioneMetri !== undefined ? ` (±${f.precisioneMetri} m)` : ''
            }`
          : 'GPS: non registrato per questa foto';
      doc.text(coordLine, x + 3, capY + 9.5);
    }
  }

  // Numerazione pagine su tutte le pagine
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Accertamento ${accertamento.codiceProgressivo} · Uso interno di servizio`,
      margin,
      pageH - 8
    );
    doc.setFont('helvetica', 'bold');
    doc.text(`Pagina ${i} di ${pageCount}`, pageW - margin, pageH - 8, { align: 'right' });
  }

  const fileName = `Accertamento_${sanitizeFileName(accertamento.codiceProgressivo)}.pdf`;
  const blob = doc.output('blob');
  const file = new File([blob], fileName, { type: 'application/pdf' });
  return { blob, file, fileName, pageCount };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
