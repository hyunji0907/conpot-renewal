'use client';

import React from 'react';
import { PlaceEditor } from '@/components/place-editor';

type PageProps = { params: Promise<{ id: string }> };

export default function AdminPlacePage({ params }: PageProps) {
  const { id } = React.use(params);
  return <PlaceEditor placeId={id} />;
}
