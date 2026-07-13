import { useState, useCallback } from 'react';

export interface NearbyHospital {
  id: number;
  name: string;
  address: string;
  phone: string;
  lat: number;
  lon: number;
  distance: number; // km
  rating?: number;
}

export type Status = 'idle' | 'locating' | 'fetching' | 'done' | 'denied' | 'error';

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return parseFloat((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function buildAddress(tags: Record<string, string>): string {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : tags['addr:full'] || 'Address not available';
}

async function overpassQuery(lat: number, lon: number, radius = 10000): Promise<NearbyHospital[]> {
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:${radius},${lat},${lon});
      way["amenity"="hospital"](around:${radius},${lat},${lon});
      node["amenity"="clinic"](around:${radius},${lat},${lon});
      node["healthcare"="hospital"](around:${radius},${lat},${lon});
      node["healthcare"="centre"](around:${radius},${lat},${lon});
    );
    out center tags;
  `;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  const data = await res.json();
  return (data.elements || [])
    .map((el: any) => {
      const tags: Record<string, string> = el.tags || {};
      const name = tags.name || tags['name:en'] || 'Unnamed Hospital';
      const elLat = el.lat ?? el.center?.lat;
      const elLon = el.lon ?? el.center?.lon;
      if (!elLat || !elLon) return null;
      return {
        id: el.id,
        name,
        address: buildAddress(tags),
        phone: tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '',
        lat: elLat,
        lon: elLon,
        distance: haversine(lat, lon, elLat, elLon),
      } as NearbyHospital;
    })
    .filter(Boolean)
    .sort((a: NearbyHospital, b: NearbyHospital) => a.distance - b.distance)
    .slice(0, 30);
}

export function useNearbyHospitals() {
  const [allHospitals, setAllHospitals] = useState<NearbyHospital[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  // searchMode: 'gps' means fetched via GPS, 'place' means fetched via place name search
  const [searchMode, setSearchMode] = useState<'gps' | 'place'>('gps');

  // ── Fetch by coordinates (GPS or geocoded place) ──────────────────────────
  const fetchByCoords = useCallback(async (lat: number, lon: number, mode: 'gps' | 'place') => {
    setStatus('fetching');
    setUserLocation({ lat, lon });
    setSearchMode(mode);
    try {
      const results = await overpassQuery(lat, lon);
      setAllHospitals(results);
      setStatus('done');
    } catch {
      setError('Failed to fetch hospitals. Please check your connection and try again.');
      setStatus('error');
    }
  }, []);

  // ── GPS location request ──────────────────────────────────────────────────
  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setStatus('error');
      return;
    }
    setStatus('locating');
    setError('');
    navigator.geolocation.getCurrentPosition(
      pos => fetchByCoords(pos.coords.latitude, pos.coords.longitude, 'gps'),
      err => {
        if (err.code === err.PERMISSION_DENIED) {
          setError('Location permission denied. Please allow location access and try again.');
          setStatus('denied');
        } else {
          setError('Unable to retrieve your location. Please try again.');
          setStatus('error');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, [fetchByCoords]);

  // ── Search hospitals by place name via Nominatim geocoding ────────────────
  const searchByPlace = useCallback(async (placeName: string) => {
    if (!placeName.trim()) return;
    setStatus('fetching');
    setError('');
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(placeName)}&format=json&limit=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const geoData = await geoRes.json();
      if (!geoData.length) {
        setError(`No location found for "${placeName}". Try a different city or area name.`);
        setStatus('error');
        return;
      }
      const { lat, lon } = geoData[0];
      await fetchByCoords(parseFloat(lat), parseFloat(lon), 'place');
    } catch {
      setError('Failed to geocode the location. Please check your connection and try again.');
      setStatus('error');
    }
  }, [fetchByCoords]);

  const retry = useCallback(() => {
    setAllHospitals([]);
    setError('');
    setStatus('idle');
  }, []);

  return {
    allHospitals,
    status,
    error,
    userLocation,
    searchMode,
    requestLocation,
    searchByPlace,
    retry,
  };
}
