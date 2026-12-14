const REPO = process.env.CATALOG_GITHUB_REPO || 'hyunji0907/conpot-renewal';
const BRANCH = process.env.CATALOG_GITHUB_BRANCH || 'master';
const FILE_PATH = 'data/catalog.json';

export function githubToken() {
  return process.env.CATALOG_GITHUB_TOKEN || process.env.GITHUB_TOKEN || '';
}

export function remoteCatalogEnabled() {
  return Boolean(process.env.VERCEL && githubToken());
}

async function github(pathname: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set('Accept', headers.get('Accept') || 'application/vnd.github+json');
  headers.set('Authorization', `Bearer ${githubToken()}`);
  headers.set('User-Agent', 'conpot');
  headers.set('X-GitHub-Api-Version', '2022-11-28');
  const response = await fetch(`https://api.github.com${pathname}`, { ...init, headers });
  if (!response.ok) throw new Error('목록 저장소에 연결하지 못했습니다.');
  return response;
}

async function blobSha() {
  const ref = (await (await github(`/repos/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`)).json()) as { object: { sha: string } };
  const commit = (await (await github(`/repos/${REPO}/git/commits/${ref.object.sha}`)).json()) as { tree: { sha: string } };
  const root = (await (await github(`/repos/${REPO}/git/trees/${commit.tree.sha}`)).json()) as { tree: { path: string; sha: string; type: string }[] };
  const data = root.tree.find((item) => item.path === 'data' && item.type === 'tree');
  if (!data) throw new Error('목록 파일을 찾지 못했습니다.');
  const nested = (await (await github(`/repos/${REPO}/git/trees/${data.sha}`)).json()) as { tree: { path: string; sha: string }[] };
  const file = nested.tree.find((item) => item.path === 'catalog.json');
  if (!file) throw new Error('목록 파일을 찾지 못했습니다.');
  return file.sha;
}

export async function pullCatalogFile() {
  const sha = await blobSha();
  const response = await github(`/repos/${REPO}/git/blobs/${sha}`, { headers: { Accept: 'application/vnd.github.raw' } });
  return { sha, text: await response.text() };
}

export async function pushCatalogFile(text: string, sha: string) {
  const response = await github(`/repos/${REPO}/contents/${FILE_PATH}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: 'Update catalog',
      content: Buffer.from(text).toString('base64'),
      sha,
      branch: BRANCH,
    }),
  });
  const body = (await response.json()) as { content?: { sha?: string } };
  return body.content?.sha || '';
}
