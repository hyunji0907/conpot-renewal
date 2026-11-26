import type { NextRequest } from 'next/server';
import { handlers } from '@/auth';
import { missingAuthEnv } from '@/lib/auth-env';

async function withAuthConfig(handler: (request: NextRequest) => Promise<Response>, request: NextRequest) {
  const response = await handler(request);
  if (response.status !== 500) return response;
  const body = (await response.json().catch(() => ({}))) as { message?: string };
  return Response.json(
    {
      ...body,
      missing: missingAuthEnv(),
      hasSecret: Boolean(process.env.AUTH_SECRET?.trim()),
    },
    { status: 500 },
  );
}

export function GET(request: NextRequest) {
  return withAuthConfig(handlers.GET, request);
}

export function POST(request: NextRequest) {
  return withAuthConfig(handlers.POST, request);
}
