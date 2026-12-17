'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { BoardBackButton, ImageGlyph } from '@/components/board-ui';
import { compressImage } from '@/lib/compress-image';
import { commentsFor, deleteComment, deletePost, getPost, postedAgo, publishComment, subscribePosts, type BoardComment, type BoardPost } from '@/lib/board-store';
import { displayName, loadProfile } from '@/lib/profile-store';
import { useViewer } from '@/lib/use-viewer';

function Avatar({ name, image, className }: { name: string; image: string; className: string }) {
  return (
    <span className={`shrink-0 overflow-hidden rounded-xl bg-[#6f31f9] font-bold text-white ${className}`}>
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center">{name.slice(0, 1)}</span>}
    </span>
  );
}

function CommentThread({
  comment,
  comments,
  onReply,
  onDelete,
  nested = false,
}: {
  comment: BoardComment;
  comments: BoardComment[];
  onReply: (comment: BoardComment) => void;
  onDelete: (comment: BoardComment) => void;
  nested?: boolean;
}) {
  const replies = comments.filter((item) => item.parentId === comment.id);
  return (
    <div className={nested ? 'mt-3 pl-10' : 'border-t border-[#e8eef2] px-4 py-4'}>
      {comment.deleted ? (
        <p className="text-sm font-bold text-[#757b80]">삭제된 댓글입니다.</p>
      ) : (
        <div className="flex gap-2">
          <Avatar name={comment.authorName} image={comment.authorImage} className={nested ? 'h-8 w-8 text-sm' : 'h-10 w-10 text-base'} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#17191a]">
              {comment.authorName} <span className="text-[#757b80]">{postedAgo(comment.createdAt)}</span>
            </p>
            {comment.body ? <p className="mt-1 whitespace-pre-wrap text-base font-bold leading-6">{comment.body}</p> : null}
            {comment.image ? <img src={comment.image} alt="" className="mt-2 h-[92px] w-[158px] rounded-xl object-cover" /> : null}
            <div className="mt-2 flex items-center gap-3">
              <button type="button" onClick={() => onReply(comment)} className="text-xs font-bold text-[#757b80]">
                답글
              </button>
              <button type="button" onClick={() => onDelete(comment)} className="text-xs font-bold text-[#757b80]">
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
      {replies.map((reply) => (
        <CommentThread key={reply.id} comment={reply} comments={comments} onReply={onReply} onDelete={onDelete} nested />
      ))}
    </div>
  );
}

export default function BoardPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const router = useRouter();
  const viewer = useViewer();
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageFile = useRef<File | null>(null);
  const [post, setPost] = useState<BoardPost | null>(null);
  const [comments, setComments] = useState<BoardComment[]>([]);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<BoardComment | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  useEffect(() => {
    const load = () => {
      setPost(getPost(id));
      setComments(commentsFor(id));
      setReady(true);
    };
    load();
    return subscribePosts(load);
  }, [id]);

  function chooseImage(file: File | undefined) {
    if (!file || (replyTo && imageFile.current)) return;
    imageFile.current = file;
    setImageUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function startReply(comment: BoardComment) {
    setReplyTo(comment);
    inputRef.current?.focus();
  }

  async function sendComment() {
    const body = draft.trim();
    if ((!body && !imageFile.current) || pending || !post) return;
    setPending(true);
    try {
      const image = imageFile.current ? await compressImage(imageFile.current, { maxEdge: 960, quality: 0.72 }) : '';
      let authorName = viewer.name;
      let authorImage = viewer.image;
      if (!viewer.signedIn) {
        const session = await fetch('/api/auth/session').then((response) => (response.ok ? response.json() : null));
        const user = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
        if (user) {
          const profile = loadProfile(user.email || user.name || 'user');
          authorName = displayName(user, profile.nickname);
          authorImage = profile.photo || user.image || '';
        }
      }
      publishComment({
        postId: post.id,
        parentId: replyTo?.id ?? null,
        body,
        image,
        authorName,
        authorImage,
      });
      setDraft('');
      setReplyTo(null);
      imageFile.current = null;
      setImageUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return '';
      });
    } finally {
      setPending(false);
    }
  }

  const meta = post ? (post.category === '전체' ? postedAgo(post.createdAt) : `${post.category}ㅣ${postedAgo(post.createdAt)}`) : '';

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col pb-14">
      <div className="relative flex h-12 items-center border-b border-[#e8eef2] bg-white">
        <BoardBackButton />
        {post ? <h1 className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-sm font-medium text-black">{post.category}</h1> : null}
        {post ? (
          <div ref={menuRef} className="relative ml-auto">
            <button type="button" onClick={() => setMenuOpen((open) => !open)} className="flex h-12 w-12 items-center justify-center text-[#17191a]" aria-label="더보기" aria-expanded={menuOpen}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="6" cy="12" r="1.4" />
                <circle cx="12" cy="12" r="1.4" />
                <circle cx="18" cy="12" r="1.4" />
              </svg>
            </button>
            {menuOpen ? (
              <div className="absolute right-2 top-11 z-30 w-36 overflow-hidden rounded-xl border border-[#e8eef2] bg-white py-1 shadow-[0_8px_24px_rgba(23,25,26,0.12)]">
                <button type="button" className="block w-full px-4 py-2.5 text-left text-sm font-bold text-[#17191a]">
                  게시글 공유
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRemoved(true);
                    deletePost(id);
                    router.replace('/board');
                  }}
                  className="block w-full px-4 py-2.5 text-left text-sm font-bold text-[#17191a]"
                >
                  게시글 삭제
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <span className="ml-auto w-12" />
        )}
      </div>
      {post ? (
        <article className="px-4 py-4">
          <div className="flex gap-2">
            <Avatar name={post.authorName} image={post.authorImage} className="h-12 w-12 text-lg" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#17191a]">
                {post.authorName} <span className="text-[#757b80]">{meta}</span>
              </p>
              <p className="mt-1 whitespace-pre-wrap text-base font-bold leading-6">{post.body}</p>
            </div>
          </div>
          {post.image ? <img src={post.image} alt="" className="mt-3 h-[92px] w-[158px] rounded-xl object-cover" /> : null}
        </article>
      ) : ready && !removed ? (
        <p className="px-4 py-6 text-sm font-bold text-[#757b80]">글을 찾을 수 없습니다.</p>
      ) : null}
      {post ? <p className="border-t border-[#e8eef2] px-4 py-3.5 text-sm font-medium text-black">댓글 {comments.filter((comment) => !comment.deleted).length}개</p> : null}
      {comments
        .filter((comment) => !comment.parentId)
        .map((comment) => (
          <CommentThread
            key={comment.id}
            comment={comment}
            comments={comments}
            onReply={startReply}
            onDelete={(target) => {
              if (replyTo?.id === target.id) setReplyTo(null);
              deleteComment(target.id);
            }}
          />
        ))}
      <div className="flex-1" />
      {post ? (
        <form
          className="fixed inset-x-0 bottom-[max(3.5rem,var(--keyboard-cover))] z-30 border-t border-[#e8eef2] bg-white px-2 py-1.5 md:left-1/2 md:right-auto md:max-w-[360px] md:-translate-x-1/2"
          onSubmit={(event) => {
            event.preventDefault();
            void sendComment();
          }}
        >
          {imageUrl ? (
            <div className="relative mb-1.5 h-16 w-16">
              <img src={imageUrl} alt="답글에 추가한 이미지" className="h-16 w-16 rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => {
                  imageFile.current = null;
                  setImageUrl((current) => {
                    if (current) URL.revokeObjectURL(current);
                    return '';
                  });
                }}
                className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#17191a] text-[11px] font-bold text-white"
                aria-label="사진 삭제"
              >
                ×
              </button>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <label className="flex h-9 min-w-0 flex-1 items-center gap-1 rounded-xl border border-[#e8eef2] pr-2 pl-3">
              {replyTo ? <span className="shrink-0 text-sm font-bold text-[#6f31f9]">@{replyTo.authorName}</span> : null}
              <input
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Backspace' && !draft && replyTo) setReplyTo(null);
                }}
                placeholder={replyTo ? '' : '댓글을 입력해주세요.'}
                className="h-full min-w-0 flex-1 bg-transparent text-sm font-bold text-[#17191a] outline-none placeholder:text-[#a4adb2]"
              />
              <button
                type="button"
                onClick={() => {
                  if (replyTo && imageUrl) return;
                  fileRef.current?.click();
                }}
                disabled={Boolean(replyTo && imageUrl)}
                className="flex h-6 w-6 shrink-0 items-center justify-center text-[#464a4d] disabled:opacity-30"
                aria-label={replyTo && imageUrl ? '답글 사진은 한 장만 추가할 수 있습니다' : '이미지 추가'}
              >
                <ImageGlyph className="h-6 w-6 text-[#464a4d]" />
              </button>
            </label>
            <button type="submit" disabled={pending || (!draft.trim() && !imageUrl)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6f31f9] text-white disabled:opacity-40" aria-label="댓글 보내기">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M1.8 1.6 14.4 7.3a.8.8 0 0 1 0 1.4L1.8 14.4a.8.8 0 0 1-1.1-.9L2.2 8 .7 2.5a.8.8 0 0 1 1.1-.9Z" />
              </svg>
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              chooseImage(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </form>
      ) : null}
    </div>
  );
}
