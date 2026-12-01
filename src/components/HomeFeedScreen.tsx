import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Database,
  Flame,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { INHA_CATEGORIES, formatPriceKRW, formatRelativeTime } from '../lib/seedData';
import { Item, Profile } from '../types/market';
import { ItemThumbnail } from './ItemThumbnail';

interface HomeFeedScreenProps {
  items: Item[];
  currentUser: Profile;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  departmentFilter: string | null;
  onClearDepartmentFilter: () => void;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  onOpenSupabaseConfig: () => void;
  onSelectItem: (item: Item) => void;
  onOpenRegister: () => void;
}

const CAMPUS_ZONES = ['인하공전 캠퍼스', '7호관 주변', '학생회관', '도서관 앞', '종합관'];

export const HomeFeedScreen: React.FC<HomeFeedScreenProps> = ({
  items,
  selectedCategory,
  onSelectCategory,
  departmentFilter,
  onClearDepartmentFilter,
  unreadNotificationsCount,
  onOpenNotifications,
  onOpenSupabaseConfig,
  onSelectItem,
  onOpenRegister,
}) => {
  const [campusZone, setCampusZone] = useState(CAMPUS_ZONES[0]);
  const [isCampusMenuOpen, setIsCampusMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== '전체' && item.category !== selectedCategory) {
        return false;
      }
      if (departmentFilter) {
        const deptBase = departmentFilter.replace(/과$/, '');
        const matchSellerDept = item.seller?.department?.includes(deptBase);
        const matchTitle = item.title.includes(deptBase);
        const matchDesc = item.description.includes(deptBase);
        if (!matchSellerDept && !matchTitle && !matchDesc) return false;
      }
      if (campusZone !== '인하공전 캠퍼스') {
        const zoneKey = campusZone.replace(' 주변', '').replace(' 앞', '');
        const matchLoc = item.preferred_locations.some((loc) => loc.includes(zoneKey));
        const matchSafe = item.safe_zones.some((z) => z.includes(zoneKey));
        if (!matchLoc && !matchSafe) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hitTitle = item.title.toLowerCase().includes(q);
        const hitDesc = item.description.toLowerCase().includes(q);
        const hitDept = (item.seller?.department || '').toLowerCase().includes(q);
        if (!hitTitle && !hitDesc && !hitDept) return false;
      }
      return true;
    });
  }, [items, selectedCategory, departmentFilter, campusZone, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-24">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCampusMenuOpen((prev) => !prev)}
              className="flex min-h-[44px] items-center gap-1.5 text-[17px] font-extrabold tracking-tight text-slate-900"
            >
              <span>{campusZone}</span>
              <ChevronDown className="h-4 w-4 text-slate-600" />
            </button>

            {isCampusMenuOpen && (
              <div className="absolute left-0 top-12 z-40 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
                {CAMPUS_ZONES.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => {
                      setCampusZone(zone);
                      setIsCampusMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm ${
                      campusZone === zone
                        ? 'bg-[#EEF2FF] font-bold text-[#4F46E5]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{zone}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setIsCampusMenuOpen(false);
                    onOpenSupabaseConfig();
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Database className="h-3.5 w-3.5 text-[#4F46E5]" />
                  Supabase 연동 설정
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen((prev) => !prev);
                if (isSearchOpen) setSearchQuery('');
              }}
              aria-label="검색"
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100"
            >
              {isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="알림"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100"
            >
              <Bell className="h-5 w-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C83716]" />
              )}
            </button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="mx-auto max-w-4xl border-t border-slate-100 px-4 py-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 focus-within:border-[#4F46E5] focus-within:bg-white">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="전공서적, 실습복, 학과명(예: 항공운항과) 검색..."
                className="w-full bg-transparent text-sm text-slate-900 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-700"
                >
                  지우기
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 pt-3.5">
        {/* Real-time Campus Banner */}
        <div className="flex items-center gap-2 rounded-2xl border border-[#FDE2DC] bg-[#FFF4F1] px-4 py-3 text-xs font-bold text-[#C83716] sm:text-sm">
          <Flame className="h-4 w-4 shrink-0 fill-[#C83716] text-[#C83716]" />
          <span className="truncate">
            실시간: 오늘 항공운항과 실습복 등 47건 직거래 완료!
          </span>
        </div>

        {/* Category Chips */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {INHA_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`h-9 shrink-0 rounded-full px-4 text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/20'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Optional Department Filter Indicator */}
        {departmentFilter && (
          <div className="flex items-center justify-between rounded-xl bg-[#EEF2FF] px-3.5 py-2 text-xs font-semibold text-[#4F46E5]">
            <span>{departmentFilter} 전공장터 모아보기 적용 중</span>
            <button
              type="button"
              onClick={onClearDepartmentFilter}
              className="flex items-center gap-1 font-bold hover:underline"
            >
              전체 보기 <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Item Feed List / Responsive Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white py-16 text-center">
            <p className="mb-2 text-sm font-bold text-slate-700">
              조건에 맞는 캠퍼스 매물이 없습니다.
            </p>
            <p className="mb-4 text-xs text-slate-400">
              다른 카테고리나 검색어로 다시 찾아보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('전체');
                setCampusZone('인하공전 캠퍼스');
                setSearchQuery('');
                onClearDepartmentFilter();
              }}
              className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white"
            >
              전체 매물 보기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredItems.map((item) => {
              const primaryLocation =
                item.preferred_locations[0] || item.safe_zones[0] || '인하공전 캠퍼스';
              const isHot = item.view_count >= 4;
              const sellerGpa = item.seller?.manner_gpa
                ? `매너학점 ${item.seller.manner_grade || 'A+'} (${item.seller.manner_gpa.toFixed(1)})`
                : '인증 학우';
              const showGpaHighlight = item.seller && item.seller.manner_gpa >= 4.3 && item.view_count >= 4;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="flex w-full items-stretch gap-3.5 rounded-3xl border border-slate-200/75 bg-white p-3.5 text-left transition-all hover:border-indigo-200 hover:shadow-md active:scale-[0.99]"
                >
                  {/* Thumbnail */}
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
                    <ItemThumbnail
                      src={item.image_urls[0]}
                      alt={item.title}
                      className="h-full w-full"
                    />
                    {isHot && item.status === 'AVAILABLE' && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#C83716] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <Flame className="h-2.5 w-2.5 fill-white" />
                        {item.view_count}명 조회 중
                      </span>
                    )}
                    {item.status !== 'AVAILABLE' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55 text-xs font-extrabold text-white">
                        {item.status === 'RESERVED' ? '예약중' : '거래완료'}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {primaryLocation} · {formatRelativeTime(item.created_at)}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-mono-num text-[15px] font-extrabold ${
                            item.is_free_share ? 'text-[#4F46E5]' : 'text-slate-900'
                          }`}
                        >
                          {formatPriceKRW(item.price, item.is_free_share)}
                        </span>
                        {item.status === 'RESERVED' && (
                          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            예약중
                          </span>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold ${
                          showGpaHighlight
                            ? 'bg-[#EEF2FF] text-[#4F46E5]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {showGpaHighlight ? sellerGpa : '인증 학우'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating + 등록 CTA */}
      <button
        type="button"
        onClick={onOpenRegister}
        className="fixed bottom-20 right-4 z-30 flex h-12 items-center gap-1.5 rounded-full bg-[#C83716] px-5 text-sm font-bold text-white shadow-lg shadow-[#C83716]/30 transition-transform hover:bg-[#b02f12] active:scale-95 sm:right-8"
      >
        <Plus className="h-5 w-5" />
        <span>등록</span>
      </button>
    </div>
  );
};
