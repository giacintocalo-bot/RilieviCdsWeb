import JSZip from 'jszip';
import { Accertamento, FotoAccertamento, PosizioneGps } from '../types/accertamento';
import { createId, formatDataOraIt } from './db';

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile decodificare immagine'));
    img.src = src;
  });
}

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Conserva la copia originale e genera una versione JPEG compressa destinata al PDF
 * (max 1280px sul lato lungo, qualità 0.74) per mantenere leggero il report A4.
 */
export async function compressForPdf(
  originalDataUrl: string,
  maxSide = 1280,
  quality = 0.74
): Promise<{
  pdfCompressedDataUrl: string;
  larghezza: number;
  altezza: number;
  dimensioneOriginaleBytes: number;
  dimensioneCompressaBytes: number;
}> {
  const img = await loadImage(originalDataUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const scale = Math.min(1, maxSide / Math.max(w, h));
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contesto canvas non disponibile');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  const pdfCompressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    pdfCompressedDataUrl,
    larghezza: w,
    altezza: h,
    dimensioneOriginaleBytes: estimateDataUrlBytes(originalDataUrl),
    dimensioneCompressaBytes: estimateDataUrlBytes(pdfCompressedDataUrl),
  };
}

export async function buildFotoFromFile(params: {
  file: File;
  accertamentoId: string;
  ordine: number;
  origine: 'camera' | 'galleria';
  gps: PosizioneGps | null;
}): Promise<FotoAccertamento> {
  const originalDataUrl = await fileToDataUrl(params.file);
  const compressed = await compressForPdf(originalDataUrl);
  return {
    id: createId('foto'),
    accertamentoId: params.accertamentoId,
    ordine: params.ordine,
    origine: params.origine,
    scattataAt: new Date().toISOString(),
    latitudine: params.origine === 'camera' && params.gps ? params.gps.latitudine : undefined,
    longitudine: params.origine === 'camera' && params.gps ? params.gps.longitudine : undefined,
    precisioneMetri:
      params.origine === 'camera' && params.gps ? params.gps.precisioneMetri : undefined,
    nomeFile: params.file.name || `rilievo_${params.ordine}.jpg`,
    mimeType: params.file.type || 'image/jpeg',
    originalDataUrl,
    pdfCompressedDataUrl: compressed.pdfCompressedDataUrl,
    larghezza: compressed.larghezza,
    altezza: compressed.altezza,
    dimensioneOriginaleBytes: compressed.dimensioneOriginaleBytes,
    dimensioneCompressaBytes: compressed.dimensioneCompressaBytes,
  };
}

export async function buildFotoFromDataUrl(params: {
  dataUrl: string;
  accertamentoId: string;
  ordine: number;
  origine: 'camera' | 'galleria';
  gps: PosizioneGps | null;
  nomeFile?: string;
}): Promise<FotoAccertamento> {
  const compressed = await compressForPdf(params.dataUrl);
  return {
    id: createId('foto'),
    accertamentoId: params.accertamentoId,
    ordine: params.ordine,
    origine: params.origine,
    scattataAt: new Date().toISOString(),
    latitudine: params.origine === 'camera' && params.gps ? params.gps.latitudine : undefined,
    longitudine: params.origine === 'camera' && params.gps ? params.gps.longitudine : undefined,
    precisioneMetri:
      params.origine === 'camera' && params.gps ? params.gps.precisioneMetri : undefined,
    nomeFile: params.nomeFile || `rilievo_${String(params.ordine).padStart(2, '0')}.jpg`,
    mimeType: 'image/jpeg',
    originalDataUrl: params.dataUrl,
    pdfCompressedDataUrl: compressed.pdfCompressedDataUrl,
    larghezza: compressed.larghezza,
    altezza: compressed.altezza,
    dimensioneOriginaleBytes: compressed.dimensioneOriginaleBytes,
    dimensioneCompressaBytes: compressed.dimensioneCompressaBytes,
  };
}

export function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mime });
}

/**
 * Genera una tavola fotografica dimostrativa su canvas (utile solo per il pulsante esplicito
 * "Carica esempio dimostrativo") con sovrimpressione data/ora e coordinate GPS.
 */
export async function generateDemoEvidenceFotos(
  accertamento: Accertamento
): Promise<FotoAccertamento[]> {
  const views = [
    { label: '01 · Vista panoramica anteriore', desc: 'Corsia e segnaletica verticale', bg: '#334155' },
    { label: '02 · Posizione veicolo e cordolo', desc: 'Ingombro su stallo / marciapiede', bg: '#1E3A5F' },
    { label: '03 · Segnaletica divieto', desc: 'Cartello leggibile e visibile', bg: '#2B4C3F' },
    { label: '04 · Dettaglio targa / posteriore', desc: 'Identificazione mezzo accertato', bg: '#3F3A4A' },
  ];

  const out: FotoAccertamento[] = [];
  for (let i = 0; i < views.length; i++) {
    const v = views[i];
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext('2d')!;

    // Sfondo stradale schematico nitido
    ctx.fillStyle = v.bg;
    ctx.fillRect(0, 0, 1200, 900);

    // Orizzonte asfalto e strisce stradali
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 480, 1200, 420);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 474, 1200, 10);
    ctx.fillStyle = '#FACC15';
    for (let x = 40; x < 1200; x += 170) {
      ctx.fillRect(x, 660, 95, 18);
    }

    // Silhouette veicolo / cartello schematico
    if (i === 2) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(585, 220, 30, 340);
      ctx.beginPath();
      ctx.arc(600, 210, 98, 0, Math.PI * 2);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(600, 210, 66, 0, Math.PI * 2);
      ctx.fillStyle = '#0A3D82';
      ctx.fill();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(548, 158);
      ctx.lineTo(652, 262);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(360, 380, 480, 160);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(430, 300, 340, 88);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(460, 548, 48, 0, Math.PI * 2);
      ctx.arc(740, 548, 48, 0, Math.PI * 2);
      ctx.fill();
      // Targa
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.fillRect(515, 465, 170, 42);
      ctx.strokeRect(515, 465, 170, 42);
      ctx.fillStyle = '#0A3D82';
      ctx.fillRect(515, 465, 26, 42);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(accertamento.targa || 'EX 000 AA', 612, 495);
    }

    // Banner superiore descrittivo
    ctx.fillStyle = 'rgba(11, 19, 32, 0.86)';
    ctx.fillRect(0, 0, 1200, 108);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`ESEMPIO DIMOSTRATIVO — ${v.label}`, 40, 52);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '24px sans-serif';
    ctx.fillText(v.desc, 40, 88);

    // Barra inferiore geotag
    ctx.fillStyle = 'rgba(11, 19, 32, 0.90)';
    ctx.fillRect(0, 812, 1200, 88);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px monospace';
    const gpsText = accertamento.gps
      ? `GPS ${accertamento.gps.latitudine.toFixed(6)}, ${accertamento.gps.longitudine.toFixed(6)} (±${accertamento.gps.precisioneMetri} m)`
      : 'GPS non rilevato';
    ctx.fillText(`${accertamento.codiceProgressivo} · ${formatDataOraIt(accertamento.dataOra)} · ${gpsText}`, 40, 864);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const foto = await buildFotoFromDataUrl({
      dataUrl,
      accertamentoId: accertamento.id,
      ordine: i + 1,
      origine: 'camera',
      gps: accertamento.gps,
      nomeFile: `esempio_${accertamento.codiceProgressivo.replace('/', '_')}_${i + 1}.jpg`,
    });
    out.push(foto);
  }
  return out;
}

function getSafePhotoBaseName(codiceProgressivo: string): string {
  return `Accertamento_${codiceProgressivo.replace(/[^a-zA-Z0-9_-]+/g, '_')}`;
}

function getExtensionFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadOriginalPhoto(
  foto: FotoAccertamento,
  codiceProgressivo: string,
  index: number
): string {
  const ext = getExtensionFromMime(foto.mimeType);
  const fileName = `${getSafePhotoBaseName(codiceProgressivo)}_Foto_${String(index + 1).padStart(2, '0')}.${ext}`;
  const file = dataUrlToFile(foto.originalDataUrl, fileName);
  triggerDownload(file, fileName);
  return fileName;
}

export async function downloadAllPhotosAsZip(
  foto: FotoAccertamento[],
  codiceProgressivo: string
): Promise<string> {
  const zip = new JSZip();
  const baseName = getSafePhotoBaseName(codiceProgressivo);
  const folder = zip.folder(baseName) ?? zip;

  foto.forEach((f, idx) => {
    const ext = getExtensionFromMime(f.mimeType);
    const fileName = `${baseName}_Foto_${String(idx + 1).padStart(2, '0')}.${ext}`;
    const [, base64] = f.originalDataUrl.split(',');
    if (base64) {
      folder.file(fileName, base64, { base64: true });
    }
  });

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipName = `${baseName}_Foto.zip`;
  triggerDownload(zipBlob, zipName);
  return zipName;
}

