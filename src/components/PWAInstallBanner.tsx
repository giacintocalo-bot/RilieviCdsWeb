import React, { useState } from 'react';
import { CheckCircle2, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-[#0F6D3F] bg-[#E7F5EE] px-4 py-3 text-sm font-bold text-[#0F6D3F]">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        <span>App installata sul dispositivo in modalità autonoma offline.</span>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#0A3D82] bg-[#E8F0FB] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A3D82] text-white">
            <Smartphone className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-extrabold text-[#0B1320]">
              Installa su Android senza Android Studio (PWA)
            </div>
            <p className="mt-0.5 text-sm text-[#334155]">
              Apri l’app da Chrome sul telefono e aggiungila alla schermata Home: funziona offline
              con fotocamera, GPS, PDF A4 e archivio locale privato.
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-5 text-sm font-extrabold text-white hover:bg-[#072D61] whitespace-nowrap"
          >
            <Download className="h-5 w-5" />
            Installa sul dispositivo
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-5 text-sm font-extrabold text-white hover:bg-[#072D61] whitespace-nowrap"
          >
            <Download className="h-5 w-5" />
            Come installare
          </button>
        )}
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#0B1320] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-extrabold text-[#0B1320]">
                {isIOS ? 'Installa su iPhone / iPad' : 'Installa su Android da Chrome'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#0B1320] hover:bg-[#F4F6F9]"
                aria-label="Chiudi istruzioni"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-[#334155]">
                <li>Apri questo indirizzo in <strong>Safari</strong>.</li>
                <li>Tocca l’icona <strong>Condividi</strong> nella barra in basso.</li>
                <li>Scegli <strong>Aggiungi alla schermata Home</strong> e conferma.</li>
              </ol>
            ) : (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-[#334155]">
                <li>
                  Apri l’<strong>URL condiviso</strong> dell’app direttamente in{' '}
                  <strong>Google Chrome</strong> sul telefono Android (senza cavo USB né PC).
                </li>
                <li>
                  Tocca il menu <strong>⋮</strong> in alto a destra in Chrome.
                </li>
                <li>
                  Tocca <strong>Installa app</strong> oppure <strong>Aggiungi a schermata Home</strong>.
                </li>
                <li>
                  L’icona <strong>Rilievo CdS</strong> comparirà tra le tue app e funzionerà anche
                  offline.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[50px] w-full rounded-xl bg-[#0B1320] px-4 text-base font-bold text-white hover:bg-[#1E293B]"
            >
              Ho capito
            </button>
          </div>
        </div>
      )}
    </>
  );
};
