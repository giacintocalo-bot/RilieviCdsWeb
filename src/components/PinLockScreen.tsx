import React, { useState } from 'react';
import { Delete, Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { sha256Hex } from '../lib/db';

interface PinLockScreenProps {
  expectedPinHash: string;
  biometriaAbilitata: boolean;
  ente: string;
  comando: string;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedPinHash,
  biometriaAbilitata,
  ente,
  comando,
  onUnlock,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleDigit = async (d: string) => {
    if (checking || digits.length >= 6) return;
    setError('');
    const next = digits + d;
    setDigits(next);

    if (next.length >= 4) {
      const h = await sha256Hex(next);
      if (h === expectedPinHash) {
        onUnlock();
      } else if (next.length === 6) {
        setError('PIN non corretto. Riprova.');
        setDigits('');
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleVerifySubmit = async () => {
    if (digits.length < 4) {
      setError('Inserisci almeno 4 cifre.');
      return;
    }
    setChecking(true);
    const h = await sha256Hex(digits);
    setChecking(false);
    if (h === expectedPinHash) {
      onUnlock();
    } else {
      setError('PIN non corretto. Riprova.');
      setDigits('');
    }
  };

  const handleBiometric = async () => {
    setError('');
    try {
      if (window.PublicKeyCredential) {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          onUnlock();
          return;
        }
      }
      setError('Sensore biometrico non disponibile su questo dispositivo: usa il PIN.');
    } catch {
      setError('Autenticazione biometrica non riuscita: inserisci il PIN.');
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1320] px-4 py-8 text-white">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-[#0B1320] shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0FB] text-[#0A3D82]">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0B1320]">
            Rilievo CdS
          </h1>
          <p className="mt-1 text-sm font-medium text-[#334155]">
            {ente} · {comando}
          </p>
          <p className="mt-3 text-[15px] font-semibold text-[#0B1320]">
            Inserisci il PIN operatore
          </p>
        </div>

        {/* Indicatori cifre */}
        <div className="my-5 flex items-center justify-center gap-3" aria-label={`${digits.length} cifre inserite`}>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <span
              key={idx}
              className={`h-4 w-4 rounded-full border-2 transition-colors ${
                idx < digits.length
                  ? 'border-[#0A3D82] bg-[#0A3D82]'
                  : idx < 4
                    ? 'border-[#0B1320] bg-transparent'
                    : 'border-[#CBD5E1] bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[#FDEAEA] px-3 py-2.5 text-center text-sm font-bold text-[#A61B1B]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleDigit(k)}
              className="min-h-[60px] rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] font-mono text-2xl font-bold text-[#0B1320] transition-colors hover:bg-[#E8F0FB] active:scale-[0.97] tabular-nums"
            >
              {k}
            </button>
          ))}

          {biometriaAbilitata ? (
            <button
              type="button"
              onClick={handleBiometric}
              aria-label="Sblocca con biometria"
              className="flex min-h-[60px] items-center justify-center rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] text-[#0A3D82] transition-colors hover:bg-[#D5E4F9] active:scale-[0.97]"
            >
              <Fingerprint className="h-7 w-7" aria-hidden="true" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[60px] rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] font-mono text-2xl font-bold text-[#0B1320] transition-colors hover:bg-[#E8F0FB] active:scale-[0.97] tabular-nums"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Cancella ultima cifra"
            className="flex min-h-[60px] items-center justify-center rounded-xl border-2 border-[#CBD5E1] bg-white text-[#0B1320] transition-colors hover:bg-[#F4F6F9] active:scale-[0.97]"
          >
            <Delete className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleVerifySubmit}
          disabled={digits.length < 4 || checking}
          className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-4 text-base font-bold text-white transition-colors hover:bg-[#072D61] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
        >
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          Sblocca archivio
        </button>
      </div>
    </div>
  );
};
