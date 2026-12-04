'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';

// GET /api/me 응답에서 여기서 쓰는 부분만
type Me = { role?: string | null };

const isOrganizerRole = (role?: string | null) => role === 'organizer' || role === 'admin';

// 백엔드 없이 화면만 볼 때(mock)는 잠그지 않는다
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

type GateState = 'checking' | 'locked' | 'open' | 'error';

/**
 * 주최자 콘솔 문지기.
 * 주최자로 등록된 계정이면 화면을 그대로 보여 주고,
 * 아니면 주최자 키를 입력받아 등록한다 (POST /api/me/organizer).
 */
export function OrganizerGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GateState>(USE_MOCK ? 'open' : 'checking');
  const [key, setKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  // 내 역할 확인
  useEffect(() => {
    if (USE_MOCK) return;
    let cancelled = false;
    apiFetch<Me>('/api/me')
      .then((me) => {
        if (!cancelled) setState(isOrganizerRole(me?.role) ? 'open' : 'locked');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!key.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const me = await apiFetch<Me>('/api/me/organizer', {
        method: 'POST',
        body: JSON.stringify({ key: key.trim() }),
      });
      if (isOrganizerRole(me?.role)) {
        setKey('');
        setState('open');
      } else {
        setErrorMsg('주최자 등록에 실패했습니다. 다시 시도해 주세요.');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : '주최자 등록에 실패했습니다.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (state === 'open') return <>{children}</>;

  if (state === 'checking') {
    return (
      <div className="flex items-center justify-center rounded-lg border border-[#E5E8EB] bg-white p-16 text-sm text-[#8B95A1]">
        주최자 권한을 확인하는 중입니다…
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div
        role="alert"
        className="mx-auto max-w-[420px] rounded-lg border border-[#E5E8EB] bg-white p-8 text-center"
      >
        <p className="text-sm font-semibold text-[#191F28]">주최자 권한을 확인하지 못했습니다.</p>
        <p className="mt-1 text-xs text-[#6B7684]">잠시 후 다시 시도해 주세요.</p>
        <button
          type="button"
          onClick={() => {
            setState('checking');
            setRetry((n) => n + 1);
          }}
          className="mt-4 cursor-pointer rounded-md bg-[#191F28] px-4 py-2 text-xs font-medium text-white hover:bg-black"
        >
          다시 확인
        </button>
      </div>
    );
  }

  // locked: 주최자 키 입력
  return (
    <div className="mx-auto max-w-[420px] rounded-lg border border-[#E5E8EB] bg-white p-8">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F2F4F6] text-[#1B64DA]">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-lg font-bold text-[#191F28]">주최자 등록</h1>
      <p className="mt-1 text-xs leading-relaxed text-[#6B7684]">
        주최자 콘솔은 주최자 키를 받은 계정만 쓸 수 있습니다. 키를 한 번 입력하면 이 계정이
        주최자로 등록되고, 다음부터는 묻지 않습니다.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div>
          <label htmlFor="organizer-key" className="mb-1 block text-xs font-semibold text-[#333D4B]">
            주최자 키
          </label>
          <input
            id="organizer-key"
            type="password"
            autoComplete="off"
            value={key}
            disabled={submitting}
            onChange={(e) => {
              setKey(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="전달받은 키를 입력하세요"
            className="w-full rounded-md border border-[#D1D6DB] px-3 py-2.5 text-sm outline-none focus:border-[#1B64DA] disabled:bg-[#F2F4F6]"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-md bg-[#FFF0F0] px-3 py-2 text-xs font-medium text-[#D22030]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={!key.trim() || submitting}
          className="w-full cursor-pointer rounded-md bg-[#1B64DA] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1554BD] disabled:cursor-not-allowed disabled:bg-[#D1D6DB]"
        >
          {submitting ? '확인 중…' : '주최자로 등록'}
        </button>
      </form>

      <Link
        href="/events"
        className="mt-4 inline-block text-xs font-medium text-[#6B7684] hover:text-[#191F28]"
      >
        &larr; 공연 목록으로 돌아가기
      </Link>
    </div>
  );
}
