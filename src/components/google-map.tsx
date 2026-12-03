'use client';

import { useEffect, useRef, useState } from 'react';

export type MapPoint = { id: string; name: string; lat: number; lng: number };

const KOREA = { lat: 36.4, lng: 127.8 };

type LatLng = { lat: number; lng: number };

type MapPadding = { top: number; right: number; bottom: number; left: number };

type GoogleMapInstance = {
  fitBounds: (bounds: { extend: (position: LatLng) => void }, padding?: MapPadding) => void;
  getZoom: () => number | undefined;
  panTo: (position: LatLng) => void;
  setCenter: (position: LatLng) => void;
  setOptions: (options: { minZoom: number }) => void;
  setZoom: (zoom: number) => void;
};

type MarkerIcon = PinIcon | CircleIcon;

type CircleIcon = {
  path: number;
  scale: number;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWeight: number;
};

type GoogleMarker = {
  setMap: (map: null) => void;
  setIcon: (icon: PinIcon) => void;
  getPosition: () => { lat: () => number; lng: () => number } | null;
  addListener: (name: string, handler: () => void) => void;
};

type GooglePolyline = { setMap: (map: null) => void };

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
      minZoom?: number;
      disableDefaultUI: boolean;
      zoomControl?: boolean;
      clickableIcons: boolean;
      gestureHandling: string;
    }) => GoogleMapInstance;
    Marker: new (options: {
      map: GoogleMapInstance;
      position: LatLng;
      title: string;
      zIndex?: number;
      label?: { text: string; color: string; fontSize: string; fontWeight: string; className?: string };
      icon: MarkerIcon;
    }) => GoogleMarker;
    Polyline: new (options: {
      map: GoogleMapInstance;
      path: LatLng[];
      strokeOpacity: number;
      zIndex?: number;
      icons: { icon: { path: string; strokeOpacity: number; strokeColor: string; scale: number }; offset: string; repeat: string }[];
    }) => GooglePolyline;
    LatLngBounds: new () => { extend: (position: LatLng) => void };
    Point: new (x: number, y: number) => object;
    SymbolPath: { CIRCLE: number };
    event: { addListenerOnce: (instance: object, name: string, handler: () => void) => void };
  };
};

declare global {
  interface Window {
    google?: GoogleNamespace;
    gm_authFailure?: () => void;
  }
}

let mapsPromise: Promise<void> | null = null;
let mapsBlocked = false;
let mapErrorFilterReady = false;
const mapBlockListeners = new Set<() => void>();
const MAP_NOTICE = ['이 웹사이트의 소유자이신가요', 'Do you own this website'];

function dismissGoogleMapNotice(root: ParentNode = document.body) {
  root.querySelectorAll?.('.gm-err-container').forEach((node) => node.remove());
  const links = [...(root.querySelectorAll?.('a') ?? [])];
  if (root instanceof HTMLAnchorElement) links.unshift(root);
  for (const link of links) {
    if (!MAP_NOTICE.some((phrase) => (link.textContent || '').includes(phrase))) continue;
    const box = link.closest('div');
    if (!box || box.querySelector('canvas, input')) continue;
    if (box.clientHeight < 240) box.remove();
  }
}

function rememberMapsBlocked() {
  mapsBlocked = true;
  mapBlockListeners.forEach((listener) => listener());
}

function mapsAreBlocked() {
  return mapsBlocked;
}

function installMapErrorFilter() {
  if (mapErrorFilterReady || typeof window === 'undefined') return;
  mapErrorFilterReady = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const text = args.map((item) => (typeof item === 'string' ? item : item instanceof Error ? item.message : '')).join(' ');
    if (text.includes('Maps Demo Key limit reached') || text.includes('OverQuotaMapError') || text.includes('Google Maps JavaScript API error')) {
      rememberMapsBlocked();
      dismissGoogleMapNotice();
      return;
    }
    original(...args);
  };
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) dismissGoogleMapNotice(node);
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  dismissGoogleMapNotice();
}

function watchMapLimit(onBlocked: () => void) {
  installMapErrorFilter();
  if (mapsAreBlocked()) onBlocked();
  mapBlockListeners.add(onBlocked);
  return () => mapBlockListeners.delete(onBlocked);
}

function loadMaps(key: string) {
  if (mapsAreBlocked()) return Promise.resolve();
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

const WORLD_TILE = 256;

function zoomThatFills(element: HTMLElement) {
  const span = Math.max(element.clientWidth, element.clientHeight);
  if (span <= WORLD_TILE) return 0;
  return Math.log2(span / WORLD_TILE) + 0.05;
}

function keepMapFilled(map: GoogleMapInstance, element: HTMLElement) {
  const apply = () => {
    const zoom = zoomThatFills(element);
    map.setOptions({ minZoom: zoom });
    const current = map.getZoom();
    if (current != null && current < zoom) map.setZoom(zoom);
  };
  apply();
  const observer = new ResizeObserver(apply);
  observer.observe(element);
  return () => observer.disconnect();
}

function pinIcon(selected: boolean, name = ''): PinIcon {
  const maps = window.google?.maps;
  const scale = 0.8;
  const textWidth = name.length * 12;
  const labelX = 10 + (6 + textWidth / 2) / scale;
  return {
    path: 'M0 0C-2.2-16.5-11-19-11-28a11 11 0 1 1 22 0c0 9-8.8 11.5-11 28z',
    fillColor: selected ? '#6f31f9' : '#17191a',
    fillOpacity: 1,
    strokeWeight: 0,
    scale,
    anchor: maps ? new maps.Point(0, 0) : {},
    labelOrigin: maps ? new maps.Point(labelX, -28) : {},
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
    const stopWatch = watchMapLimit(() => {
      if (!cancelled) dismissGoogleMapNotice();
    });
    const previousAuthFailure = window.gm_authFailure;
    let releaseFill = () => {};
    window.gm_authFailure = () => {
      rememberMapsBlocked();
      dismissGoogleMapNotice();
    };
    loadMaps(apiKey)
      .then(() => {
        if (cancelled || mapRef.current || !containerRef.current || !window.google) return;
        const element = containerRef.current;
        const map = new window.google.maps.Map(element, {
          center: KOREA,
          zoom: 7,
          minZoom: zoomThatFills(element),
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: embedded ? 'none' : 'greedy',
        });
        mapRef.current = map;
        releaseFill = keepMapFilled(map, element);
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : '지도를 불러오지 못했습니다.');
      });
    return () => {
      cancelled = true;
      releaseFill();
      stopWatch();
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

export const DAY_ROUTE_COLORS = ['#2f6bff', '#6f31f9', '#ea580c', '#16a34a', '#e11d48', '#0891b2'];

export function dayRouteColor(day: number) {
  return DAY_ROUTE_COLORS[(Math.max(day, 1) - 1) % DAY_ROUTE_COLORS.length];
}

export type RouteStop = { id: string; name: string; lat: number; lng: number; order: number };
export type RouteDay = { day: number; color: string; stops: RouteStop[] };

const ROUTE_PADDING: MapPadding = { top: 32, right: 32, bottom: 32, left: 32 };

function showRoute(map: GoogleMapInstance, google: GoogleNamespace, bounds: { extend: (position: LatLng) => void }, count: number, padding: MapPadding) {
  if (count === 0) {
    map.setCenter(KOREA);
    map.setZoom(7);
    return;
  }
  map.fitBounds(bounds, padding);
  google.maps.event.addListenerOnce(map, 'idle', () => {
    const zoom = map.getZoom();
    if (zoom != null && zoom > 16) map.setZoom(16);
  });
}

export function routeForPlaces(places: { id: string; name: string; lat: number | null; lng: number | null }[]): RouteDay[] {
  const stops = places.flatMap((place) =>
    place.lat != null && place.lng != null ? [{ id: place.id, name: place.name, lat: place.lat, lng: place.lng, order: 0 }] : [],
  );
  return stops.length ? [{ day: 1, color: dayRouteColor(1), stops: stops.map((stop, index) => ({ ...stop, order: index + 1 })) }] : [];
}

export function routeForStops(
  stops: { placeId: string; day: number; order: number }[],
  lookup: (placeId: string) => { id: string; name: string; lat: number | null; lng: number | null } | null | undefined,
): RouteDay[] {
  const days = [...new Set(stops.map((stop) => stop.day))].sort((a, b) => a - b);
  return days.flatMap((day) => {
    const routeStops = stops
      .filter((stop) => stop.day === day)
      .sort((a, b) => a.order - b.order)
      .flatMap((stop) => {
        const place = lookup(stop.placeId);
        if (!place || place.lat == null || place.lng == null) return [];
        return [{ id: place.id, name: place.name, lat: place.lat, lng: place.lng, order: stop.order }];
      });
    return routeStops.length ? [{ day, color: dayRouteColor(day), stops: routeStops }] : [];
  });
}

export function CourseRouteMap({
  days,
  interactive = false,
  padding = ROUTE_PADDING,
  markerScale = 11,
}: {
  days: RouteDay[];
  interactive?: boolean;
  padding?: MapPadding;
  markerScale?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const markersRef = useRef<GoogleMarker[]>([]);
  const linesRef = useRef<GooglePolyline[]>([]);
  const boundsRef = useRef<{ extend: (position: LatLng) => void } | null>(null);
  const pointCountRef = useRef(0);
  const daysRef = useRef(days);
  const paddingRef = useRef(padding);
  const markerScaleRef = useRef(markerScale);
  daysRef.current = days;
  paddingRef.current = padding;
  markerScaleRef.current = markerScale;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!apiKey) {
      setError('지도 키가 없습니다.');
      return;
    }
    let cancelled = false;
    const stopWatch = watchMapLimit(() => {
      if (!cancelled) dismissGoogleMapNotice();
    });
    const previousAuthFailure = window.gm_authFailure;
    let releaseFill = () => {};
    window.gm_authFailure = () => {
      rememberMapsBlocked();
      dismissGoogleMapNotice();
    };
    loadMaps(apiKey)
      .then(() => {
        if (cancelled || mapRef.current || !containerRef.current || !window.google) return;
        const element = containerRef.current;
        const map = new window.google.maps.Map(element, {
          center: KOREA,
          zoom: 7,
          minZoom: zoomThatFills(element),
          disableDefaultUI: true,
          zoomControl: interactive,
          clickableIcons: false,
          gestureHandling: interactive ? 'greedy' : 'none',
        });
        mapRef.current = map;
        releaseFill = keepMapFilled(map, element);
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : '지도를 불러오지 못했습니다.');
      });
    return () => {
      cancelled = true;
      releaseFill();
      stopWatch();
      window.gm_authFailure = previousAuthFailure;
    };
  }, [apiKey, interactive]);

  const routeKey = days.map((day) => `${day.day}:${day.color}:${day.stops.map((stop) => `${stop.order}@${stop.lat},${stop.lng}`).join(';')}`).join('|');
  const paddingKey = `${padding.top},${padding.right},${padding.bottom},${padding.left}`;

  useEffect(() => {
    const map = mapRef.current;
    const google = window.google;
    if (!ready || !map || !google) return;
    markersRef.current.forEach((marker) => marker.setMap(null));
    linesRef.current.forEach((line) => line.setMap(null));
    markersRef.current = [];
    linesRef.current = [];
    const days = daysRef.current;
    const points = days.flatMap((day) => day.stops);
    pointCountRef.current = points.length;
    if (points.length === 0) {
      boundsRef.current = null;
      map.setCenter(KOREA);
      map.setZoom(7);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    boundsRef.current = bounds;
    days.forEach((day, dayIndex) => {
      const path = day.stops.map((stop) => ({ lat: stop.lat, lng: stop.lng }));
      if (path.length > 1) {
        linesRef.current.push(
          new google.maps.Polyline({
            map,
            path,
            strokeOpacity: 0,
            zIndex: dayIndex,
            icons: [
              {
                icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: day.color, scale: 3 },
                offset: '0',
                repeat: '12px',
              },
            ],
          }),
        );
      }
      day.stops.forEach((stop) => {
        markersRef.current.push(
          new google.maps.Marker({
            map,
            position: { lat: stop.lat, lng: stop.lng },
            title: `${day.day}일차 ${stop.order}. ${stop.name}`,
            zIndex: 10 + stop.order,
            label: { text: String(stop.order), color: '#ffffff', fontSize: markerScaleRef.current < 9 ? '9px' : '12px', fontWeight: '700' },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: markerScaleRef.current,
              fillColor: day.color,
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
            },
          }),
        );
        bounds.extend({ lat: stop.lat, lng: stop.lng });
      });
    });
    showRoute(map, google, bounds, points.length, paddingRef.current);
  }, [ready, routeKey]);

  useEffect(() => {
    const map = mapRef.current;
    const google = window.google;
    const bounds = boundsRef.current;
    if (!ready || !map || !google || !bounds) return;
    showRoute(map, google, bounds, pointCountRef.current, paddingRef.current);
  }, [paddingKey, ready]);

  return (
    <div className="absolute inset-0 isolate overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />
      {error && markerScale >= 9 ? <p className="absolute inset-x-3 top-3 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#d92d20] shadow">{error}</p> : null}
    </div>
  );
}
