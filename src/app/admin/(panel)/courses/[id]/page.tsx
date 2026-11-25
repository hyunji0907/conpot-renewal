'use client';

import React from 'react';
import { CourseEditor } from '@/components/course-editor';

type PageProps = { params: Promise<{ id: string }> };

export default function AdminCoursePage({ params }: PageProps) {
  const { id } = React.use(params);
  return <CourseEditor courseId={id} />;
}
