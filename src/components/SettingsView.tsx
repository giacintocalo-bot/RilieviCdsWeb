import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Fingerprint,
  Lock,
  MapPin,
  Save,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { ImpostazioniApp } from '../types/accertamento';
import { clearAllData, saveSettings, sha256Hex } from '../lib/db';
import { ConfirmDialog } from './ConfirmDialog';
import { PWAInstallBanner } from './PWAInstallBanner';

interface SettingsViewProps {
  settings: ImpostazioniApp;
  onSettingsChange: (next: ImpostazioniApp) => void;
  onLockNow: () => void;
  onDataCleared: () => void;
}

type PermState = 'granted' | 'denied' | 'prompt' | 'unknown';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSettingsChange,
  onLockNow,
  onDataCleared,
}) => {
  const [draft, setDraft] = useState<ImpostazioniApp>(settings);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [cameraPerm, setCameraPerm] = useState<PermState>('unknown');
  const [geoPerm, setGeoPerm] = useState<PermState>('unknown');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const checkPerms = async () => {
      if (!navigator.permissions || !navigator.permissions.query) return;
      try {
        const g = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        setGeoPerm(g.state as PermState);
      } catch {
        // unsupported
      }
      try {
        const c = await navigator.permissions.query({ name: 'camera' as PermissionName });
        setCameraPerm(c.state as PermState);
      } catch {
        // unsupported
      }
    };
    checkPerms();
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({ ...prev, logoDataUrl: String(reader.result) }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveGeneral = () => {
    setErrorMsg('');
    saveSettings(draft);
    onSettingsChange(draft);
    setStatusMsg('Impostazioni salvate localmente.');
  };

  const handleSavePin = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (pinInput.length < 4 || pinInput.length > 6 || !/^\d+$/.test(pinInput)) {
      setErrorMsg('Il PIN deve contenere da 4 a 6 cifre numeriche.');
      return;
    }
    if (pinInput !== pinConfirm) {
      setErrorMsg('I due PIN inseriti non coincidono.');
      return;
    }
    const hash = await sha256Hex(pinInput);
    const updated: ImpostazioniApp = {
      ...draft,
      pinHash: hash,
      richiediPinAvvio: true,
    };
    saveSettings(updated);
    setDraft(updated);
    onSettingsChange(updated);
    setPinInput('');
    setPinConfirm('');
    setStatusMsg('PIN operatore configurato e attivato all’avvio.');
  };

  const handleRemovePin = () => {
    const updated: ImpostazioniApp = {
      ...draft,
      pinHash: undefined,
      richiediPinAvvio: false,
      biometriaAbilitata: false,
    };
    saveSettings(updated);
    setDraft(updated);
    onSettingsChange(updated);
    setStatusMsg('Blocco PIN disattivato.');
  };

  const handleClearArchive = async () => {
    setConfirmClearOpen(false);
    await clearAllData();
    const updated: ImpostazioniApp = { ...draft, ultimoProgressivoAnno: {} };
    saveSettings(updated);
    setDraft(updated);
    onSettingsChange(updated);
    onDataCleared();
    setStatusMsg('Tutti gli accertamenti e le foto locali sono stati eliminati.');
  };

  const renderPermText = (state: PermState) => {
    if (state === 'granted') return 'Concesso';
    if (state === 'denied') return 'Negato (riattiva dalle impostazioni del browser/telefono)';
    if (state === 'prompt') return 'Da richiedere al primo utilizzo';
    return 'Verifica dal browser';
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0B1320]">Impostazioni</h1>
        <p className="mt-1 text-[15px] text-[#334155]">
          Intestazione del report PDF A4, dati operatore predefiniti, sicurezza PIN e permessi.
        </p>
      </div>

      <PWAInstallBanner />

      {statusMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border-2 border-[#0F6D3F] bg-[#E7F5EE] px-4 py-3 text-sm font-bold text-[#0F6D3F]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border-2 border-[#A61B1B] bg-[#FDEAEA] px-4 py-3 text-sm font-bold text-[#A61B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Intestazione Ente / Comando / Operatore */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold text-[#0B1320]">Intestazione PDF e operatore</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="set-ente" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Ente di appartenenza
            </label>
            <input
              id="set-ente"
              type="text"
              value={draft.ente}
              onChange={(e) => setDraft((d) => ({ ...d, ente: e.target.value }))}
              placeholder="Es. Comune di Modena"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="set-comando" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Comando / Reparto
            </label>
            <input
              id="set-comando"
              type="text"
              value={draft.comando}
              onChange={(e) => setDraft((d) => ({ ...d, comando: e.target.value }))}
              placeholder="Es. Corpo di Polizia Locale"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="set-op" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Nome operatore predefinito
            </label>
            <input
              id="set-op"
              type="text"
              value={draft.operatoreDefault}
              onChange={(e) => setDraft((d) => ({ ...d, operatoreDefault: e.target.value }))}
              placeholder="Es. Ag. Mario Rossi"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 text-base font-medium text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="set-mat" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Matricola operatore
            </label>
            <input
              id="set-mat"
              type="text"
              value={draft.matricolaDefault}
              onChange={(e) => setDraft((d) => ({ ...d, matricolaDefault: e.target.value }))}
              placeholder="Es. 412"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-base font-bold text-[#0B1320]"
            />
          </div>
        </div>

        {/* Logo */}
        <div className="flex flex-wrap items-center gap-4 border-t border-[#E2E8F0] pt-4">
          {draft.logoDataUrl ? (
            <img
              src={draft.logoDataUrl}
              alt="Logo comando"
              className="h-16 w-16 rounded-xl border-2 border-[#CBD5E1] object-contain p-1"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-[#94A3B8] bg-[#F8FAFC] text-xs font-bold text-[#475569]">
              No logo
            </div>
          )}
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleLogoUpload}
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#0B1320] bg-white px-4 text-sm font-bold text-[#0B1320] hover:bg-[#F4F6F9]"
          >
            <Upload className="h-4 w-4" />
            Carica logo ente
          </button>
          {draft.logoDataUrl && (
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, logoDataUrl: undefined }))}
              className="min-h-[48px] px-3 text-sm font-bold text-[#A61B1B] hover:underline"
            >
              Rimuovi logo
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleSaveGeneral}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-6 text-base font-extrabold text-white hover:bg-[#072D61]"
        >
          <Save className="h-5 w-5" />
          Salva impostazioni intestazione
        </button>
      </section>

      {/* Sicurezza PIN & Biometria */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0B1320]">
              <Shield className="h-5 w-5 text-[#0A3D82]" />
              Accesso con PIN e biometria
            </h2>
            <p className="mt-1 text-sm text-[#334155]">
              Stato attuale:{' '}
              <strong className={draft.pinHash ? 'text-[#0F6D3F]' : 'text-[#8A4B00]'}>
                {draft.pinHash ? 'PIN attivo' : 'Non configurato'}
              </strong>
              . Il PIN viene memorizzato solo come hash SHA-256 locale.
            </p>
          </div>
          {draft.pinHash && (
            <button
              type="button"
              onClick={onLockNow}
              className="flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0B1320] px-4 text-sm font-bold text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0"
            >
              <Lock className="h-4 w-4" />
              Blocca ora
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pin-new" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              {draft.pinHash ? 'Nuovo PIN (4–6 cifre)' : 'Imposta PIN (4–6 cifre)'}
            </label>
            <input
              id="pin-new"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Es. 1234"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-lg font-bold text-[#0B1320]"
            />
          </div>
          <div>
            <label htmlFor="pin-conf" className="mb-1.5 block text-sm font-bold text-[#0B1320]">
              Conferma PIN
            </label>
            <input
              id="pin-conf"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinConfirm}
              onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
              placeholder="Ripeti le cifre"
              className="min-h-[52px] w-full rounded-xl border-2 border-[#94A3B8] bg-white px-3.5 font-mono text-lg font-bold text-[#0B1320]"
            />
          </div>
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-bold text-[#0B1320]">
          <input
            type="checkbox"
            checked={draft.biometriaAbilitata}
            onChange={(e) => {
              const updated = { ...draft, biometriaAbilitata: e.target.checked };
              setDraft(updated);
              saveSettings(updated);
              onSettingsChange(updated);
            }}
            className="h-5 w-5 accent-[#0A3D82]"
          />
          <Fingerprint className="h-5 w-5 text-[#0A3D82]" />
          <span>Consenti sblocco biometrico (se supportato dal dispositivo)</span>
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSavePin}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-5 text-sm font-extrabold text-white hover:bg-[#072D61]"
          >
            <Lock className="h-4 w-4" />
            Salva PIN
          </button>
          {draft.pinHash && (
            <button
              type="button"
              onClick={handleRemovePin}
              className="min-h-[50px] rounded-xl border-2 border-[#A61B1B] bg-white px-5 text-sm font-bold text-[#A61B1B] hover:bg-[#FDEAEA]"
            >
              Disattiva PIN
            </button>
          )}
        </div>
      </section>

      {/* Gestione permessi */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-3">
        <h2 className="text-lg font-extrabold text-[#0B1320]">Stato permessi dispositivo</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-[#F4F6F9] p-4">
            <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#0A3D82]" />
            <div>
              <div className="text-sm font-extrabold text-[#0B1320]">Fotocamera</div>
              <div className="text-sm text-[#334155]">{renderPermText(cameraPerm)}</div>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-[#F4F6F9] p-4">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0A3D82]" />
            <div>
              <div className="text-sm font-extrabold text-[#0B1320]">Posizione GPS</div>
              <div className="text-sm text-[#334155]">{renderPermText(geoPerm)}</div>
            </div>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[#475569]">
          Se un permesso risulta negato, puoi comunque inserire l’indirizzo manualmente e importare
          foto dalla galleria; per riattivarlo, apri le impostazioni di sicurezza del browser o di
          Android &gt; App &gt; Rilievo CdS &gt; Autorizzazioni.
        </p>
      </section>

      {/* Memoria privata */}
      <section className="rounded-2xl border-2 border-[#FDEAEA] bg-white p-5 space-y-3">
        <h2 className="text-lg font-extrabold text-[#A61B1B]">Memoria privata locale</h2>
        <p className="text-sm leading-relaxed text-[#334155]">
          Tutti gli accertamenti e le fotografie sono salvati esclusivamente nella memoria privata
          di questo dispositivo (IndexedDB locale; su Android in <code className="font-mono">filesDir</code> e database Room). Nessun dato viene trasmesso a server esterni.
        </p>
        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border-2 border-[#A61B1B] bg-[#FDEAEA] px-5 text-sm font-extrabold text-[#A61B1B] hover:bg-[#FBD5D5]"
        >
          <Trash2 className="h-4 w-4" />
          Elimina tutti i dati locali
        </button>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Eliminare l'intero archivio locale?"
        description="Tutti gli accertamenti, le bozze, le fotografie originali e i progressivi salvati in memoria verranno eliminati definitivamente."
        confirmLabel="Sì, elimina tutto"
        tone="danger"
        onConfirm={handleClearArchive}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
