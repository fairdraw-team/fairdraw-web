'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import { User, Copy, Check, LogOut, ChevronLeft, ChevronRight, Shield, AlertCircle, Ticket, Users, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import type { MyTeam, MyEntrySummary } from '@/types/api';
import { formatKst } from '@/lib/datetime';

// 공연 상태별로 내 응모 줄에 붙일 글자와, 눌렀을 때 갈 곳
const ENTRY_STATUS_LABEL: Record<string, string> = {
  open: '응모 완료 · 추첨 대기',
  closed: '응모 마감 · 추첨 대기',
  drawn: '추첨 완료 · 결과 보기',
  paying: '결제 진행 중 · 결과 보기',
  done: '종료 · 결과 보기',
};
const RESULT_READY = ['drawn', 'paying', 'done'];

interface UserProfile {
  realName?: string;
  phone?: string;
  role?: string;
  [key: string]: any;
}

// 상태 점 깜빡임 애니메이션
const PAGE_CSS = `
@keyframes tlPulse { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
.tl-pulse { animation: tlPulse 2s ease-in-out infinite; }
`;

const MONO = "font-['ui-monospace','SFMono-Regular','Menlo','Consolas',monospace]";

export default function MyPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [teams, setTeams] = useState<MyTeam[] | null>(null);
  const [teamsError, setTeamsError] = useState<string>('');
  const [entries, setEntries] = useState<MyEntrySummary[] | null>(null);
  const [entriesError, setEntriesError] = useState<string>('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        // ① 세션에서 JWT 토큰 추출 (Swagger 테스트용 토큰 복사 목적)
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.access_token) {
          setToken(session.access_token);
        }

        // ② apiFetch를 통해 백엔드 GET /api/me 호출 (이름, 전화번호, 역할 수신)
        const data = await apiFetch<UserProfile>('/api/me');
        setProfile(data);
      } catch (err: any) {
        setErrorMsg(err.message || '내 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // 내가 들어가 있는 팀 목록 (GET /api/teams/me)
  useEffect(() => {
    apiFetch<MyTeam[]>('/api/teams/me')
      .then(setTeams)
      .catch(() => setTeamsError('내 팀 목록을 불러오지 못했습니다.'));
  }, []);

  // 내가 응모한 공연 목록 (GET /api/entries/me)
  useEffect(() => {
    apiFetch<MyEntrySummary[]>('/api/entries/me')
      .then(setEntries)
      .catch(() => setEntriesError('내 응모 내역을 불러오지 못했습니다.'));
  }, []);

  // 1주차 전용: 백엔드 Swagger 테스트용 토큰 복사
  const handleCopyToken = async () => {
    if (!token) {
      alert('복사할 세션 토큰이 없습니다.');
      return;
    }

    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('토큰 복사에 실패했습니다.');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const infoRows: [string, string, boolean][] = [
    ['이름 (실명)', profile?.realName || '-', false],
    ['휴대폰 번호', profile?.phone || '-', true],
    ['역할 (Role)', profile?.role || 'USER', false],
  ];

  return (
    <div className="[&_*]:box-border leading-[1.5] min-h-screen bg-[#fff] text-[#222] select-none font-['Pretendard','Noto_Sans_KR','Apple_SD_Gothic_Neo','Malgun_Gothic',sans-serif]">
      <style>{PAGE_CSS}</style>

      {/* ───── 상단 유틸 바 ───── */}
      <div className="bg-[#f4f4f4]">
        <div className="mx-auto flex h-[30px] max-w-[480px] items-center justify-between px-[16px] text-[11px] text-[#555]">
          <Link href="/" className="no-underline flex items-center gap-[2px] text-[11px] text-[#555] hover:text-[#111]">
            <ChevronLeft className="h-[14px] w-[14px]" /> 메인으로
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="[font-family:inherit] flex items-center gap-[4px] border-0 bg-transparent p-[0px] text-[11px] text-[#555] hover:text-[#111] cursor-pointer"
          >
            <LogOut className="h-[13px] w-[13px]" /> 로그아웃
          </button>
        </div>
      </div>

      {/* ───── 로고 헤더 ───── */}
      <header className="border-b border-[#222]">
        <div className="mx-auto flex h-[60px] max-w-[480px] items-center px-[16px]">
          <div className="flex items-center gap-[10px]">
            <span className="text-[26px] leading-none tracking-[-0.025em] text-[#111]">
              Fair<span className="font-[900]">Draw</span>
            </span>
            <span className="text-[16px] font-[700] leading-none text-[#111]">마이페이지</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[480px] px-[16px] pb-[48px] pt-[28px]">
        {/* ───── 프로필 ───── */}
        <section className="flex items-center gap-[14px] border-b border-[#222] pb-[20px]">
          <span className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[#eceef2] text-[#8A93A6]">
            <User className="h-[28px] w-[28px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-[8px]">
              <h1 className="m-[0px] truncate text-[22px] font-[700] leading-[1.3] text-[#111]">
                {profile?.realName || (loading ? '불러오는 중...' : '미등록')}
              </h1>
              <span className="shrink-0 rounded-full border border-[#2D8FD5] px-[10px] py-[1px] text-[11px] font-[600] text-[#2D8FD5]">
                {profile?.role || 'USER'}
              </span>
            </div>
            {!loading && profile && !profile.realName ? (
              <p className="m-[0px] mt-[4px] text-[12px] text-[#777]">
                실명이 아직 없어 응모할 수 없습니다.{' '}
                <Link
                  href="/verify-phone?step=name&next=/me"
                  className="font-[700] text-[#2D8FD5] underline"
                >
                  실명 등록하기
                </Link>
              </p>
            ) : (
              <p className="m-[0px] mt-[4px] text-[12px] text-[#777]">본인확인 및 계정 정보가 연동되었습니다.</p>
            )}
          </div>
        </section>

        {/* ───── 내 정보 ───── */}
        {loading ? (
          <div className="py-[48px] text-center text-[13px] text-[#888]">
            백엔드 서버에서 내 정보를 조회하고 있습니다...
          </div>
        ) : errorMsg ? (
          <div className="mt-[20px] flex flex-col items-center border border-[#F3C6C2] bg-[#FDF3F2] px-[16px] py-[28px] text-center">
            <AlertCircle className="h-[32px] w-[32px] text-[#E5372B]" />
            <p className="m-[0px] mt-[10px] text-[13px] font-[700] text-[#D3342A]">{errorMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="[font-family:inherit] mt-[14px] h-[36px] rounded-[3px] border border-[#222] bg-[#fff] px-[20px] text-[12px] font-[700] text-[#222] hover:bg-[#f6f6f6] cursor-pointer"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <dl className="m-[0px]">
            {infoRows.map(([k, v, mono]) => (
              <div key={k} className="flex items-center justify-between border-b border-[#eee] py-[14px] text-[13px]">
                <dt className="text-[#777]">{k}</dt>
                <dd className={`m-[0px] font-[700] tabular-nums text-[#222] ${mono ? MONO : ''}`}>{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* 내 응모 */}
        <section className="mt-[32px]">
          <div className="border-b border-[#222] pb-[10px]">
            <h2 className="m-[0px] flex items-center gap-[6px] text-[14px] font-[700] text-[#111]">
              <ClipboardList className="h-[16px] w-[16px] text-[#3B73E8]" /> 내 응모
            </h2>
          </div>

          {entriesError ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#D3342A]">{entriesError}</p>
          ) : entries === null ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#888]">불러오는 중...</p>
          ) : entries.length === 0 ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#888]">아직 응모한 공연이 없습니다.</p>
          ) : (
            <ul className="m-[0px] list-none p-[0px]">
              {entries.map((en) => (
                <li key={en.entryId}>
                  <Link
                    href={
                      RESULT_READY.includes(en.eventStatus)
                        ? `/events/${en.eventId}/result`
                        : `/events/${en.eventId}/me`
                    }
                    className="no-underline flex items-center justify-between border-b border-[#eee] py-[14px] text-[#222] hover:bg-[#fafafa]"
                  >
                    <div className="min-w-0">
                      <p className="m-[0px] truncate text-[13px] font-[700]">{en.eventTitle}</p>
                      <p className="m-[0px] mt-[2px] text-[12px] text-[#777]">
                        제비 {en.allocations || `${en.totalBallots}장`} · {en.teamId ? '팀 응모' : '개인 응모'} · 공연{' '}
                        {formatKst(en.startsAt)}
                      </p>
                      <p className="m-[0px] mt-[2px] text-[12px] font-[700] text-[#3B73E8]">
                        {ENTRY_STATUS_LABEL[en.eventStatus] ?? en.eventStatus}
                      </p>
                    </div>
                    <ChevronRight className="h-[16px] w-[16px] shrink-0 text-[#999]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 내 티켓 */}
        <section className="mt-[32px]">
          <div className="border-b border-[#222] pb-[10px]">
            <h2 className="m-[0px] flex items-center gap-[6px] text-[14px] font-[700] text-[#111]">
              <Ticket className="h-[16px] w-[16px] text-[#3B73E8]" /> 내 티켓
            </h2>
          </div>
          <Link
            href="/ticket"
            className="no-underline flex items-center justify-between border-b border-[#eee] py-[14px] text-[13px] text-[#222] hover:bg-[#fafafa]"
          >
            <span className="font-[700]">모바일 티켓(QR) 보기</span>
            <ChevronRight className="h-[16px] w-[16px] text-[#999]" />
          </Link>
        </section>

        {/* 내 팀 */}
        <section className="mt-[32px]">
          <div className="flex items-center justify-between border-b border-[#222] pb-[10px]">
            <h2 className="m-[0px] flex items-center gap-[6px] text-[14px] font-[700] text-[#111]">
              <Users className="h-[16px] w-[16px] text-[#3B73E8]" /> 내 팀
            </h2>
            <Link href="/teams/join" className="no-underline text-[11px] font-[700] text-[#3B73E8] hover:underline">
              초대 코드로 합류
            </Link>
          </div>

          {teamsError ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#D3342A]">{teamsError}</p>
          ) : teams === null ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#888]">불러오는 중...</p>
          ) : teams.length === 0 ? (
            <p className="m-[0px] py-[20px] text-center text-[12px] text-[#888]">아직 들어간 팀이 없습니다.</p>
          ) : (
            <ul className="m-[0px] list-none p-[0px]">
              {teams.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/teams/${t.id}`}
                    className="no-underline flex items-center justify-between border-b border-[#eee] py-[14px] text-[#222] hover:bg-[#fafafa]"
                  >
                    <div className="min-w-0">
                      <p className="m-[0px] truncate text-[13px] font-[700]">{t.eventTitle}</p>
                      <p className="m-[0px] mt-[2px] text-[12px] text-[#777]">
                        {t.sectionName ?? '구역 미정'} · {t.memberCount}/{t.maxSize}명 · {t.leader ? '팀장' : '팀원'}
                      </p>
                    </div>
                    <ChevronRight className="h-[16px] w-[16px] shrink-0 text-[#999]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ───── 1주차 개발용 토큰 ───── */}
        <section className="mt-[32px]">
          <div className="flex items-center justify-between border-b border-[#222] pb-[10px]">
            <h2 className="m-[0px] flex items-center gap-[6px] text-[14px] font-[700] text-[#111]">
              <Shield className="h-[16px] w-[16px] text-[#3B73E8]" /> 1주차 개발용 Bearer 토큰
            </h2>
            <button
              type="button"
              onClick={handleCopyToken}
              className="[font-family:inherit] flex h-[28px] items-center gap-[4px] rounded-[3px] border border-[#222] bg-[#fff] px-[10px] text-[11px] font-[700] text-[#222] transition hover:bg-[#f6f6f6] active:scale-95 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-[14px] w-[14px] stroke-[3] text-[#1E9E63]" />
                  <span className="text-[#14724A]">복사 완료</span>
                </>
              ) : (
                <>
                  <Copy className="h-[14px] w-[14px]" />
                  <span>내 토큰 복사</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-[12px] border border-dashed border-[#ccc] bg-[#f5f5f5] px-[14px] py-[12px]">
            <p className="m-[0px] text-[12px] leading-[1.625] text-[#666]">
              - 백엔드 담당자가 Swagger UI 상단{' '}
              <code className={`rounded-[2px] bg-[#e8e8e8] px-[4px] py-[1px] text-[11px] font-[600] text-[#333] ${MONO}`}>
                Authorize
              </code>{' '}
              버튼에 붙여넣어 API를 테스트할 수 있는 현재 세션 토큰입니다.
            </p>
          </div>
        </section>
      </main>

      {/* ───── 하단 연결 상태 푸터 ───── */}
      <footer className="border-t border-[#e5e5e5]">
        <div className="mx-auto flex max-w-[480px] items-center justify-center gap-[8px] px-[16px] py-[14px] text-[11px] font-[500] text-[#1E9E63]">
          <span className="tl-pulse h-[8px] w-[8px] rounded-full bg-[#1E9E63]" />
          <span>화면 ➔ Supabase ➔ 백엔드 세 구간 연결 완료</span>
        </div>
      </footer>
    </div>
  );
}