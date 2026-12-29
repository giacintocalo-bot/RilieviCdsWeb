import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Lock,
  Plus,
  Settings,
  WifiOff,
} from 'lucide-react';
import {
  Accertamento,
  FotoAccertamento,
  ImpostazioniApp,
} from './types/accertamento';
import {
  createId,
  deleteAccertamento,
  formatOperatoreDefault,
  getAllFotoCounts,
  getFotoByAccertamento,
  getLocalDatetimeInputValue,
  getNextProgressive,
  listAccertamenti,
  loadSettings,
  saveAccertamento,
  saveFoto,
} from './lib/db';
import { generateDemoEvidenceFotos } from './lib/imageUtils';
import { ListView } from './components/ListView';
import { FormView } from './components/FormView';
import { ReportPreviewView } from './components/ReportPreviewView';
import { SettingsView } from './components/SettingsView';
import { AndroidCodeView } from './components/AndroidCodeView';
import { PinLockScreen } from './components/PinLockScreen';
import { ConfirmDialog } from './components/ConfirmDialog';

type Screen = 'list' | 'form' | 'preview' | 'settings' | 'android';

export default function App() {
  const [settings, setSettings] = useState<ImpostazioniApp>(() => loadSettings());
  const [locked, setLocked] = useState<boolean>(() => {
    const s = loadSettings();
    return Boolean(s.pinHash && s.richiediPinAvvio);
  });

  const [screen, setScreen] = useState<Screen>('list');
  const [items, setItems] = useState<Accertamento[]>([]);
  const [fotoCounts, setFotoCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const [activeAcc, setActiveAcc] = useState<Accertamento | null>(null);
  const [activeFoto, setActiveFoto] = useState<FotoAccertamento[]>([]);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [accToDelete, setAccToDelete] = useState<Accertamento | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const refreshList = useCallback(async () => {
    const [list, counts] = await Promise.all([listAccertamenti(), getAllFotoCounts()]);
    setItems(list);
    setFotoCounts(counts);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleCreateNew = () => {
    const now = new Date();
    const anno = now.getFullYear();
    const prog = getNextProgressive(anno);
    const fresh: Accertamento = {
      id: createId('acc'),
      anno,
      numeroProgressivo: prog.numeroProgressivo,
      codiceProgressivo: prog.codiceProgressivo,
      dataOra: getLocalDatetimeInputValue(now),
      tipoStrada: 'urbana',
      luogo: '',
      kmOCivico: '',
      latoStrada: 'destro',
      direzioneMarcia: '',
      articolo: '',
      comma: '',
      descrizione: '',
      targa: '',
      operatore: formatOperatoreDefault(settings),
      stato: 'bozza',
      gps: null,
      creatoAt: now.toISOString(),
      aggiornatoAt: now.toISOString(),
    };
    setActiveAcc(fresh);
    setActiveFoto([]);
    setIsNewRecord(true);
    setScreen('form');
    window.scrollTo({ top: 0 });
  };

  const handleEdit = async (acc: Accertamento) => {
    const photos = await getFotoByAccertamento(acc.id);
    setActiveAcc(acc);
    setActiveFoto(photos);
    setIsNewRecord(false);
    setScreen('form');
    window.scrollTo({ top: 0 });
  };

  const handlePreview = async (acc: Accertamento) => {
    const photos = await getFotoByAccertamento(acc.id);
    setActiveAcc(acc);
    setActiveFoto(photos);
    setScreen('preview');
    window.scrollTo({ top: 0 });
  };

  const handleConfirmDelete = async () => {
    if (!accToDelete) return;
    await deleteAccertamento(accToDelete.id);
    setAccToDelete(null);
    await refreshList();
    if (activeAcc?.id === accToDelete.id) {
      setActiveAcc(null);
      setActiveFoto([]);
      setScreen('list');
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      const now = new Date();
      const anno = now.getFullYear();
      const prog = getNextProgressive(anno);
      const demo: Accertamento = {
        id: createId('acc'),
        anno,
        numeroProgressivo: prog.numeroProgressivo,
        codiceProgressivo: prog.codiceProgressivo,
        dataOra: getLocalDatetimeInputValue(now),
        tipoStrada: 'urbana',
        luogo: 'Via Emilia Centro',
        kmOCivico: 'Civ. 42',
        latoStrada: 'destro',
        direzioneMarcia: '',
        articolo: '158',
        comma: '1 lett. f',
        descrizione:
          'Sosta in corrispondenza dello spazio riservato alla fermata autobus, con segnaletica verticale e orizzontale chiaramente visibile (dato dimostrativo).',
        targa: 'GH 482 KZ',
        operatore: formatOperatoreDefault(settings) || 'Ag. Demo (Matr. 001)',
        stato: 'completato',
        gps: {
          latitudine: 44.647128,
          longitudine: 10.925227,
          precisioneMetri: 8,
          rilevataAt: now.toISOString(),
          indirizzoProposto: 'Via Emilia Centro, 42 — Modena',
        },
        creatoAt: now.toISOString(),
        aggiornatoAt: now.toISOString(),
      };
      await saveAccertamento(demo);
      const photos = await generateDemoEvidenceFotos(demo);
      for (const p of photos) {
        await saveFoto(p);
      }
      await refreshList();
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleLockClick = () => {
    if (settings.pinHash) {
      setLocked(true);
    } else {
      setScreen('settings');
    }
  };

  if (locked && settings.pinHash) {
    return (
      <PinLockScreen
        expectedPinHash={settings.pinHash}
        biometriaAbilitata={settings.biometriaAbilitata}
        ente={settings.ente}
        comando={settings.comando}
        onUnlock={() => setLocked(false)}
      />
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F6F9] text-[#0B1320] flex flex-col">
      {/* Header 3 zone pulito */}
      <header className="sticky top-0 z-30 border-b-2 border-[#CBD5E1] bg-white no-print">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 md:gap-8 px-3 sm:px-6">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => {
              setScreen('list');
              refreshList();
            }}
            className="text-lg font-extrabold tracking-tight text-[#0A3D82] whitespace-nowrap shrink-0"
          >
            Rilievo CdS
          </button>

          {/* Zone 2: Navigazione desktop */}
          <nav className="hidden md:flex items-center gap-6 text-[15px] font-bold text-[#334155]">
            <button
              type="button"
              onClick={() => {
                setScreen('list');
                refreshList();
              }}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                screen === 'list' || screen === 'form' || screen === 'preview'
                  ? 'border-[#0A3D82] text-[#0A3D82]'
                  : 'border-transparent hover:text-[#0B1320]'
              }`}
            >
              Accertamenti
            </button>
            <button
              type="button"
              onClick={handleCreateNew}
              className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-[#0B1320]"
            >
              Nuovo rilievo
            </button>
            <button
              type="button"
              onClick={() => setScreen('settings')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                screen === 'settings'
                  ? 'border-[#0A3D82] text-[#0A3D82]'
                  : 'border-transparent hover:text-[#0B1320]'
              }`}
            >
              Impostazioni
            </button>
          </nav>

          {/* Zone 3: Singola azione primaria */}
          <button
            type="button"
            onClick={handleLockClick}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0B1320] px-4 text-sm font-bold text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {settings.pinHash ? 'Blocca' : 'Sicurezza'}
          </button>
        </div>
      </header>

      {/* Avviso offline reale */}
      {!isOnline && (
        <div className="bg-[#FEF3DC] border-b border-[#8A4B00]/40 px-4 py-2 text-center text-xs font-bold text-[#8A4B00] no-print">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-4 w-4" />
            Modalità offline: accertamenti, foto e PDF funzionano regolarmente; la proposta automatica dell’indirizzo GPS riprenderà quando torna la rete.
          </span>
        </div>
      )}

      {/* Contenuto principale */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 md:px-6 py-5 sm:py-6 pb-24 md:pb-10">
        {loading ? (
          <div className="py-16 text-center text-base font-bold text-[#334155]">
            Caricamento archivio locale...
          </div>
        ) : screen === 'list' ? (
          <ListView
            items={items}
            fotoCounts={fotoCounts}
            onCreateNew={handleCreateNew}
            onEdit={handleEdit}
            onPreview={handlePreview}
            onRequestDelete={(acc) => setAccToDelete(acc)}
            onLoadDemo={handleLoadDemo}
            loadingDemo={loadingDemo}
          />
        ) : screen === 'form' && activeAcc ? (
          <FormView
            initial={activeAcc}
            initialFoto={activeFoto}
            isNew={isNewRecord}
            onSaved={async (saved, photos) => {
              setActiveAcc(saved);
              setActiveFoto(photos);
              setIsNewRecord(false);
              await refreshList();
            }}
            onOpenPreview={async (saved, photos) => {
              setActiveAcc(saved);
              setActiveFoto(photos);
              setIsNewRecord(false);
              await refreshList();
              setScreen('preview');
              window.scrollTo({ top: 0 });
            }}
            onBack={() => {
              refreshList();
              setScreen('list');
            }}
          />
        ) : screen === 'preview' && activeAcc ? (
          <ReportPreviewView
            accertamento={activeAcc}
            foto={activeFoto}
            settings={settings}
            onAccertamentoChange={(updated) => {
              setActiveAcc(updated);
              refreshList();
            }}
            onBack={() => {
              refreshList();
              setScreen('list');
            }}
            onEdit={() => setScreen('form')}
          />
        ) : screen === 'settings' ? (
          <SettingsView
            settings={settings}
            onSettingsChange={setSettings}
            onLockNow={() => setLocked(true)}
            onDataCleared={refreshList}
          />
        ) : (
          <AndroidCodeView />
        )}
      </main>

      {/* Bottom navigation mobile (<= 15% altezza) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-3 border-t-2 border-[#CBD5E1] bg-white pb-safe md:hidden no-print"
        aria-label="Navigazione principale mobile"
      >
        <button
          type="button"
          onClick={() => {
            setScreen('list');
            refreshList();
          }}
          className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            screen === 'list' || screen === 'form' || screen === 'preview'
              ? 'text-[#0A3D82]'
              : 'text-[#475569]'
          }`}
        >
          <ClipboardList className="h-5 w-5" />
          <span>Elenco</span>
        </button>
        <button
          type="button"
          onClick={handleCreateNew}
          className="flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#0A3D82]"
        >
          <Plus className="h-5 w-5" />
          <span>Nuovo</span>
        </button>
        <button
          type="button"
          onClick={() => setScreen('settings')}
          className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            screen === 'settings' ? 'text-[#0A3D82]' : 'text-[#475569]'
          }`}
        >
          <Settings className="h-5 w-5" />
          <span>Opzioni</span>
        </button>
      </nav>

      <ConfirmDialog
        open={Boolean(accToDelete)}
        title={`Eliminare l'accertamento ${accToDelete?.codiceProgressivo ?? ''}?`}
        description="Verranno eliminati definitivamente dalla memoria locale tutti i dati e le fotografie associate a questo accertamento."
        confirmLabel="Elimina"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setAccToDelete(null)}
      />
    </div>
  );
}
