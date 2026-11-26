import { formatMeters } from '@/lib/catalog-view';

export const VISIT_RADIUS_M = 150;
export const VISIT_MAX_ACCURACY_M = 100;

export type VisitLocation = { ok: true } | { ok: false; message: string };

export function distanceMeters(lat: number, lng: number, otherLat: number, otherLng: number) {
  const earth = 6371000;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(otherLat - lat);
  const dLng = radians(otherLng - lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat)) * Math.cos(radians(otherLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * earth * Math.asin(Math.min(1, Math.sqrt(a))));
}

export function locateForVisit(lat: number, lng: number): Promise<VisitLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({ ok: false, message: '이 브라우저에서는 위치를 확인할 수 없어요.' });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(accuracy) || accuracy > VISIT_MAX_ACCURACY_M) {
          resolve({ ok: false, message: '위치 오차가 커요. 가까운 곳에서 다시 시도해 주세요.' });
          return;
        }
        const distance = distanceMeters(lat, lng, latitude, longitude);
        if (distance > VISIT_RADIUS_M) {
          resolve({
            ok: false,
            message: `약 ${formatMeters(distance)} 떨어져 있어요. ${VISIT_RADIUS_M}m 안으로 들어오면 인증할 수 있어요.`,
          });
          return;
        }
        resolve({ ok: true });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          resolve({ ok: false, message: '위치 권한을 허용해야 방문 인증을 할 수 있어요.' });
          return;
        }
        resolve({ ok: false, message: '현재 위치를 가져오지 못했어요. 다시 시도해 주세요.' });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });
}
