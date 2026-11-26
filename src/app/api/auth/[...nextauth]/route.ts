import { handlers } from '@/auth';
import { missingAuthEnv } from '@/lib/auth-env';

async function withAuthConfig(handler: (request: Request) => Promise<Response>, request: Request) {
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

export function GET(request: Request) {
  return withAuthConfig(handlers.GET, request);
}

export function POST(request: Request) {
  return withAuthConfig(handlers.POST, request);
}
