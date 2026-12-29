export type StatoAccertamento = 'bozza' | 'completato';

export type TipoStrada = 'urbana' | 'extraurbana';

export type LatoStrada = 'destro' | 'sinistro' | 'centro_carreggiata';

export interface PosizioneGps {
  latitudine: number;
  longitudine: number;
  precisioneMetri: number;
  rilevataAt: string; // ISO string
  indirizzoProposto?: string;
}

export interface FotoAccertamento {
  id: string;
  accertamentoId: string;
  ordine: number;
  origine: 'camera' | 'galleria';
  scattataAt: string; // ISO string
  latitudine?: number;
  longitudine?: number;
  precisioneMetri?: number;
  nomeFile: string;
  mimeType: string;
  originalDataUrl: string; // Original image kept intact
  pdfCompressedDataUrl: string; // Compressed JPEG copy for PDF export
  larghezza: number;
  altezza: number;
  dimensioneOriginaleBytes: number;
  dimensioneCompressaBytes: number;
}

export interface Accertamento {
  id: string;
  anno: number;
  numeroProgressivo: number;
  codiceProgressivo: string; // e.g. "2026/0001"
  dataOra: string; // datetime-local value "YYYY-MM-DDTHH:mm"
  tipoStrada: TipoStrada;
  luogo: string; // strada o via
  kmOCivico: string;
  latoStrada: LatoStrada;
  direzioneMarcia: string; // obbligatoria/usata per extraurbane
  articolo: string;
  comma: string;
  descrizione: string;
  targa: string; // facoltativa
  operatore: string;
  stato: StatoAccertamento;
  gps: PosizioneGps | null;
  firmaOperatoreDataUrl?: string;
  creatoAt: string;
  aggiornatoAt: string;
}

export interface ImpostazioniApp {
  ente: string;
  comando: string;
  logoDataUrl?: string;
  operatoreDefault: string;
  matricolaDefault: string;
  pinHash?: string; // SHA-256 hex
  richiediPinAvvio: boolean;
  biometriaAbilitata: boolean;
  webAuthnCredentialId?: string;
  ultimoProgressivoAnno: Record<number, number>;
}

export interface FiltroAccertamenti {
  query: string;
  dataDa: string;
  dataA: string;
  articolo: string;
  stato: 'tutti' | StatoAccertamento;
}

export const LATO_STRADA_LABEL: Record<LatoStrada, string> = {
  destro: 'Lato destro',
  sinistro: 'Lato sinistro',
  centro_carreggiata: 'Centro carreggiata',
};

export const TIPO_STRADA_LABEL: Record<TipoStrada, string> = {
  urbana: 'Strada urbana',
  extraurbana: 'Strada extraurbana',
};

export const STATO_LABEL: Record<StatoAccertamento, string> = {
  bozza: 'Bozza',
  completato: 'Completato',
};
