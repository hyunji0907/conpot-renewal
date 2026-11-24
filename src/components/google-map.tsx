'use client';

import { useEffect, useRef, useState } from 'react';

export type MapPoint = { id: string; name: string; lat: number; lng: number };

const KOREA = { lat: 36.4, lng: 127.8 };

type LatLng = { lat: number; lng: number };

type GoogleMapInstance = {
  fitBounds: (bounds: { extend: (position: LatLng) => void }, padding?: { top: number; right: number; bottom: number; left: number }) => void;
  panTo: (position: LatLng) => void;
  setCenter: (position: LatLng) => void;
  setZoom: (zoom: number) => void;
};

type GoogleMarker = {
  setMap: (map: null) => void;
  setIcon: (icon: PinIcon) => void;
  getPosition: () => { lat: () => number; lng: () => number } | null;
  addListener: (name: string, handler: () => void) => void;
};

type PinIcon = {
  path: string;
  fillColor: string;
  fillOpacity: number;
  strokeWeight: number;
  scale: number;
  anchor: object;
  labelOrigin: object;
};

type GoogleNamespace = {
  maps: {
    Map: new (element: HTMLElement, options: {
      center: LatLng;
      zoom: number;
      disableDefaultUI: boolean;
      clickableIcons: boolean;
      gestureHandling: string;
    }) => GoogleMapInstance;
    Marker: new (options: {
      map: GoogleMapInstance;
      position: LatLng;
      title: string;
        label?: { text: string; color: string; fontSize: string; fontWeight: string; className?: string };
      icon: PinIcon;
    }) => GoogleMarker;
    LatLngBounds: new () => { extend: (position: LatLng) => void };
    Point: new (x: number, y: number) => object;
  };
};

declare global {
  interface Window {
    google?: GoogleNamespace;
    gm_authFailure?: () => void;
  }
}

let mapsPromise: Promise<void> | null = null;

function loadMaps(key: string) {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (!mapsPromise) {
    mapsPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=ko`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        mapsPromise = null;
        reject(new Error('지도를 불러오지 못했습니다.'));
      };
      document.head.appendChild(script);
    });
  }
  return mapsPromise;
}

function pinIcon(selected: boolean, name = ''): PinIcon {
  const maps = window.google?.maps;
  const scale = 1.35;
  const textWidth = name.length * 12;
  const labelX = 18.6 + (6 + textWidth / 2) / scale;
  return {
    path: 'M12 22.2s6.6-6.1 6.6-11.1a6.6 6.6 0 1 0-13.2 0c0 5 6.6 11.1 6.6 11.1Z',
    fillColor: selected ? '#6f31f9' : '#17191a',
    fillOpacity: 1,
    strokeWeight: 0,
    scale,
    anchor: maps ? new maps.Point(12, 22) : {},
    labelOrigin: maps ? new maps.Point(labelX, 11) : {},
  };
}

export function GoogleMapView({
  places,
  selectedId,
  onSelect,
  embedded = false,
}: {
  places: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  embedded?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const markersRef = useRef<Map<string, GoogleMarker>>(new Map());
  const namesRef = useRef<Map<string, string>>(new Map());
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  onSelectRef.current = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!apiKey) {
      setError('지도 키가 없습니다.');
      return;
    }
    let cancelled = false;
    const previousAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) setError('구글 지도 키 제한 때문에 지도를 열지 못했습니다. 리퍼러에 localhost:3000 이 있는지 확인해 주세요.');
    };
    loadMaps(apiKey)
      .then(() => {
        if (cancelled || mapRef.current || !containerRef.current || !window.google) return;
        mapRef.current = new window.google.maps.Map(containerRef.current, {
          center: KOREA,
          zoom: 7,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: embedded ? 'none' : 'greedy',
        });
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : '지도를 불러오지 못했습니다.');
      });
    return () => {
      cancelled = true;
      window.gm_authFailure = previousAuthFailure;
    };
  }, [apiKey, embedded]);

  const placesKey = places.map((place) => `${place.id}:${place.lat}:${place.lng}:${place.name}`).join('|');

  useEffect(() => {
    const map = mapRef.current;
    const google = window.google;
    if (!ready || !map || !google) return;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current.clear();
    namesRef.current.clear();
    if (places.length === 0) {
      map.setCenter(KOREA);
      map.setZoom(7);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const place of places) {
      const marker = new google.maps.Marker({
        map,
        position: { lat: place.lat, lng: place.lng },
        title: place.name,
        label: embedded
          ? undefined
          : { text: place.name, color: '#17191a', fontSize: '12px', fontWeight: '700', className: 'conpot-pin-label' },
        icon: pinIcon(place.id === selectedId, place.name),
      });
      marker.addListener('click', () => {
        onSelectRef.current(place.id);
        map.panTo({ lat: place.lat, lng: place.lng });
      });
      markersRef.current.set(place.id, marker);
      namesRef.current.set(place.id, place.name);
      bounds.extend({ lat: place.lat, lng: place.lng });
    }
    if (places.length === 1) {
      map.setCenter({ lat: places[0].lat, lng: places[0].lng });
      map.setZoom(embedded ? 16 : 15);
    } else {
      map.fitBounds(bounds, { top: 120, right: 48, bottom: 280, left: 48 });
    }
    // selectedId is applied below so choosing a pin does not refit the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedded, placesKey, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markersRef.current.forEach((marker, id) => marker.setIcon(pinIcon(id === selectedId, namesRef.current.get(id) ?? '')));
  }, [ready, selectedId]);

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
      {error ? <p className="absolute inset-x-6 top-24 rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#d92d20] shadow">{error}</p> : null}
    </div>
  );
}
