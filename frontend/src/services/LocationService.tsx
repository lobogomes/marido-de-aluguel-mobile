import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';
import { Coordinates } from '../types';

export type LocationStatus = 'loading' | 'granted' | 'denied';

type LocationServiceValue = {
  status: LocationStatus;
  /** `null` sem permissão ou quando o aparelho não conseguiu a posição. */
  coords: Coordinates | null;
  /** Cidade da posição atual, quando a geocodificação reversa estiver disponível. */
  city: string | null;
  /** Pede a posição de novo e devolve as coordenadas (`null` sem permissão). */
  refresh: () => Promise<Coordinates | null>;
};

const LocationContext = createContext<LocationServiceValue | null>(null);

async function cityOf(coords: Coordinates): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: coords.lat, longitude: coords.lng });
    if (!place) return null;
    const city = place.city ?? place.subregion;
    return [city, place.region].filter(Boolean).join(', ') || null;
  } catch {
    return null; // Ex.: web sem chave de geocodificação; a cidade é só informativa.
  }
}

/** Pede a localização uma vez; sem permissão o app segue buscando sem coordenadas. */
export function LocationServiceProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>('loading');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [city, setCity] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<Coordinates | null> => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setCoords(null);
        setStatus('denied');
        return null;
      }
      const position =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const next = { lat: position.coords.latitude, lng: position.coords.longitude };
      setCoords(next);
      setStatus('granted');
      setCity(await cityOf(next));
      return next;
    } catch {
      setCoords(null);
      setStatus('denied');
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ status, coords, city, refresh }), [status, coords, city, refresh]);

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationService(): LocationServiceValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationService deve ser usado dentro de LocationServiceProvider');
  return ctx;
}
