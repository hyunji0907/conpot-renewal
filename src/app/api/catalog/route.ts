import { readCatalog } from '@/lib/catalog-store';
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(readCatalog());
}
