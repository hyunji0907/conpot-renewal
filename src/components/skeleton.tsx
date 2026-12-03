function Bone({ className }: { className: string }) {
  return <div className={`bg-[#e4e7ea] ${className}`} aria-hidden="true" />;
}

export function PlaceCardSkeleton() {
  return (
    <div className="w-[150px] shrink-0">
      <Bone className="h-[214px] rounded-xl" />
      <Bone className="mt-2 h-4 w-24 rounded" />
      <Bone className="mt-2 h-3 w-16 rounded" />
    </div>
  );
}

export function CourseRowSkeleton() {
  return (
    <div className="flex h-[88px] gap-2">
      <Bone className="h-[88px] w-[139px] shrink-0 rounded-xl" />
      <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
        <div>
          <Bone className="h-4 w-full rounded" />
          <Bone className="mt-2 h-4 w-2/3 rounded" />
        </div>
        <div className="flex items-center gap-1">
          <Bone className="h-[22px] w-[22px] rounded-full" />
          <Bone className="h-3 w-16 rounded" />
        </div>
      </div>
    </div>
  );
}

export function CourseCardSkeleton() {
  return (
    <article className="overflow-hidden rounded-[20px] border border-[#e8eef2]">
      <Bone className="h-40" />
      <div className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Bone className="h-[22px] w-[22px] rounded-full" />
          <Bone className="h-3 w-16 rounded" />
        </div>
        <Bone className="mt-3 h-5 w-3/4 rounded" />
        <Bone className="mt-3 h-4 w-1/2 rounded" />
      </div>
    </article>
  );
}

export function PlaceListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Bone className="h-16 w-16 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <Bone className="h-3 w-20 rounded" />
            <Bone className="mt-2 h-4 w-32 rounded" />
            <Bone className="mt-2 h-3 w-16 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PlaceDetailSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="grid grid-cols-2">
        <Bone className="h-[246px]" />
        <Bone className="h-[246px]" />
      </div>
      <div className="px-5 pt-4">
        <Bone className="h-8 w-2/3 rounded" />
        <Bone className="mt-3 h-4 w-1/2 rounded" />
        <div className="mt-3 flex gap-2">
          <Bone className="h-6 w-16 rounded-lg" />
          <Bone className="h-6 w-20 rounded-lg" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 border-y border-[#e8eef2] py-3">
        <Bone className="mx-auto h-10 w-10 rounded-lg" />
        <Bone className="mx-auto h-10 w-10 rounded-lg" />
        <Bone className="mx-auto h-10 w-10 rounded-lg" />
      </div>
      <div className="px-4 pt-4">
        <Bone className="h-6 w-24 rounded" />
        <Bone className="mt-3 h-[180px] rounded-lg" />
        <Bone className="mt-3 h-5 w-3/4 rounded" />
      </div>
    </div>
  );
}

export function CourseDetailSkeleton() {
  return (
    <div aria-hidden="true">
      <Bone className="h-56" />
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <Bone className="h-9 w-9 rounded-full" />
          <Bone className="h-4 w-20 rounded" />
        </div>
        <Bone className="mt-4 h-4 w-28 rounded" />
        <Bone className="mt-3 h-6 w-4/5 rounded" />
        <Bone className="mt-4 h-1.5 w-full rounded-full" />
        <div className="mt-6 flex flex-col gap-4">
          <CourseRowSkeleton />
          <CourseRowSkeleton />
          <CourseRowSkeleton />
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="pb-28 pt-4" aria-hidden="true">
      <div className="flex flex-col items-center">
        <Bone className="h-16 w-16 rounded-full" />
        <Bone className="mt-3 h-5 w-24 rounded" />
      </div>
      <Bone className="mx-4 mt-8 h-5 w-24 rounded" />
      <div className="mt-3 flex gap-4 overflow-hidden px-4">
        <PlaceCardSkeleton />
        <PlaceCardSkeleton />
      </div>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="px-4 pt-4" aria-hidden="true">
      <Bone className="h-5 w-24 rounded" />
      <Bone className="mt-4 h-8 w-48 rounded" />
      <Bone className="mt-6 h-12 w-full rounded-xl" />
      <Bone className="mt-3 h-12 w-full rounded-xl" />
      <Bone className="mt-3 h-12 w-full rounded-xl" />
      <Bone className="mt-6 h-40 w-full rounded-2xl" />
    </div>
  );
}
