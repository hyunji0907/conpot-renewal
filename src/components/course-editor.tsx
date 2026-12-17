'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CourseRouteMap, dayRouteColor, type RouteDay } from '@/components/google-map';
import { courseLinkHref } from '@/components/course-link';
import { AddPhotoButton, Photo } from '@/components/photo';
import { useSlidingIndicator } from '@/components/tab-indicator';
import { EditorSkeleton } from '@/components/skeleton';
import { emptyOperatorCourse, emptyPlace, emptyStopNote, type Catalog, type OperatorCourse, type OperatorCourseStop, type OperatorStopNote, type Place } from '@/lib/catalog';
import { matchesQuery, placeKeywords, placeOf, placeThumbnail, isRegisteredPlace } from '@/lib/catalog-view';
import { saveImage } from '@/lib/save-image';

const DAYS = ['1일', '2일', '3일', '4일', '5일', '6일', '7일'];
const DAY_HEIGHT = 40;
const field = 'mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none placeholder:text-[#a4adb2]';

function IntroField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="어떤 코스인지 소개해주세요."
      className="mt-1 min-h-10 w-full resize-none overflow-hidden rounded-xl border border-[#e8eef2] px-3 py-2 text-base font-bold leading-6 outline-none placeholder:text-[#a4adb2]"
    />
  );
}

type Step = 'edit' | 'days' | 'places';
type GooglePlace = { placeId: string; name: string; address: string };

export function CourseEditor({ courseId }: { courseId: string }) {
  const router = useRouter();
  const creating = courseId === 'new';
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [course, setCourse] = useState<OperatorCourse | null>(creating ? emptyOperatorCourse() : null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [step, setStep] = useState<Step>('edit');
  const [day, setDay] = useState(1);
  const [openPlace, setOpenPlace] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoTarget = useRef<string | 'cover' | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('step');
    if (value === 'days' || value === 'places') setStep(value);
    const requestedDay = Number(new URLSearchParams(window.location.search).get('day') || '1');
    if (requestedDay > 0) setDay(requestedDay);
  }, []);

  useEffect(() => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('데이터를 불러오지 못했습니다.');
        const next = (await response.json()) as Catalog;
        setCatalog(next);
        if (!creating) {
          const found = next.courses.find((item) => item.id === courseId) ?? null;
          setCourse(found ? { ...emptyOperatorCourse(), ...found, places: found.places ?? [], entries: found.entries ?? {} } : null);
        }
        setReady(true);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '데이터를 불러오지 못했습니다.'));
  }, [creating, courseId]);

  const save = async (next = course, nextStep = step) => {
    if (!next) return null;
    setPending(true);
    setSaved(false);
    setError('');
    try {
      const response = await fetch('/api/admin/courses', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(next),
      });
      const body = (await response.json().catch(() => null)) as (OperatorCourse & { error?: string }) | null;
      if (!response.ok || !body || body.error) {
        setError(body?.error ?? '저장에 실패했습니다.');
        return null;
      }
      const stored = { ...emptyOperatorCourse(), ...body, places: body.places ?? [], entries: body.entries ?? {} };
      setCourse(stored);
      if (nextStep === step) {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 1500);
      }
      const nextUrl = `/admin/courses/${stored.id}?step=${nextStep}&day=${day}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) router.replace(nextUrl);
      return stored;
    } catch {
      setError('저장에 실패했습니다.');
      return null;
    } finally {
      setPending(false);
    }
  };

  if (error && !ready) return <p className="text-sm font-bold text-[#d92d20]">{error}</p>;
  if (!ready || !course || !catalog) {
    if (ready && !course) return <p className="text-sm font-bold">코스를 찾지 못했습니다.</p>;
    return <EditorSkeleton />;
  }

  const patch = (partial: Partial<OperatorCourse>) => setCourse({ ...course, ...partial });
  const noteOf = (placeId: string): OperatorStopNote => course.entries[placeId] ?? emptyStopNote();
  const patchNote = (placeId: string, partial: Partial<OperatorStopNote>) => {
    patch({ entries: { ...course.entries, [placeId]: { ...noteOf(placeId), ...partial } } });
  };
  const stopsOn = (item: number) => course.stops.filter((stop) => stop.day === item).sort((a, b) => a.order - b.order);

  const setDayStops = (item: number, next: OperatorCourseStop[]) => {
    const others = course.stops.filter((stop) => stop.day !== item);
    const stops = [...others, ...next.map((stop, index) => ({ ...stop, day: item, order: index + 1 }))];
    const kept = new Set(stops.map((stop) => stop.placeId));
    patch({
      stops,
      entries: Object.fromEntries(Object.entries(course.entries).filter(([placeId]) => kept.has(placeId))),
    });
  };

  const addPlace = (placeId: string) => {
    if (course.stops.some((stop) => stop.placeId === placeId)) return;
    setDayStops(day, [...stopsOn(day), { placeId, day, order: stopsOn(day).length + 1 }]);
    setStep('days');
  };

  const addGooglePlace = async (hit: GooglePlace) => {
    const existing = catalog.places.find((place) => place.googlePlaceId === hit.placeId) ?? (course.places ?? []).find((place) => place.googlePlaceId === hit.placeId);
    if (existing) {
      addPlace(existing.id);
      return;
    }
    setPending(true);
    setError('');
    const response = await fetch(`/api/places/google?placeId=${encodeURIComponent(hit.placeId)}`);
    const body = (await response.json().catch(() => null)) as { id?: string; name?: string; address?: string; lat?: number; lng?: number; error?: string } | null;
    setPending(false);
    if (!response.ok || !body?.id || !body.name || body.lat == null || body.lng == null) {
      setError(body?.error ?? '장소 정보를 가져오지 못했습니다.');
      return;
    }
    const draft: Place = {
      ...emptyPlace(),
      id: `place-${Date.now().toString(36)}`,
      name: body.name,
      address: body.address ?? hit.address,
      lat: body.lat,
      lng: body.lng,
      googlePlaceId: body.id,
    };
    setCourse((current) => {
      if (!current || current.stops.some((stop) => stop.placeId === draft.id)) return current;
      const dayStops = current.stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
      const others = current.stops.filter((stop) => stop.day !== day);
      return {
        ...current,
        places: [draft, ...(current.places ?? []).filter((place) => place.googlePlaceId !== draft.googlePlaceId)],
        stops: [...others, ...[...dayStops, { placeId: draft.id, day, order: dayStops.length + 1 }].map((stop, index) => ({ ...stop, day, order: index + 1 }))],
      };
    });
    setStep('days');
  };

  const go = async (next: Step) => {
    const saved = await save(course, next);
    if (!saved) return;
    setStep(next);
  };

  const routeDays: RouteDay[] = Array.from({ length: course.dayCount }, (_, index) => index + 1).flatMap((item) => {
    const stops = stopsOn(item).flatMap((stop) => {
      const place = (course.places ?? []).find((item) => item.id === stop.placeId) ?? placeOf(catalog, stop.placeId);
      if (!place || place.lat == null || place.lng == null) return [];
      return [{ id: place.id, name: place.name, lat: place.lat, lng: place.lng, order: stop.order }];
    });
    return stops.length ? [{ day: item, color: dayRouteColor(item), stops }] : [];
  });

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <Link href="/admin/courses" className="text-sm font-bold text-[#757b80]">
            ← 코스 목록
          </Link>
          <p className="mt-1 text-sm font-bold text-[#757b80]">장소 카드를 누르면 별점, 설명, 방문 팁, 사진을 넣을 수 있습니다.</p>
        </div>
        {course.id ? (
          <a href={`/courses/${course.id}`} target="_blank" rel="noreferrer" className="text-sm font-bold text-[#6f31f9]">
            앱에서 미리보기
          </a>
        ) : null}
      </div>
      <div className="mx-auto flex h-dvh w-full max-w-none flex-col overflow-hidden bg-white max-md:fixed max-md:inset-0 max-md:z-40 md:h-[min(844px,calc(100dvh-8rem))] md:max-w-[390px] md:rounded-[28px] md:border md:border-[#e8eef2]">
        {error ? <p className="shrink-0 bg-[#fff1f0] px-4 py-2 text-sm font-bold text-[#d92d20]">{error}</p> : null}
        {step === 'edit' ? (
          <EditStep
            course={course}
            pending={pending}
            saved={saved}
            onChange={patch}
            onCover={() => {
              photoTarget.current = 'cover';
              fileRef.current?.click();
            }}
            onBack={() => router.push('/admin/courses')}
            onSave={() => save()}
            onNext={() => go('days')}
          />
        ) : null}
        {step === 'days' ? (
          <DaysStep
            course={course}
            catalog={catalog}
            day={day}
            openPlace={openPlace}
            draggingId={draggingId}
            routeDays={routeDays}
            itemRefs={itemRefs}
            noteOf={noteOf}
            onDay={(next) => {
              setDay(next);
              setOpenPlace(null);
            }}
            onOpen={setOpenPlace}
            onRemove={(placeId) => setDayStops(day, stopsOn(day).filter((stop) => stop.placeId !== placeId))}
            onReorder={(placeId, clientY) => {
              const current = stopsOn(day);
              const next = reorderPlaces(current, placeId, clientY, itemRefs.current);
              if (next !== current) setDayStops(day, next);
            }}
            onDrag={setDraggingId}
            onNote={patchNote}
            onPhoto={(placeId) => {
              photoTarget.current = placeId;
              fileRef.current?.click();
            }}
            onBack={() => setStep('edit')}
            onSave={() => save()}
            saved={saved}
            pending={pending}
            onAdd={() => setStep('places')}
          />
        ) : null}
        {step === 'places' ? (
          <PlacesStep
            course={course}
            catalog={catalog}
            day={day}
            query={query}
            routeDays={routeDays}
            onQuery={setQuery}
            onAdd={addPlace}
            onAddGoogle={addGooglePlace}
            onBack={() => setStep('days')}
            onSave={() => save()}
            saved={saved}
            pending={pending}
          />
        ) : null}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const target = photoTarget.current;
          event.target.value = '';
          if (!file || !target || !course) return;
          readPhoto(file)
            .then((photo) => {
              setCourse((current) => {
                if (!current) return current;
                if (target === 'cover') return { ...current, cover: photo };
                const note = current.entries[target] ?? emptyStopNote();
                return { ...current, entries: { ...current.entries, [target]: { ...note, photos: [...note.photos, photo] } } };
              });
            })
            .catch(() => setError('사진을 저장하지 못했습니다.'));
        }}
      />
    </div>
  );
}

function EditStep({
  course,
  pending,
  saved,
  onChange,
  onCover,
  onBack,
  onSave,
  onNext,
}: {
  course: OperatorCourse;
  pending: boolean;
  saved: boolean;
  onChange: (partial: Partial<OperatorCourse>) => void;
  onCover: () => void;
  onBack: () => void;
  onSave: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-30 flex h-12 shrink-0 items-center justify-between bg-white px-2">
        <button type="button" onClick={onBack} className="text-base font-bold text-[#464a4d]" aria-label="뒤로">
          ←
        </button>
        <h1 className="text-base font-bold text-[#464a4d]">코스 편집</h1>
        <button type="button" onClick={onSave} disabled={pending} className="flex h-11 shrink-0 items-center px-2 text-base font-bold text-[#6f31f9] disabled:opacity-60">
          {pending ? '저장 중' : saved ? '저장됨' : '저장'}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24">
        <p className="mt-1 text-xs font-bold text-[#464a4d]">대표 이미지 설정 (선택)</p>
        <button type="button" onClick={onCover} className="mt-2 block h-[92px] w-[158px] overflow-hidden rounded-xl bg-[#d9e2ea]">
          {course.cover ? <img src={course.cover} alt="대표 이미지" className="h-full w-full object-cover" /> : null}
        </button>
        <label className="mt-4 block text-xs font-bold text-[#464a4d]">
          코스명 입력
          <input value={course.title} onChange={(event) => onChange({ title: event.target.value })} className={field} placeholder="나만의 코스명을 입력해주세요." />
        </label>
        <label className="mt-4 block text-xs font-bold text-[#464a4d]">
          코스 소개 (선택)
          <IntroField value={course.intro} onChange={(intro) => onChange({ intro })} />
        </label>
        <p className="mt-4 text-xs font-bold text-[#464a4d]">기간 선택</p>
        <DayPicker
          value={course.dayCount}
          onChange={(dayCount) =>
            onChange({
              dayCount,
              stops: course.stops.filter((stop) => stop.day <= dayCount),
            })
          }
        />
        <p className="mt-4 text-xs font-bold text-[#464a4d]">참고 링크 (선택)</p>
        <ReferenceLinks links={course.links} onChange={(links) => onChange({ links })} />
        <div className="mt-4 flex gap-4 text-sm font-bold">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={course.published} onChange={(event) => onChange({ published: event.target.checked, featured: event.target.checked ? course.featured : false })} />
            공개
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={course.featured} disabled={!course.published} onChange={(event) => onChange({ featured: event.target.checked })} />
            홈 대표
          </label>
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4">
        <button type="button" onClick={onNext} disabled={pending} className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white transition-colors active:bg-[#5319c8] disabled:opacity-60">
          다음 단계로 가기
        </button>
      </div>
    </div>
  );
}

function DaysStep({
  course,
  catalog,
  day,
  openPlace,
  draggingId,
  routeDays,
  itemRefs,
  noteOf,
  onDay,
  onOpen,
  onRemove,
  onReorder,
  onDrag,
  onNote,
  onPhoto,
  onBack,
  onSave,
  saved,
  pending,
  onAdd,
}: {
  course: OperatorCourse;
  catalog: Catalog;
  day: number;
  openPlace: string | null;
  draggingId: string | null;
  routeDays: RouteDay[];
  itemRefs: { current: Record<string, HTMLDivElement | null> };
  noteOf: (placeId: string) => OperatorStopNote;
  onDay: (day: number) => void;
  onOpen: (placeId: string | null) => void;
  onRemove: (placeId: string) => void;
  onReorder: (placeId: string, clientY: number) => void;
  onDrag: (placeId: string | null) => void;
  onNote: (placeId: string, partial: Partial<OperatorStopNote>) => void;
  onPhoto: (placeId: string) => void;
  onBack: () => void;
  onSave: () => void;
  saved: boolean;
  pending: boolean;
  onAdd: () => void;
}) {
  const { listRef, indicator } = useSlidingIndicator(String(day));
  const places = course.stops
    .filter((stop) => stop.day === day)
    .sort((a, b) => a.order - b.order)
    .flatMap((stop) => {
      const place = (course.places ?? []).find((item) => item.id === stop.placeId) ?? placeOf(catalog, stop.placeId);
      return place ? [{ ...place, placeId: place.id }] : [];
    });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-30 flex h-12 shrink-0 items-center bg-white px-2">
        <button type="button" onClick={onBack} className="relative z-10 text-lg font-bold" aria-label="뒤로">
          ←
        </button>
        <p className="pointer-events-none absolute inset-x-16 truncate text-center text-base font-bold">{course.title || '코스'}</p>
        <button type="button" onClick={onSave} disabled={pending} className="relative z-30 ml-auto flex h-11 shrink-0 items-center px-2 text-base font-bold text-[#6f31f9] disabled:opacity-60">
          {pending ? '저장 중' : saved ? '저장됨' : '저장'}
        </button>
      </div>
      <div className="relative z-0 min-h-0 flex-1 overflow-hidden bg-[#d9e2ea] [contain:paint]">
        {routeDays.length ? <CourseRouteMap days={routeDays} interactive padding={{ top: 24, right: 28, bottom: 280, left: 28 }} /> : null}
        <section className="absolute inset-x-0 bottom-0 flex h-[72%] flex-col overflow-hidden rounded-t-[20px] bg-white">
          <div className="shrink-0 px-4 pt-3">
            <div ref={listRef} className="scrollbar-none relative flex gap-4 overflow-x-auto text-base font-bold" role="tablist" aria-label="일차">
              {Array.from({ length: course.dayCount }, (_, index) => index + 1).map((item) => (
                <button key={item} type="button" role="tab" data-tab={item} data-active={day === item ? 'true' : undefined} aria-selected={day === item} onClick={() => onDay(item)} className={day === item ? 'flex shrink-0 items-center gap-1.5 pb-1 text-xl' : 'flex shrink-0 items-center gap-1.5 pb-1 text-xl text-[#a4adb2]'}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dayRouteColor(item) }} />
                  {item}일차
                </button>
              ))}
              {indicator}
            </div>
            <p className="mt-3 text-sm font-bold">
              {day}일차 <span className="text-[#6f31f9]">{places.length}곳</span>
            </p>
          </div>
          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {places.length === 0 ? <p className="mt-6 text-sm font-bold text-[#8b9399]">아직 추가한 장소가 없어요.</p> : null}
            {places.map((place) => {
              const opened = openPlace === place.placeId;
              const note = noteOf(place.placeId);
              return (
                <div
                  key={place.placeId}
                  ref={(node) => {
                    itemRefs.current[place.placeId] = node;
                  }}
                  className={`mt-4 ${opened ? 'rounded-2xl border-2 border-[#d7c7ff] p-3' : ''} ${draggingId === place.placeId ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={`${place.name} 이동`}
                      className="mt-0.5 shrink-0 cursor-grab text-[#b7bcc0]"
                      onPointerDown={(event) => startReorder(event, place.placeId, onReorder, onDrag)}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button type="button" aria-expanded={opened} onClick={() => onOpen(opened ? null : place.placeId)} className="min-w-0 flex-1 text-left">
                      <span className={`block text-base font-bold text-[#17191a] ${isRegisteredPlace(catalog, place.placeId) ? 'underline decoration-[rgba(111,49,249,0.35)] [text-decoration-thickness:0.55em] [text-underline-offset:-0.22em] [text-decoration-skip-ink:none]' : ''}`}>{place.name}</span>
                      <span className="block text-xs font-bold text-[#8b9399]">{place.address}</span>
                    </button>
                    <button type="button" onClick={() => onRemove(place.placeId)} className="text-lg font-bold leading-none text-[#c5c9cc]" aria-label={`${place.name} 삭제`}>
                      ×
                    </button>
                  </div>
                  {opened ? (
                    <>
                      <Stars value={note.rating} onChange={(rating) => onNote(place.placeId, { rating })} />
                      <p className="mt-4 text-sm font-bold">설명 추가</p>
                      <input value={note.description} onChange={(event) => onNote(place.placeId, { description: event.target.value })} className="mt-2 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-sm font-bold outline-none placeholder:text-[#a4adb2]" placeholder="설명을 입력해주세요." />
                      <p className="mt-4 text-sm font-bold">방문 팁</p>
                      <VisitTips
                        tips={note.tips}
                        onToggle={(tip) => onNote(place.placeId, { tips: note.tips.includes(tip) ? note.tips.filter((item) => item !== tip) : [...note.tips, tip] })}
                        onAdd={(tip) => {
                          if (!note.tips.includes(tip)) onNote(place.placeId, { tips: [...note.tips, tip] });
                        }}
                      />
                      <div className="mt-4 flex gap-3 overflow-x-auto">
                        {note.photos.map((photo, index) => (
                          <div key={`${place.placeId}-${index}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
                            <img src={photo} alt="" className="h-full w-full object-cover" />
                            <button type="button" aria-label="사진 삭제" onClick={() => onNote(place.placeId, { photos: note.photos.filter((_, photoIndex) => photoIndex !== index) })} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white">
                              ×
                            </button>
                          </div>
                        ))}
                        <AddPhotoButton onClick={() => onPhoto(place.placeId)} />
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="shrink-0 px-4 pb-4">
            <button type="button" onClick={onAdd} className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white transition-colors active:bg-[#5319c8]">
              장소 추가
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function PlacesStep({
  course,
  catalog,
  day,
  query,
  routeDays,
  onQuery,
  onAdd,
  onAddGoogle,
  onBack,
  onSave,
  saved,
  pending,
}: {
  course: OperatorCourse;
  catalog: Catalog;
  day: number;
  query: string;
  routeDays: RouteDay[];
  onQuery: (query: string) => void;
  onAdd: (placeId: string) => void;
  onAddGoogle: (place: GooglePlace) => void;
  onBack: () => void;
  onSave: () => void;
  saved: boolean;
  pending: boolean;
}) {
  const [googlePlaces, setGooglePlaces] = useState<GooglePlace[]>([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const keyword = query.trim();
  const places = catalog.places.filter((place) => {
    if (place.status !== 'active' && !course.stops.some((stop) => stop.placeId === place.id)) return false;
    if (!keyword) return true;
    return matchesQuery([place.name, place.address, ...placeKeywords(catalog, place)].join(' '), keyword);
  });
  const knownGoogleIds = new Set([...catalog.places, ...(course.places ?? [])].map((place) => place.googlePlaceId).filter(Boolean));
  const googleResults = keyword ? googlePlaces.filter((place) => !knownGoogleIds.has(place.placeId)) : [];

  useEffect(() => {
    if (!keyword) {
      setGooglePlaces([]);
      setSearchError('');
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      fetch(`/api/places/search?q=${encodeURIComponent(keyword)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { places: [], error: 'places-failed' }))
        .then((body: { places?: GooglePlace[]; error?: string }) => {
          if (controller.signal.aborted) return;
          setGooglePlaces(body.places ?? []);
          setSearchError(body.error === 'places-denied' ? '구글 장소 검색이 거절되었습니다. 서버 키에 Places API (New)가 허용돼 있는지 확인해 주세요.' : '');
        })
        .catch(() => {
          if (!controller.signal.aborted) setGooglePlaces([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [keyword]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-30 flex h-12 shrink-0 items-center bg-white px-2">
        <button type="button" onClick={onBack} className="relative z-10 text-lg font-bold" aria-label="뒤로">
          ←
        </button>
        <p className="pointer-events-none absolute inset-x-16 truncate text-center text-base font-bold">{course.title || '코스'}</p>
        <button type="button" onClick={onSave} disabled={pending} className="relative z-30 ml-auto flex h-11 shrink-0 items-center px-2 text-base font-bold text-[#6f31f9] disabled:opacity-60">
          {pending ? '저장 중' : saved ? '저장됨' : '저장'}
        </button>
      </div>
      <div className="relative z-0 min-h-0 flex-1 overflow-hidden bg-[#d9e2ea] [contain:paint]">
        {routeDays.length ? <CourseRouteMap days={routeDays} interactive padding={{ top: 24, right: 28, bottom: 280, left: 28 }} /> : null}
        <section className="absolute inset-x-0 bottom-0 flex h-[72%] flex-col overflow-hidden rounded-t-[20px] bg-white">
          <div className="shrink-0 px-4 pt-4">
            <h2 className="text-xl font-bold">{day}일차에 장소 추가</h2>
            <div className="mt-3 flex h-10 items-center gap-2 rounded-xl bg-[#f2f8fc] px-3">
              <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="작품명 또는 장소로 검색" aria-label="작품명 또는 장소로 검색" className="h-full min-w-0 flex-1 bg-transparent text-base font-bold outline-none placeholder:text-[#a4adb2]" />
            </div>
          </div>
          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {keyword && searchError ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{searchError}</p> : null}
            {keyword ? (
              places.length || googleResults.length ? (
                <div className="mt-4 flex flex-col gap-4">
                  {places.map((place) => {
                    const added = course.stops.some((stop) => stop.placeId === place.id);
                    return (
                      <article key={place.id} className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-bold">{place.name}</p>
                          <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                        </div>
                        <button type="button" disabled={added || pending} onClick={() => onAdd(place.id)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                          {added ? '추가됨' : '추가'}
                        </button>
                      </article>
                    );
                  })}
                  {googleResults.map((place) => (
                    <article key={place.placeId} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold">{place.name}</p>
                        <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                      </div>
                      <button type="button" disabled={pending} onClick={() => onAddGoogle(place)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                        추가
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-6 text-sm font-bold text-[#8b9399]">{searching ? '검색 중...' : searchError || '검색 결과가 없어요.'}</p>
              )
            ) : places.length ? (
              <div className="mt-4 flex flex-col gap-4">
                {places.map((place) => {
                  const added = course.stops.some((stop) => stop.placeId === place.id);
                  return (
                    <article key={place.id} className="flex items-center gap-3">
                      <div className="h-[86px] w-[86px] shrink-0 overflow-hidden rounded-xl bg-[#d9e2ea]">
                        <Photo seed={place.id} src={placeThumbnail(place)} alt={place.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold">{place.name}</p>
                        <p className="text-xs font-bold text-[#464a4d]">{place.address}</p>
                      </div>
                      <button type="button" disabled={added || pending} onClick={() => onAdd(place.id)} className="rounded-lg bg-[#f5f1ff] px-3 py-2 text-sm font-bold text-[#6f31f9] disabled:text-[#a4adb2]">
                        {added ? '추가됨' : '추가'}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 text-sm font-bold text-[#8b9399]">검색 결과가 없어요.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function DayPicker({ value, onChange }: { value: number; onChange: (dayCount: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointerId: -1, startY: 0, scrollTop: 0 });
  const [selected, setSelected] = useState(Math.min(DAYS.length - 1, Math.max(0, value - 1)));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const index = Math.min(DAYS.length - 1, Math.max(0, value - 1));
    setSelected(index);
    const align = () => {
      el.scrollTop = index * DAY_HEIGHT;
    };
    align();
    const frame = requestAnimationFrame(align);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const settle = () => {
    const el = ref.current;
    if (!el) return;
    const next = Math.min(DAYS.length - 1, Math.max(0, Math.round(el.scrollTop / DAY_HEIGHT)));
    setSelected(next);
    onChange(next + 1);
    el.scrollTo({ top: next * DAY_HEIGHT, behavior: 'smooth' });
  };

  return (
    <div className="relative mt-2 h-40 overflow-hidden rounded-xl border border-[#e8eef2]">
      <div className="pointer-events-none absolute inset-x-2 top-1/2 z-0 h-10 -translate-y-1/2 rounded-full bg-[#e4e7ea]" />
      <div
        ref={ref}
        role="listbox"
        aria-label="여행일"
        className="scrollbar-none relative z-10 h-full cursor-grab touch-none overflow-y-auto overscroll-contain active:cursor-grabbing"
        onScroll={(event) => setSelected(Math.min(DAYS.length - 1, Math.max(0, Math.round(event.currentTarget.scrollTop / DAY_HEIGHT))))}
        onPointerDown={(event) => {
          const el = ref.current;
          if (!el) return;
          drag.current = { pointerId: event.pointerId, startY: event.clientY, scrollTop: el.scrollTop };
          try {
            el.setPointerCapture(event.pointerId);
          } catch {
            drag.current.pointerId = -1;
          }
        }}
        onPointerMove={(event) => {
          const el = ref.current;
          if (!el || drag.current.pointerId !== event.pointerId) return;
          el.scrollTop = drag.current.scrollTop - (event.clientY - drag.current.startY) * 0.45;
        }}
        onPointerUp={(event) => {
          if (drag.current.pointerId !== event.pointerId) return;
          drag.current.pointerId = -1;
          settle();
        }}
        onPointerCancel={() => {
          drag.current.pointerId = -1;
        }}
      >
        <div style={{ height: (160 - DAY_HEIGHT) / 2 }} />
        {DAYS.map((label, index) => (
          <div key={label} role="option" aria-selected={selected === index} className={`flex h-10 w-full items-center justify-center font-bold ${selected === index ? 'text-[22px] text-[#17191a]' : 'text-sm text-[#a4adb2]'}`}>
            {label}
          </div>
        ))}
        <div style={{ height: (160 - DAY_HEIGHT) / 2 }} />
      </div>
    </div>
  );
}

function ReferenceLinks({ links, onChange }: { links: string[]; onChange: (links: string[]) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <div className="mt-2 flex flex-col gap-2">
      {links.map((link, index) => (
        <p key={`${link}-${index}`} className="flex items-center gap-2 rounded-xl bg-[#f5f1ff] px-3 py-2 text-base font-bold text-[#6f31f9]">
          <a href={courseLinkHref(link)} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate">
            {link}
          </a>
          <button type="button" aria-label="링크 삭제" className="shrink-0 text-lg leading-none text-[#a4adb2]" onClick={() => onChange(links.filter((_, itemIndex) => itemIndex !== index))}>
            ×
          </button>
        </p>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = draft.trim();
          if (!value) return;
          onChange([...links, value]);
          setDraft('');
        }}
      >
        <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="인스타·유튜브·블로그 등 링크 붙여넣기" aria-label="참고 링크" className="h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none placeholder:text-[#a4adb2]" />
      </form>
    </div>
  );
}

const STAR_PATH = 'm12 2.6 2.55 5.9 6.4.62-4.82 4.2 1.45 6.3L12 16.6 6.42 19.62l1.45-6.3L3.05 9.12l6.4-.62L12 2.6Z';

function Stars({ value, onChange }: { value: number; onChange: (rating: number) => void }) {
  return (
    <p className="mt-3 flex gap-1 text-[#6f31f9]" aria-label={`별점 ${value}점`}>
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.min(1, Math.max(0, value - index));
        return (
          <button
            key={index}
            type="button"
            aria-label={`${index + 1}점`}
            className="relative h-[22px] w-[22px]"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const next = index + (event.clientX - rect.left < rect.width / 2 ? 0.5 : 1);
              onChange(next === value ? 0 : next);
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none">
              <path d={STAR_PATH} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            <span className="pointer-events-none absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none">
                <path d={STAR_PATH} fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        );
      })}
    </p>
  );
}

function VisitTips({ tips, onToggle, onAdd }: { tips: string[]; onToggle: (tip: string) => void; onAdd: (tip: string) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          const value = draft.trim();
          if (!value) return;
          onAdd(value);
          setDraft('');
        }}
        placeholder="직접 입력"
        aria-label="방문 팁 직접 입력"
        className="h-8 rounded-full border border-[#e6e8ea] bg-white px-3 text-xs font-bold outline-none placeholder:text-[#b7bcc0]"
      />
      {tips.map((tip) => (
        <button key={tip} type="button" aria-pressed onClick={() => onToggle(tip)} className="h-8 rounded-full bg-[#6f31f9] px-3 text-xs font-bold text-white">
          {tip}
        </button>
      ))}
    </div>
  );
}

function reorderPlaces<T extends { placeId: string }>(places: T[], draggedId: string, clientY: number, nodes: Record<string, HTMLDivElement | null>) {
  const from = places.findIndex((place) => place.placeId === draggedId);
  if (from < 0) return places;
  let to = from;
  places.forEach((place, index) => {
    if (place.placeId === draggedId) return;
    const node = nodes[place.placeId];
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    if (index < from && clientY < mid) to = Math.min(to, index);
    if (index > from && clientY > mid) to = Math.max(to, index);
  });
  if (to === from) return places;
  const next = places.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function startReorder(event: React.PointerEvent<HTMLButtonElement>, placeId: string, onReorder: (placeId: string, clientY: number) => void, onDrag: (placeId: string | null) => void) {
  event.preventDefault();
  event.stopPropagation();
  const pointerId = event.pointerId;
  onDrag(placeId);
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    onReorder(placeId, ev.clientY);
  };
  const up = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    onDrag(null);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function readPhoto(file: File) {
  return saveImage(file);
}
