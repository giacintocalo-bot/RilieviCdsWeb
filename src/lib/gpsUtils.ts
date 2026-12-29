import { PosizioneGps } from '../types/accertamento';

export type GpsErrorKind = 'non_supportato' | 'permesso_negato' | 'posizione_non_disponibile' | 'timeout';

export interface GpsResult {
  ok: true;
  posizione: PosizioneGps;
}

export interface GpsFailure {
  ok: false;
  tipo: GpsErrorKind;
  messaggio: string;
}

export const SOGLIA_PRECISIONE_SCARSA_METRI = 25;

export async function rilevaPosizioneGps(): Promise<GpsResult | GpsFailure> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return {
      ok: false,
      tipo: 'non_supportato',
      messaggio: 'Questo dispositivo o browser non supporta il rilevamento GPS.',
    };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lon = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy);
        const rilevataAt = new Date(pos.timestamp).toISOString();

        let indirizzoProposto: string | undefined;
        if (navigator.onLine) {
          indirizzoProposto = await reverseGeocodeNominatim(lat, lon);
        }

        resolve({
          ok: true,
          posizione: {
            latitudine: lat,
            longitudine: lon,
            precisioneMetri: acc,
            rilevataAt,
            indirizzoProposto,
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            tipo: 'permesso_negato',
            messaggio:
              'Permesso di localizzazione negato. Abilita la posizione dalle impostazioni del browser o del telefono per acquisire le coordinate.',
          });
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          resolve({
            ok: false,
            tipo: 'posizione_non_disponibile',
            messaggio:
              'GPS spento o segnale non disponibile. Attiva la localizzazione ad alta precisione e spostati in un punto all’aperto.',
          });
        } else {
          resolve({
            ok: false,
            tipo: 'timeout',
            messaggio:
              'Tempo scaduto durante il rilevamento GPS. Verifica che il GPS sia attivo e riprova.',
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      }
    );
  });
}

async function reverseGeocodeNominatim(lat: number, lon: number): Promise<string | undefined> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=it`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);
    if (!res.ok) return undefined;
    const data = await res.json();
    const addr = data?.address;
    if (!addr) return data?.display_name;
    const via = addr.road || addr.pedestrian || addr.footway || addr.square || addr.highway;
    const civico = addr.house_number ? `, ${addr.house_number}` : '';
    const comune = addr.city || addr.town || addr.village || addr.municipality;
    if (via && comune) return `${via}${civico} — ${comune}`;
    if (via) return `${via}${civico}`;
    return typeof data?.display_name === 'string'
      ? data.display_name.split(',').slice(0, 3).join(',').trim()
      : undefined;
  } catch {
    return undefined;
  }
}

export function getGoogleMapsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

export function getOsmUrl(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;
}

export function formatCoord(lat: number, lon: number): string {
  return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}
