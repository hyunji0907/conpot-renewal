'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LinkIcon, courseLinkHref } from '@/components/course-link';
import { Photo } from '@/components/photo';
import { createCourseId, getCourse, saveCourseMeta } from '@/lib/course-store';

type PageProps = { params: Promise<{ id: string }> };

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const max = 800;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('canvas'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    image.src = url;
  });
}

const DAYS = ['1일', '2일', '3일', '4일', '5일', '6일', '7일'];
const DAY_HEIGHT = 40;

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
        onScroll={(event) => {
          const index = Math.round(event.currentTarget.scrollTop / DAY_HEIGHT);
          setSelected(Math.min(DAYS.length - 1, Math.max(0, index)));
        }}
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
          el.scrollTop = drag.current.scrollTop - (event.clientY - drag.current.startY);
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
        {DAYS.map((day, index) => (
          <div
            key={day}
            role="option"
            aria-selected={selected === index}
            className={`flex h-10 w-full items-center justify-center font-bold ${selected === index ? 'text-[22px] text-[#17191a]' : 'text-sm text-[#a4adb2]'}`}
          >
            {day}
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
          <a href={courseLinkHref(link)} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-2">
            <LinkIcon />
            <span className="min-w-0 flex-1 truncate">{link}</span>
          </a>
          <button
            type="button"
            aria-label="링크 삭제"
            className="shrink-0 text-lg leading-none text-[#a4adb2]"
            onClick={() => onChange(links.filter((_, itemIndex) => itemIndex !== index))}
          >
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
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="인스타·유튜브·블로그 등 링크 붙여넣기"
          aria-label="참고 링크"
          enterKeyHint="done"
          className="h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
        />
      </form>
    </div>
  );
}

export default function CourseEditPage({ params }: PageProps) {
  const { id } = React.use(params);
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');
  const [dayCount, setDayCount] = useState(1);
  const [links, setLinks] = useState<string[]>([]);
  const [cover, setCover] = useState('');
  const [ready, setReady] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const course = id === 'new' ? null : getCourse(id);
    if (course) {
      setTitle(course.title);
      setIntro(course.intro);
      setDayCount(course.dayCount);
      setLinks(course.links);
      setCover(course.cover ?? '');
    }
    setReady(true);
  }, [id]);

  const persist = () => {
    const nextId = id === 'new' ? createCourseId() : id;
    saveCourseMeta(nextId, { title: title.trim(), intro: intro.trim(), dayCount, links, cover });
    return nextId;
  };

  if (!ready) return <div className="p-4 text-sm font-bold text-[#464a4d]">코스를 불러오는 중...</div>;

  return (
    <div className="px-4 pb-28 pt-4">
      <div className="flex items-center justify-between">
        <Link href="/courses?tab=mine" className="text-base font-bold text-[#464a4d]" aria-label="뒤로">
          ←
        </Link>
        <h1 className="text-base font-bold text-[#464a4d]">코스 편집</h1>
        <button
          type="button"
          className="text-base font-bold text-[#6f31f9]"
          onClick={() => router.push(`/courses/mine/${persist()}`)}
        >
          저장
        </button>
      </div>

      <p className="mt-5 text-xs font-bold text-[#464a4d]">대표 이미지 설정 (선택)</p>
      <button type="button" onClick={() => coverRef.current?.click()} className="mt-2 block h-[92px] w-[158px] overflow-hidden rounded-xl bg-[#d9e2ea]">
        {cover ? <img src={cover} alt="대표 이미지" className="h-full w-full object-cover" /> : <Photo seed="course-cover" alt="대표 이미지" />}
      </button>
      <input
        ref={coverRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          readPhoto(file).then(setCover).catch(() => undefined);
        }}
      />

      <label className="mt-4 block text-xs font-bold text-[#464a4d]">
        코스명 입력
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none placeholder:text-[#a4adb2]" placeholder="나만의 코스명을 입력해주세요." />
      </label>
      <label className="mt-4 block text-xs font-bold text-[#464a4d]">
        코스 소개 (선택)
        <input value={intro} onChange={(event) => setIntro(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#e8eef2] px-3 text-base font-bold outline-none placeholder:text-[#a4adb2]" placeholder="어떤 코스인지 소개해주세요." />
      </label>

      <p className="mt-4 text-xs font-bold text-[#464a4d]">기간 선택</p>
      <DayPicker value={dayCount} onChange={setDayCount} />

      <p className="mt-4 text-xs font-bold text-[#464a4d]">참고 링크 (선택)</p>
      <ReferenceLinks links={links} onChange={setLinks} />

      <div className="fixed bottom-16 left-1/2 w-full max-w-[360px] -translate-x-1/2 px-4">
        <button
          type="button"
          onClick={() => router.push(`/courses/mine/${persist()}/edit/days`)}
          className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6f31f9] text-base font-bold text-white"
        >
          다음 단계로 가기
        </button>
      </div>
    </div>
  );
}
