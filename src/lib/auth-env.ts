const REQUIRED_AUTH_ENV = [
  'AUTH_SECRET',
  'AUTH_GOOGLE_ID',
  'AUTH_GOOGLE_SECRET',
  'AUTH_KAKAO_ID',
  'AUTH_KAKAO_SECRET',
  'AUTH_NAVER_ID',
  'AUTH_NAVER_SECRET',
] as const;

export function missingAuthEnv() {
  return REQUIRED_AUTH_ENV.filter((name) => !process.env[name]?.trim());
}
