import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, Upload, X } from 'lucide-react';
import { PosizioneGps } from '../types/accertamento';
import { formatCoord } from '../lib/gpsUtils';

interface CameraModalProps {
  open: boolean;
  gps: PosizioneGps | null;
  codiceProgressivo: string;
  fotoCount: number;
  minFoto?: number;
  lastPhotoPreview?: string;
  onCapture: (dataUrl: string) => Promise<void> | void;
  onFallbackFile: (file: File) => Promise<void> | void;
  onClose: () => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  open,
  gps,
  codiceProgressivo,
  fotoCount,
  minFoto = 0,
  lastPhotoPreview,
  onCapture,
  onFallbackFile,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string>('');
  const [ready, setReady] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [savingShot, setSavingShot] = useState(false);
  const [captureBanner, setCaptureBanner] = useState<{
    title: string;
    detail: string;
    complete: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setCaptureBanner(null);
      setFlashing(false);
      return;
    }

    let cancelled = false;
    setError('');
    setReady(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'Fotocamera live non supportata in questo browser. Usa il pulsante qui sotto per scattare tramite l’app Fotocamera del telefono.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (err) {
        const name = (err as Error)?.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setError(
            'Permesso fotocamera negato. Abilita l’accesso alla fotocamera nelle impostazioni del browser/telefono oppure carica un file dalla galleria.'
          );
        } else {
          setError(
            'Impossibile avviare la fotocamera live su questo dispositivo. Puoi scattare con la fotocamera nativa o scegliere un file.'
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, facingMode]);

  if (!open) return null;

  const hasMin = minFoto > 0;
  const remaining = hasMin ? Math.max(0, minFoto - fotoCount) : 0;
  const reachedMin = !hasMin ? fotoCount > 0 : remaining === 0;

  const handleShutter = async () => {
    const video = videoRef.current;
    if (!video || !ready || savingShot) return;

    setSavingShot(true);
    setFlashing(true);
    window.setTimeout(() => setFlashing(false), 180);

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(50);
      }
    } catch {
      // ignora se vibrazione non supportata
    }

    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setSavingShot(false);
      return;
    }

    ctx.drawImage(video, 0, 0, w, h);

    // Sovrimpressione data/ora + GPS in basso
    const barH = Math.max(44, Math.round(h * 0.068));
    ctx.fillStyle = 'rgba(11, 19, 32, 0.78)';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = '#FFFFFF';
    const fontSize = Math.max(16, Math.round(barH * 0.42));
    ctx.font = `600 ${fontSize}px monospace`;
    const nowStr = new Date().toLocaleString('it-IT');
    const gpsStr = gps
      ? `GPS ${formatCoord(gps.latitudine, gps.longitudine)} (±${gps.precisioneMetri}m)`
      : 'GPS non rilevato';
    ctx.fillText(`${codiceProgressivo} · ${nowStr} · ${gpsStr}`, 16, h - Math.round(barH * 0.34));

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const nextCount = fotoCount + 1;
    const nextRemaining = Math.max(0, minFoto - nextCount);

    try {
      await onCapture(dataUrl);
      setCaptureBanner({
        title: `Foto ${nextCount} acquisita`,
        detail: !hasMin
          ? 'Puoi scattarne altre o toccare Fine.'
          : nextRemaining > 0
            ? `Ne ${nextRemaining === 1 ? 'manca ancora 1' : `mancano ancora ${nextRemaining}`} per il minimo di ${minFoto}.`
            : `Minimo di ${minFoto} foto raggiunto. Puoi scattarne altre o toccare Fine.`,
        complete: !hasMin || nextRemaining === 0,
      });

      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setCaptureBanner(null);
      }, 3200);
    } finally {
      setSavingShot(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0B1320] text-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Fotocamera rilievo ${codiceProgressivo}`}
    >
      {/* Intestazione con contatore e foto rimanenti */}
      <div className="border-b border-white/15 px-3 sm:px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold truncate">Scatto rilievo {codiceProgressivo}</h2>
            <p className="font-mono text-xs text-white/80 truncate tabular-nums">
              {gps
                ? `GPS ${formatCoord(gps.latitudine, gps.longitudine)} (±${gps.precisioneMetri} m)`
                : 'GPS non ancora disponibile'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-white/25 text-white hover:bg-white/10"
            aria-label="Chiudi fotocamera"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Barra stato foto */}
        {hasMin ? (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex min-w-[96px] flex-1 gap-1.5" aria-hidden="true">
              {Array.from({ length: minFoto }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 flex-1 rounded-full transition-colors ${
                    idx < fotoCount ? 'bg-[#22C55E]' : 'bg-white/25'
                  }`}
                />
              ))}
            </div>
            <div
              className={`shrink-0 text-xs font-extrabold tabular-nums ${
                reachedMin ? 'text-[#86EFAC]' : 'text-[#FCD34D]'
              }`}
            >
              {reachedMin
                ? `${fotoCount}/${minFoto} · Minimo raggiunto`
                : `${fotoCount}/${minFoto} · ${remaining === 1 ? 'Manca 1 foto' : `Mancano ${remaining} foto`}`}
            </div>
          </div>
        ) : (
          <div className="text-xs font-extrabold text-[#86EFAC] tabular-nums">
            {fotoCount === 0
              ? 'Nessuna foto ancora acquisita'
              : fotoCount === 1
                ? '1 foto acquisita'
                : `${fotoCount} foto acquisite`}
          </div>
        )}
      </div>

      {/* Anteprima camera */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {error ? (
          <div className="mx-4 max-w-md rounded-2xl bg-white p-6 text-center text-[#0B1320]">
            <p className="text-base font-semibold leading-relaxed">{error}</p>
            <p className="mt-2 text-sm font-bold text-[#0A3D82] tabular-nums">
              {!hasMin
                ? `Foto attuali: ${fotoCount}`
                : reachedMin
                  ? `Foto attuali: ${fotoCount} (minimo di ${minFoto} raggiunto).`
                  : `Foto attuali: ${fotoCount}/${minFoto} · Ne ${
                      remaining === 1 ? 'manca ancora 1' : `mancano ancora ${remaining}`
                    }.`}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onFallbackFile(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-4 text-base font-bold text-white hover:bg-[#072D61]"
            >
              <Upload className="h-5 w-5" />
              Apri fotocamera / carica foto
            </button>
          </div>
        ) : (
          <>
            <video ref={videoRef} playsInline muted className="h-full w-full object-contain" />

            {/* Flash visivo allo scatto */}
            <div
              className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-150 ${
                flashing ? 'opacity-85' : 'opacity-0'
              }`}
              aria-hidden="true"
            />

            {/* Banner conferma acquisizione foto */}
            {captureBanner && (
              <div
                role="status"
                aria-live="polite"
                className={`absolute left-4 right-4 top-4 mx-auto max-w-md rounded-2xl border-2 px-4 py-3 shadow-2xl ${
                  captureBanner.complete
                    ? 'border-[#86EFAC] bg-[#0F6D3F] text-white'
                    : 'border-[#FCD34D] bg-[#0B1320]/95 text-white'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className={`mt-0.5 h-6 w-6 shrink-0 ${
                      captureBanner.complete ? 'text-[#86EFAC]' : 'text-[#FCD34D]'
                    }`}
                  />
                  <div>
                    <div className="text-base font-extrabold">{captureBanner.title}</div>
                    <div className="text-sm font-medium text-white/95">{captureBanner.detail}</div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controlli inferiori */}
      {!error && (
        <div className="flex flex-col gap-2.5 border-t border-white/15 bg-[#0B1320] px-3 sm:px-4 py-3 sm:py-4 pb-safe sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <div className="flex items-center gap-2 shrink-0 sm:order-1">
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="flex min-h-[48px] min-w-[48px] sm:min-h-[54px] sm:min-w-[54px] items-center justify-center rounded-xl border border-white/30 bg-white/10 text-white hover:bg-white/20"
                aria-label="Cambia fotocamera"
              >
                <RefreshCw className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>

              {lastPhotoPreview && (
                <div className="h-[48px] w-[48px] sm:h-[54px] sm:w-[54px] overflow-hidden rounded-xl border-2 border-[#22C55E] bg-black shrink-0">
                  <img
                    src={lastPhotoPreview}
                    alt="Ultima foto scattata"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`min-h-[48px] sm:min-h-[54px] shrink-0 rounded-xl px-4 text-sm font-extrabold whitespace-nowrap tabular-nums sm:order-3 ${
                reachedMin
                  ? 'bg-[#0F6D3F] text-white hover:bg-[#0A532F]'
                  : 'border border-white/30 text-white hover:bg-white/10'
              }`}
            >
              Fine ({fotoCount})
            </button>
          </div>

          <button
            type="button"
            onClick={handleShutter}
            disabled={!ready || savingShot}
            className="flex min-h-[58px] sm:min-h-[64px] w-full sm:w-auto sm:min-w-0 sm:flex-1 sm:max-w-xs items-center justify-center gap-2 rounded-2xl bg-white px-4 text-lg font-extrabold text-[#0B1320] shadow-lg active:scale-[0.98] disabled:opacity-50 whitespace-nowrap sm:order-2"
          >
            <Camera className="h-6 w-6 shrink-0" />
            {savingShot ? 'Salvataggio...' : 'Scatta foto'}
          </button>
        </div>
      )}
    </div>
  );
};
