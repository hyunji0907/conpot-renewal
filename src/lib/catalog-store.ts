import fs from 'fs';
import path from 'path';
import { pullCatalogFile, pushCatalogFile, remoteCatalogEnabled } from '@/lib/catalog-github';
import { externalizeCatalogImages } from '@/lib/media-files';
import { defaultCatalog, emptyPlace, emptyStopNote, type Catalog, type Content, type HomeContent, type OperatorCourse, type OperatorCourseStop, type OperatorProfile, type OperatorStopNote, type Place, type Region } from '@/lib/catalog';

const filePath = path.join(process.cwd(), 'data', 'catalog.json');

function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== 'object') return false;
  const catalog = value as Catalog;
  return Array.isArray(catalog.regions) && Array.isArray(catalog.contents) && Array.isArray(catalog.places);
}

export function readCatalog(): Catalog {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (isCatalog(parsed)) return withProfile(withHome(withCourses(parsed)));
  } catch (error) {
    if (fs.existsSync(filePath)) throw error;
  }
  if (fs.existsSync(filePath)) {
    throw new Error('catalog.json을 읽지 못했습니다. 예시 목록으로 덮어쓰지 않았습니다.');
  }
  writeCatalog(defaultCatalog);
  return structuredClone(defaultCatalog);
}

export function writeCatalog(catalog: Catalog) {
  externalizeCatalogImages(catalog);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
}

let remoteCache: { sha: string; catalog: Catalog } | null = null;

async function loadCatalog() {
  if (!remoteCatalogEnabled()) return { catalog: readCatalog(), sha: null as string | null };
  if (!remoteCache) {
    const pulled = await pullCatalogFile();
    remoteCache = { sha: pulled.sha, catalog: withProfile(withHome(withCourses(JSON.parse(pulled.text) as Catalog))) };
  }
  return { catalog: structuredClone(remoteCache.catalog), sha: remoteCache.sha };
}

async function persistCatalog(catalog: Catalog, sha: string | null) {
  if (!remoteCatalogEnabled()) {
    try {
      writeCatalog(catalog);
      return '';
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EROFS' || code === 'EPERM' || code === 'EACCES') return '배포된 사이트에서는 목록 파일을 수정할 수 없습니다.';
      return '저장에 실패했습니다.';
    }
  }
  if (!sha) return '목록 파일의 버전을 확인하지 못했습니다.';
  try {
    externalizeCatalogImages(catalog);
    const nextSha = await pushCatalogFile(`${JSON.stringify(catalog, null, 2)}\n`, sha);
    remoteCache = { sha: nextSha || sha, catalog: structuredClone(catalog) };
    return '';
  } catch {
    remoteCache = null;
    return '목록을 저장소에 반영하지 못했습니다.';
  }
}

export async function readLatestCatalog() {
  return (await loadCatalog()).catalog;
}

function update<T>(change: (catalog: Catalog) => { error: string } | { value: T }) {
  return loadCatalog()
    .then(async (loaded) => {
      const result = change(loaded.catalog);
      if ('error' in result) return result;
      const failure = await persistCatalog(loaded.catalog, loaded.sha);
      if (failure) return { error: failure };
      return result;
    })
    .catch(() => ({ error: '목록을 저장하지 못했습니다.' }));
}

export async function saveRegion(region: Region) {
  return update((catalog) => {
    if (!region.country.trim() || !region.name.trim()) return { error: '국가와 지역명을 입력해 주세요.' };
    const next = {
      ...region,
      country: region.country.trim(),
      name: region.name.trim(),
      label: region.label.trim() || `${region.country.trim()} ${region.name.trim()}`,
    };
    if (!next.id) next.id = createId('region');
    const index = catalog.regions.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.regions[index] = next;
    else catalog.regions.push(next);
    return { value: next };
  });
}

export async function deleteRegion(id: string) {
  return update((catalog) => {
    if (catalog.places.some((place) => place.regionId === id)) return { error: '이 지역을 쓰는 장소가 있어 지울 수 없습니다.' };
    catalog.regions = catalog.regions.filter((region) => region.id !== id);
    return { value: id };
  });
}

export async function saveContent(content: Content) {
  return update((catalog) => {
    if (!content.title.trim()) return { error: '작품 제목을 입력해 주세요.' };
    const next = {
      ...content,
      title: content.title.trim(),
      aliases: content.aliases.map((alias) => alias.trim()).filter(Boolean),
      year: content.year,
    };
    if (!next.id) next.id = createId('content');
    const index = catalog.contents.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.contents[index] = next;
    else catalog.contents.push(next);
    return { value: next };
  });
}

export async function deleteContent(id: string) {
  return update((catalog) => {
    if (catalog.places.some((place) => place.contentIds.includes(id) || place.featuredContentId === id)) {
      return { error: '이 작품을 쓰는 장소가 있어 지울 수 없습니다.' };
    }
    catalog.contents = catalog.contents.filter((content) => content.id !== id);
    return { value: id };
  });
}

export async function savePlace(place: Place) {
  return update((catalog) => {
    if (!place.name.trim()) return { error: '장소 이름을 입력해 주세요.' };
    if (place.regionId && !catalog.regions.some((region) => region.id === place.regionId)) return { error: '지역을 선택해 주세요.' };
    const contentIds = place.contentIds.filter((id) => catalog.contents.some((content) => content.id === id));
    const next: Place = {
      ...place,
      name: place.name.trim(),
      nameLocal: place.nameLocal.trim(),
      address: place.address.trim(),
      googlePlaceId: place.googlePlaceId.trim(),
      contentIds,
      featuredContentId: place.featuredContentId && contentIds.includes(place.featuredContentId) ? place.featuredContentId : contentIds[0] ?? null,
      hashtags: place.hashtags.map((tag) => tag.replace(/^#/, '').trim()).filter(Boolean),
      nearbyName: place.nearbyName.trim(),
      photos: place.photos
        .map((item) => ({ url: item.url.trim() }))
        .filter((item) => item.url)
        .slice(0, 2),
      videos: place.videos
        .map((item) => ({ label: item.label.trim(), url: item.url.trim(), thumbnail: item.thumbnail.trim() }))
        .filter((item) => item.label || item.url),
      transit: place.transit
        .map((item) => ({ ...item, name: item.name.trim() }))
        .filter((item) => item.name),
    };
    if (!next.id) next.id = createId('place');
    const index = catalog.places.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.places[index] = next;
    else catalog.places.unshift(next);
    return { value: next };
  });
}

export async function deletePlace(id: string) {
  return update((catalog) => {
    catalog.places = catalog.places.filter((place) => place.id !== id);
    catalog.courses = catalog.courses.map((course) => ({
      ...course,
      stops: reindexStops(course.stops.filter((stop) => stop.placeId !== id)),
    }));
    return { value: id };
  });
}

export async function saveOperatorCourse(course: OperatorCourse) {
  return update((catalog) => {
    if (!course.title.trim()) return { error: '코스 제목을 입력해 주세요.' };
    const dayCount = Math.max(1, Math.min(14, Math.round(course.dayCount) || 1));
    const placeIds = new Set(catalog.places.map((place) => place.id));
    const localIds = new Set((course.places ?? []).filter((place) => place?.id && place.name?.trim()).map((place) => place.id));
    const seen = new Set<string>();
    const stops = reindexStops(
      course.stops.filter((stop) => {
        if ((!placeIds.has(stop.placeId) && !localIds.has(stop.placeId)) || stop.day < 1 || stop.day > dayCount || seen.has(stop.placeId)) return false;
        seen.add(stop.placeId);
        return true;
      }),
    );
    const contentId = course.contentId && catalog.contents.some((content) => content.id === course.contentId) ? course.contentId : null;
    const next: OperatorCourse = {
      id: course.id || createId('course'),
      title: course.title.trim(),
      subtitle: course.subtitle.trim(),
      intro: course.intro.trim(),
      author: catalog.profile?.nickname?.trim() || '콘팟',
      contentId,
      published: Boolean(course.published),
      featured: Boolean(course.published && course.featured),
      dayCount,
      cover: (course.cover ?? '').trim(),
      links: course.links.map((link) => link.trim()).filter(Boolean),
      stops,
      places: courseOnlyPlaces(stops, course.places, placeIds),
      entries: notesFor(stops, course.entries),
      updatedAt: new Date().toISOString(),
    };
    const index = catalog.courses.findIndex((item) => item.id === next.id);
    if (index >= 0) catalog.courses[index] = next;
    else catalog.courses.unshift(next);
    return { value: next };
  });
}

export async function deleteOperatorCourse(id: string) {
  return update((catalog) => {
    catalog.courses = catalog.courses.filter((course) => course.id !== id);
    return { value: id };
  });
}

export async function moveOperatorCourse(id: string, direction: -1 | 1) {
  return update((catalog) => {
    const index = catalog.courses.findIndex((course) => course.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= catalog.courses.length) return { value: id };
    const [course] = catalog.courses.splice(index, 1);
    catalog.courses.splice(target, 0, course);
    return { value: id };
  });
}

export async function saveHome(home: HomeContent) {
  return update((catalog) => {
    const heroPhotos = (home.heroPhotos ?? []).map((photo) => photo.trim()).filter(Boolean);
    const magazineProfileUrl = (home.magazineProfileUrl ?? '').trim();
    const magazineCards = (home.magazineCards ?? [])
      .map((card) => ({ image: card.image?.trim() ?? '', url: card.url?.trim() ?? '' }))
      .filter((card) => card.image);
    if (magazineCards.some((card) => !card.url)) return { error: '매거진 카드마다 게시글 주소를 넣어 주세요.' };
    catalog.home = { heroPhotos, magazineProfileUrl, magazineCards };
    return { value: catalog.home };
  });
}

export async function saveOperatorProfile(profile: OperatorProfile) {
  const nickname = profile.nickname.trim().slice(0, 20);
  const photo = profile.photo;
  const current = readCatalog();
  const sameName = (current.profile?.nickname ?? '') === nickname;
  const samePhoto = (current.profile?.photo ?? '') === photo;
  const authorsMatch = current.courses.every((course) => course.author === (nickname || '콘팟'));
  if (sameName && samePhoto && authorsMatch) return { value: current.profile ?? { nickname, photo } };
  return update((catalog) => {
    catalog.profile = { nickname, photo };
    const author = nickname || '콘팟';
    catalog.courses = catalog.courses.map((course) => ({ ...course, author }));
    return { value: catalog.profile };
  });
}

function withProfile(catalog: Catalog): Catalog {
  const nickname = typeof catalog.profile?.nickname === 'string' ? catalog.profile.nickname.trim().slice(0, 20) : '';
  const photo = typeof catalog.profile?.photo === 'string' ? catalog.profile.photo : '';
  return { ...catalog, profile: { nickname, photo } };
}

function withHome(catalog: Catalog): Catalog {
  const home = catalog.home;
  return {
    ...catalog,
    home: {
      heroPhotos: Array.isArray(home?.heroPhotos) ? home.heroPhotos.filter((photo) => typeof photo === 'string' && photo.trim()) : [],
      magazineProfileUrl: typeof home?.magazineProfileUrl === 'string' ? home.magazineProfileUrl : '',
      magazineCards: Array.isArray(home?.magazineCards)
        ? home.magazineCards.flatMap((card) => {
            if (!card || typeof card.image !== 'string' || !card.image.trim()) return [];
            return [{ image: card.image, url: typeof card.url === 'string' ? card.url : '' }];
          })
        : [],
    },
  };
}

function withCourses(catalog: Catalog): Catalog {
  const courses = (Array.isArray(catalog.courses) ? catalog.courses : []).map((course) => ({
    ...course,
    subtitle: course.subtitle ?? '',
    intro: course.intro ?? '',
    author: course.author || '콘팟',
    cover: course.cover ?? '',
    links: course.links ?? [],
    stops: course.stops ?? [],
    places: course.places ?? [],
    entries: course.entries ?? {},
  }));
  return { ...catalog, courses };
}

function courseOnlyPlaces(stops: OperatorCourseStop[], places: Place[] | undefined, catalogIds: Set<string>) {
  const kept = new Set(stops.map((stop) => stop.placeId));
  const seen = new Set<string>();
  return (places ?? []).flatMap((place) => {
    if (!place?.id || !kept.has(place.id) || catalogIds.has(place.id) || seen.has(place.id) || !place.name?.trim()) return [];
    seen.add(place.id);
    return [
      {
        ...emptyPlace(),
        id: place.id,
        name: place.name.trim(),
        address: place.address?.trim() ?? '',
        lat: typeof place.lat === 'number' ? place.lat : null,
        lng: typeof place.lng === 'number' ? place.lng : null,
        googlePlaceId: place.googlePlaceId?.trim() ?? '',
      },
    ];
  });
}

function notesFor(stops: OperatorCourseStop[], entries: Record<string, OperatorStopNote> | undefined) {
  const kept = new Set(stops.map((stop) => stop.placeId));
  return Object.fromEntries(
    Object.entries(entries ?? {})
      .filter(([placeId]) => kept.has(placeId))
      .map(([placeId, note]) => {
        const base = { ...emptyStopNote(), ...note };
        return [
          placeId,
          {
            rating: Math.max(0, Math.min(5, Math.round((Number(base.rating) || 0) * 2) / 2)),
            description: base.description.trim(),
            tips: base.tips.map((tip) => tip.trim()).filter(Boolean),
            photos: base.photos.map((photo) => photo.trim()).filter(Boolean),
          },
        ];
      }),
  );
}

function reindexStops(stops: OperatorCourseStop[]) {
  const days = [...new Set(stops.map((stop) => stop.day))].sort((a, b) => a - b);
  return days.flatMap((day) =>
    stops
      .filter((stop) => stop.day === day)
      .sort((a, b) => a.order - b.order)
      .map((stop, index) => ({ placeId: stop.placeId, day, order: index + 1 })),
  );
}

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`;
}
