'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ReorderHandle, useReorderDrag } from '@/components/reorder-handle';
import type { Catalog } from '@/lib/catalog';
import { contentOf, courseSummary } from '@/lib/catalog-view';

export default function AdminCoursesPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    fetch('/api/admin/catalog')
      .then(async (response) => {
        if (!response.ok) throw new Error('코스를 불러오지 못했습니다.');
        setCatalog((await response.json()) as Catalog);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : '코스를 불러오지 못했습니다.'));
  };

  useEffect(load, []);

  const courses = catalog?.courses ?? [];
  const reorder = async (from: number, to: number) => {
    const course = courses[from];
    if (!course || from === to) return;
    setError('');
    const direction = to > from ? 1 : -1;
    for (let step = 0; step < Math.abs(to - from); step += 1) {
      const response = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: course.id, direction }),
      });
      if (!response.ok) {
        setError('순서를 바꾸지 못했습니다.');
        load();
        return;
      }
    }
    load();
  };
  const drag = useReorderDrag((from, to) => {
    void reorder(from, to);
  });

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`${title} 코스를 삭제할까요?`)) return;
    const response = await fetch(`/api/admin/courses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!response.ok) {
      setError('삭제에 실패했습니다.');
      return;
    }
    load();
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">코스</h1>
          <p className="mt-1 text-sm font-bold text-[#757b80]">장소를 일차와 순서로 묶어 공개하면 홈과 코스 탭에 나옵니다. 위에 있을수록 앞에 보입니다.</p>
        </div>
        <Link href="/admin/courses/new" className="flex h-10 items-center rounded-xl bg-[#6f31f9] px-4 text-sm font-bold text-white">
          코스 추가
        </Link>
      </div>
      {error ? <p className="mt-4 text-sm font-bold text-[#d92d20]">{error}</p> : null}
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#e8eef2] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e8eef2] text-xs font-bold text-[#757b80]">
            <tr>
              <th className="px-4 py-3 font-bold">코스</th>
              <th className="px-4 py-3 font-bold">지역</th>
              <th className="px-4 py-3 font-bold">상태</th>
              <th className="px-4 py-3 font-bold">순서</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course, index) => {
              const summary = courseSummary(catalog, course);
              const content = contentOf(catalog, course.contentId);
              return (
                <tr key={course.id} {...drag.rowProps(index)} className={`border-b border-[#e8eef2] last:border-0 ${drag.over === index ? 'bg-[#f4f0ff]' : ''}`}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/courses/${course.id}`} className="font-bold">
                      {course.title}
                    </Link>
                    <p className="text-xs font-bold text-[#8b9399]">
                      {course.subtitle || content?.title || '부제 없음'} · {summary.count}곳
                    </p>
                  </td>
                  <td className="px-4 py-3 font-bold">{summary.region}</td>
                  <td className="px-4 py-3 font-bold">
                    {course.published ? '공개' : '비공개'}
                    {course.featured ? ' · 대표' : ''}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-bold">
                      <ReorderHandle {...drag.handleProps(index)} />
                      <button type="button" className="text-[#d92d20]" onClick={() => remove(course.id, course.title)}>
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {catalog && courses.length === 0 ? <p className="px-4 py-8 text-center text-sm font-bold text-[#8b9399]">아직 코스가 없습니다. 장소를 먼저 만든 뒤 코스를 추가하세요.</p> : null}
      </div>
    </div>
  );
}
