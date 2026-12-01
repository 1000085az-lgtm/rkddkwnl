import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  ChevronRight,
  Database,
  Gift,
  Handshake,
  LogOut,
  MessageCircle,
  Settings,
  X,
} from 'lucide-react';
import { incrementPraiseTagCount, updateProfileDetails } from '../lib/marketService';
import { INHA_DEPARTMENTS, formatPriceKRW } from '../lib/seedData';
import { ChatRoom, Item, PraiseTag, Profile, Wishlist } from '../types/market';
import { ItemThumbnail } from './ItemThumbnail';

interface ProfileScreenProps {
  currentUser: Profile;
  items: Item[];
  wishlists: Wishlist[];
  chatRooms: ChatRoom[];
  praiseTags: PraiseTag[];
  onPraiseTagsUpdated: (tags: PraiseTag[]) => void;
  onProfileUpdated: (profile: Profile) => void;
  onSelectItem: (item: Item) => void;
  onFilterDepartment: (department: string) => void;
  onOpenSupabaseConfig: () => void;
  onLogout: () => void;
}

type ProfileListModalType = 'sales' | 'purchases' | 'wishlists' | null;

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  items,
  wishlists,
  chatRooms,
  praiseTags,
  onPraiseTagsUpdated,
  onProfileUpdated,
  onSelectItem,
  onFilterDepartment,
  onOpenSupabaseConfig,
  onLogout,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [listModal, setListModal] = useState<ProfileListModalType>(null);

  // Settings form state
  const [editNickname, setEditNickname] = useState(currentUser.nickname);
  const [editDept, setEditDept] = useState(currentUser.department);
  const [editYear, setEditYear] = useState(currentUser.admission_year);
  const [editFreeSlots, setEditFreeSlots] = useState(currentUser.free_slots.join(', '));
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const userPraiseTags = useMemo(() => {
    const mine = praiseTags.filter((t) => t.profile_id === currentUser.id);
    return mine.length > 0 ? mine : praiseTags.slice(0, 4);
  }, [praiseTags, currentUser.id]);

  const mySales = useMemo(
    () => items.filter((i) => i.seller_id === currentUser.id),
    [items, currentUser.id]
  );

  const myPurchases = useMemo(() => {
    const buyerRoomItemIds = new Set(
      chatRooms.filter((r) => r.buyer_id === currentUser.id).map((r) => r.item_id)
    );
    return items.filter((i) => buyerRoomItemIds.has(i.id));
  }, [items, chatRooms, currentUser.id]);

  const myWishlists = useMemo(() => {
    const wishIds = new Set(
      wishlists.filter((w) => w.user_id === currentUser.id).map((w) => w.item_id)
    );
    return items.filter((i) => wishIds.has(i.id));
  }, [items, wishlists, currentUser.id]);

  const gpaPct = Math.min(100, Math.max(15, Math.round((currentUser.manner_gpa / 4.5) * 100)));
  const deptShort = currentUser.department.replace(/과$/, '');

  const handlePraiseClick = async (tagId: string) => {
    const updated = await incrementPraiseTagCount(tagId);
    onPraiseTagsUpdated(updated);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const parsedSlots = editFreeSlots
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await updateProfileDetails(currentUser.id, {
        nickname: editNickname.trim() || currentUser.nickname,
        department: editDept,
        admission_year: editYear.trim() || currentUser.admission_year,
        free_slots: parsedSlots.length > 0 ? parsedSlots : ['수 12:00~14:00'],
      });
      if (updated) {
        onProfileUpdated(updated);
      }
      setIsSettingsOpen(false);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const getTagIcon = (index: number) => {
    switch (index % 4) {
      case 0:
        return <Handshake className="h-4 w-4 text-[#4F46E5]" />;
      case 1:
        return <Archive className="h-4 w-4 text-[#4F46E5]" />;
      case 2:
        return <MessageCircle className="h-4 w-4 text-[#4F46E5]" />;
      default:
        return <Gift className="h-4 w-4 text-[#C83716]" />;
    }
  };

  const modalItems =
    listModal === 'sales'
      ? mySales
      : listModal === 'purchases'
      ? myPurchases
      : listModal === 'wishlists'
      ? myWishlists
      : [];

  const modalTitle =
    listModal === 'sales'
      ? '판매 내역'
      : listModal === 'purchases'
      ? '구매 내역'
      : '관심 목록';

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <div className="w-10" />
          <h1 className="text-base font-extrabold text-slate-900">내 프로필</h1>
          <button
            type="button"
            onClick={() => {
              setEditNickname(currentUser.nickname);
              setEditDept(currentUser.department);
              setEditYear(currentUser.admission_year);
              setEditFreeSlots(currentUser.free_slots.join(', '));
              setIsSettingsOpen(true);
            }}
            aria-label="프로필 설정"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {/* Profile Header Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#C83716] p-1 text-xl font-extrabold text-white ring-2 ring-[#C83716]/20">
              <div className="flex h-full w-full items-center justify-center rounded-full border border-white/60">
                {currentUser.nickname[0]}
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-slate-900">
                {currentUser.nickname} ({currentUser.department} {currentUser.admission_year})
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                인하공업전문대학 인증 완료 학우
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {currentUser.is_email_verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#4F46E5]">
                <Check className="h-3.5 w-3.5" />
                @itc.ac.kr 메일 인증
              </span>
            )}
            {currentUser.is_student_card_verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#4F46E5]">
                <Check className="h-3.5 w-3.5" />
                모바일 학생증 인증
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              {currentUser.clean_semesters}학기 연속 클린
            </span>
          </div>
        </section>

        {/* Trust GPA Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-bold text-slate-500">매너학점 (Trust GPA)</div>
              <div className="mt-1 font-mono-num text-3xl font-extrabold text-[#4F46E5]">
                {currentUser.manner_gpa.toFixed(2)}{' '}
                <span className="text-xl text-[#4F46E5]/85">/ 4.5</span>
              </div>
            </div>
            <span className="rounded-xl bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#4F46E5]">
              학점: {currentUser.manner_grade}
            </span>
          </div>

          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#C83716]"
                style={{ width: `${gpaPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono-num text-[11px] font-bold text-slate-400">
              <span>F</span>
              <span>C</span>
              <span>B</span>
              <span>A</span>
              <span className="text-[#C83716]">A+</span>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            상위 <strong className="font-bold text-[#4F46E5]">3%</strong>의 매우 신뢰받는 인하공전
            학우입니다.
          </p>
        </section>

        {/* Praise Tags Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              학우들이 남긴 거래 칭찬 태그
            </h3>
            <span className="text-[11px] text-slate-400">눌러서 공감하기</span>
          </div>

          <div className="space-y-2.5">
            {userPraiseTags.map((tag, idx) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => void handlePraiseClick(tag.id)}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-100 bg-[#F9FAFB] px-4 py-3 text-left transition-colors hover:border-[#4F46E5]/40 hover:bg-[#F5F7FF]"
              >
                <div className="flex items-center gap-2.5">
                  {getTagIcon(idx)}
                  <span className="text-xs font-semibold text-slate-800 sm:text-sm">
                    {tag.tag_label}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-[#4F46E5]">
                  {tag.count}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Navigation Links Card */}
        <section className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          <button
            type="button"
            onClick={() => setListModal('sales')}
            className="flex h-14 w-full items-center justify-between px-5 text-left transition-colors hover:bg-slate-50"
          >
            <span className="text-sm font-bold text-slate-800">
              판매 내역 (<span className="font-mono-num">{mySales.length}</span>)
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setListModal('purchases')}
            className="flex h-14 w-full items-center justify-between px-5 text-left transition-colors hover:bg-slate-50"
          >
            <span className="text-sm font-bold text-slate-800">
              구매 내역 (<span className="font-mono-num">{myPurchases.length}</span>)
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setListModal('wishlists')}
            className="flex h-14 w-full items-center justify-between px-5 text-left transition-colors hover:bg-slate-50"
          >
            <span className="text-sm font-bold text-slate-800">
              관심 목록 (<span className="font-mono-num">{myWishlists.length}</span>)
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onFilterDepartment(currentUser.department)}
            className="flex h-14 w-full items-center justify-between px-5 text-left transition-colors hover:bg-[#F5F7FF]"
          >
            <span className="text-sm font-extrabold text-[#4F46E5]">
              우리 학과({deptShort}) 전공장터 모아보기
            </span>
            <ChevronRight className="h-4 w-4 text-[#4F46E5]" />
          </button>
        </section>
      </main>

      {/* Filtered Item List Modal */}
      {listModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-base font-extrabold text-slate-900">{modalTitle}</h3>
              <button
                type="button"
                onClick={() => setListModal(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[62vh] divide-y divide-slate-100 overflow-y-auto p-4">
              {modalItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  해당 내역이 아직 없습니다.
                </div>
              ) : (
                modalItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setListModal(null);
                      onSelectItem(item);
                    }}
                    className="flex w-full items-center gap-3.5 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
                      <ItemThumbnail
                        src={item.image_urls[0]}
                        alt={item.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-slate-900">
                        {item.title}
                      </div>
                      <div className="mt-1 font-mono-num text-xs font-extrabold text-[#4F46E5]">
                        {formatPriceKRW(item.price, item.is_free_share)}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile & App Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">프로필 및 환경 설정</h3>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">닉네임</label>
                <input
                  type="text"
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">학과</label>
                  <select
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:bg-white"
                  >
                    {INHA_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">학번</label>
                  <input
                    type="text"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    placeholder="21학번"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  내 공강 시간 (쉼표로 구분)
                </label>
                <input
                  type="text"
                  value={editFreeSlots}
                  onChange={(e) => setEditFreeSlots(e.target.value)}
                  placeholder="수 12:00~14:00, 목 15:00~17:00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-[#4F46E5] text-sm font-bold text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                {isSavingProfile ? '저장 중...' : '프로필 변경사항 저장'}
              </button>
            </form>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setIsSettingsOpen(false);
                  onOpenSupabaseConfig();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Database className="h-4 w-4 text-[#4F46E5]" />
                Supabase 연동 URL / Anon Key 설정
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSettingsOpen(false);
                  onLogout();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" />
                인증 화면으로 돌아가기 (계정 전환)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
