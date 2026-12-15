import type { BoardCategory } from '@/components/board-ui';

export type BoardPost = {
  id: string;
  category: BoardCategory;
  body: string;
  image: string;
  authorName: string;
  authorImage: string;
  createdAt: string;
};

export type BoardComment = {
  id: string;
  postId: string;
  parentId: string | null;
  body: string;
  image: string;
  authorName: string;
  authorImage: string;
  createdAt: string;
  deleted?: boolean;
};

const KEY = 'conpot.board.posts';
const COMMENT_KEY = 'conpot.board.comments';
const LIKE_KEY = 'conpot.board.likes';
const EVENT = 'conpot-board';

function readPosts() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as BoardPost[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadPosts() {
  return readPosts();
}

export function getPost(id: string) {
  return readPosts().find((post) => post.id === id) ?? null;
}

function readComments() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMMENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as BoardComment[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeComments(comments: BoardComment[]) {
  window.localStorage.setItem(COMMENT_KEY, JSON.stringify(comments));
  window.dispatchEvent(new Event(EVENT));
}

export function commentsFor(postId: string) {
  return readComments()
    .filter((comment) => comment.postId === postId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function authoredActivity(authorName: string) {
  const name = authorName.trim();
  if (!name) return { posts: 0, comments: 0 };
  return {
    posts: readPosts().filter((post) => post.authorName === name).length,
    comments: readComments().filter((comment) => comment.authorName === name && !comment.deleted).length,
  };
}

export function commentCount(postId: string) {
  return readComments().filter((comment) => comment.postId === postId && !comment.deleted).length;
}

function readLikes() {
  if (typeof window === 'undefined') return [] as string[];
  try {
    const raw = window.localStorage.getItem(LIKE_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function loadLikes() {
  return readLikes();
}

export function toggleLike(postId: string) {
  const likes = readLikes();
  const next = likes.includes(postId) ? likes.filter((id) => id !== postId) : [...likes, postId];
  window.localStorage.setItem(LIKE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function deleteComment(id: string) {
  const comments = readComments();
  const target = comments.find((comment) => comment.id === id);
  if (!target || target.deleted) return;
  const hasReply = comments.some((comment) => comment.parentId === id);
  const next = hasReply
    ? comments.map((comment) => (comment.id === id ? { ...comment, body: '', image: '', deleted: true } : comment))
    : comments.filter((comment) => comment.id !== id);
  writeComments(pruneDeleted(next));
}

function pruneDeleted(comments: BoardComment[]): BoardComment[] {
  const next = comments.filter((comment) => !comment.deleted || comments.some((item) => item.parentId === comment.id));
  return next.length === comments.length ? comments : pruneDeleted(next);
}

export function publishComment(input: Omit<BoardComment, 'id' | 'createdAt'>) {
  const comment: BoardComment = {
    ...input,
    id: `comment-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
  };
  writeComments([...readComments(), comment]);
  return comment;
}

export function deletePost(id: string) {
  const posts = readPosts().filter((post) => post.id !== id);
  window.localStorage.setItem(KEY, JSON.stringify(posts));
  window.localStorage.setItem(LIKE_KEY, JSON.stringify(readLikes().filter((postId) => postId !== id)));
  writeComments(readComments().filter((comment) => comment.postId !== id));
}

export function publishPost(input: Omit<BoardPost, 'id' | 'createdAt'>) {
  const post: BoardPost = {
    ...input,
    id: `post-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
  };
  const posts = [post, ...readPosts().filter((item) => item.id !== post.id)];
  window.localStorage.setItem(KEY, JSON.stringify(posts));
  window.dispatchEvent(new Event(EVENT));
  return post;
}

export function subscribePosts(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function postedAgo(iso: string, now = Date.now()) {
  const delta = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' }).format(new Date(iso));
}
