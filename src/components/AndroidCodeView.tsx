import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree, Terminal } from 'lucide-react';
import {
  ANDROID_PHASES,
  ANDROID_PROJECT_TREE,
  ANDROID_SOURCE_FILES,
} from '../lib/androidProjectFiles';
import { copySummaryToClipboard } from '../lib/shareUtils';
import { downloadAndroidProjectZip } from '../lib/zipExporter';
import { PWAInstallBanner } from './PWAInstallBanner';

export const AndroidCodeView: React.FC = () => {
  const [selectedPhase, setSelectedPhase] = useState<number>(1);
  const [selectedPath, setSelectedPath] = useState<string>(ANDROID_SOURCE_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  const visibleFiles = useMemo(
    () => ANDROID_SOURCE_FILES.filter((f) => f.phase === selectedPhase),
    [selectedPhase]
  );

  const activeFile = useMemo(
    () =>
      ANDROID_SOURCE_FILES.find((f) => f.path === selectedPath) ??
      visibleFiles[0] ??
      ANDROID_SOURCE_FILES[0],
    [selectedPath, visibleFiles]
  );

  const handlePhaseChange = (phase: number) => {
    setSelectedPhase(phase);
    const first = ANDROID_SOURCE_FILES.find((f) => f.phase === phase);
    if (first) setSelectedPath(first.path);
  };

  const handleCopy = async () => {
    const ok = await copySummaryToClipboard(activeFile.content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadZip = async () => {
    setZipping(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <PWAInstallBanner />

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0B1320]">
            Progetto Android (Kotlin / Compose)
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] text-[#334155]">
            Struttura MVVM, modello dati Room, codice per fasi (1–5), workflow GitHub Actions per
            generare l’APK nel cloud senza Android Studio e guida USB/ADB.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={zipping}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0A3D82] px-6 text-base font-extrabold text-white hover:bg-[#072D61] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Download className="h-5 w-5" />
          {zipping ? 'Preparazione ZIP...' : 'Scarica progetto (.zip)'}
        </button>
      </div>

      {/* Albero progetto + Fasi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0B1320]">
            <FolderTree className="h-5 w-5 text-[#0A3D82]" />
            Struttura progetto MVVM
          </h2>
          <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl bg-[#0B1320] p-4 font-mono text-xs leading-relaxed text-[#E2E8F0]">
            {ANDROID_PROJECT_TREE}
          </pre>
        </section>

        <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0B1320]">
            Sviluppo guidato per fasi
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ANDROID_PHASES.map((p) => {
              const active = selectedPhase === p.phase;
              return (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() => handlePhaseChange(p.phase)}
                  className={`rounded-xl border-2 p-4 text-left transition-colors ${
                    active
                      ? 'border-[#0A3D82] bg-[#E8F0FB]'
                      : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0B1320]'
                  }`}
                >
                  <div className="text-sm font-extrabold text-[#0B1320]">{p.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#334155]">{p.summary}</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Browser file sorgente */}
      <section className="rounded-2xl border-2 border-[#CBD5E1] bg-white overflow-hidden">
        <div className="border-b-2 border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center gap-2">
          {visibleFiles.map((f) => {
            const name = f.path.split('/').pop() || f.path;
            const active = activeFile.path === f.path;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0B1320] text-white'
                    : 'border border-[#CBD5E1] bg-white text-[#0B1320] hover:bg-[#E2E8F0]'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                {name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#0B1320]">{activeFile.title}</div>
            <div className="font-mono text-xs text-[#475569] truncate">{activeFile.path}</div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[42px] items-center gap-1.5 rounded-lg border-2 border-[#0A3D82] bg-white px-3.5 text-xs font-bold text-[#0A3D82] hover:bg-[#E8F0FB] whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copiato' : 'Copia file'}
          </button>
        </div>

        <pre className="max-h-[540px] overflow-auto bg-[#0B1320] p-5 font-mono text-xs leading-relaxed text-[#F1F5F9]">
          {activeFile.content}
        </pre>
      </section>

      {/* Installazione su dispositivo tramite PC (USB / ADB) */}
      <section className="rounded-2xl border-2 border-[#0B1320] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0B1320]">
            <Terminal className="h-5 w-5 text-[#0A3D82]" />
            Installazione su dispositivo Android tramite PC
          </h2>
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={zipping}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#0A3D82] bg-[#E8F0FB] px-4 text-sm font-bold text-[#0A3D82] hover:bg-[#D5E4F9] disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            {zipping ? 'Preparazione...' : 'Scarica ZIP + script USB'}
          </button>
        </div>

        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3 text-sm leading-relaxed text-[#334155]">
          <li className="rounded-xl bg-[#F4F6F9] p-4">
            <div className="font-extrabold text-[#0B1320]">1. Prepara il telefono</div>
            <p className="mt-1">
              Vai in <strong>Impostazioni &gt; Info telefono</strong>, tocca 7 volte{' '}
              <strong>Numero build</strong>, poi attiva <strong>Debug USB</strong> in{' '}
              <em>Opzioni sviluppatore</em>. Collega il cavo USB dati e accetta il popup sul display.
            </p>
          </li>
          <li className="rounded-xl bg-[#F4F6F9] p-4">
            <div className="font-extrabold text-[#0B1320]">2. Apri in Android Studio</div>
            <p className="mt-1">
              Estrai lo ZIP scaricato, apri la cartella <code>RilievoCdS</code> in Android Studio
              (Ladybug 2024.2+), attendi <strong>Gradle Sync</strong> e premi <strong>Run (▶)</strong>{' '}
              sul telefono selezionato.
            </p>
          </li>
          <li className="rounded-xl bg-[#F4F6F9] p-4">
            <div className="font-extrabold text-[#0B1320]">3. Oppure script ADB inclusi</div>
            <p className="mt-1">
              Nello ZIP trovi <code>installa_su_dispositivo.bat</code> (Windows) e{' '}
              <code>installa_su_dispositivo.sh</code> (macOS/Linux), oltre a{' '}
              <code>README_APK.md</code> con la risoluzione problemi USB.
            </p>
          </li>
        </ol>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm leading-relaxed text-[#334155]">
          <div className="rounded-xl bg-[#F4F6F9] p-4">
            <h3 className="font-extrabold text-[#0B1320]">Comandi rapidi USB / ADB da terminale</h3>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0B1320] px-3 py-2.5 font-mono text-xs leading-relaxed text-white">{`adb devices
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n it.polizia.rilievocds/.MainActivity`}</pre>
          </div>
          <div className="rounded-xl bg-[#F4F6F9] p-4">
            <h3 className="font-extrabold text-[#0B1320]">APK firmato di Release (definitivo)</h3>
            <p className="mt-1">
              Quando i test su strada sono ok, scegli{' '}
              <strong>Build &gt; Generate Signed App Bundle / APK &gt; APK</strong>, usa il tuo
              keystore <code>.jks</code> e la variante <strong>release</strong>. Output in{' '}
              <code>app/build/outputs/apk/release/app-release.apk</code>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
