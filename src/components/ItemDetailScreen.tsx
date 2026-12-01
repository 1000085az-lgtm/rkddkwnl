import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Share2,
  Shield,
} from 'lucide-react';
import {
  findOrCreateChatRoom,
  incrementItemViewCount,
  reserveItemSafely,
  toggleWishlistItem,
} from '../lib/marketService';
import { SAFE_ZONES, formatPriceKRW, formatRelativeTime } from '../lib/seedData';
import { ChatRoom, Item, Profile } from '../types/market';
import { ItemThumbnail } from './ItemThumbnail';

interface ItemDetailScreenProps {
  item: Item;
  currentUser: Profile;
  isWishlisted: boolean;
  onBack: () => void;
  onWishlistUpdated: (itemId: string, isWishlisted: boolean, nextCount: number) => void;
  onOpenChatRoom: (room: ChatRoom) => void;
  onItemReserved: (itemId: string) => void;
}

export const ItemDetailScreen: React.FC<ItemDetailScreenProps> = ({
  item,
  currentUser,
  isWishlisted,
  onBack,
  onWishlistUpdated,
  onOpenChatRoom,
  onItemReserved,
}) => {
  const safeZonesList =
    item.safe_zones && item.safe_zones.length > 0 ? item.safe_zones : [...SAFE_ZONES.slice(0, 3)];
  const images = item.image_urls && item.image_urls.length > 0 ? item.image_urls : [];

  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedSafeZone, setSelectedSafeZone] = useState<string>(safeZonesList[0]);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    void incrementItemViewCount(item.id);
  }, [item.id]);

  const seller = item.seller;
  const sellerDisplay = seller
    ? `${seller.nickname} (${seller.department} ${seller.admission_year})`
    : '인증된 인하공전 학우';
  const sellerGpa = seller?.manner_gpa ?? 4.5;
  const sellerGrade = seller?.manner_grade ?? 'A+';
  const gpaPercent = Math.min(100, Math.max(10, Math.round((sellerGpa / 4.5) * 100)));

  const handleToggleWishlist = async () => {
    const res = await toggleWishlistItem(currentUser.id, item.id);
    onWishlistUpdated(item.id, res.isWishlisted, res.wishlistCount);
  };

  const handleShare = async () => {
    const shareText = `[InhaTC Market] ${item.title} - ${formatPriceKRW(
      item.price,
      item.is_free_share
    )}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
      setShareToast(`${shareText} 링크가 복사되었습니다.`);
    } catch {
      setShareToast('공유 링크를 클립보드에 복사했습니다.');
    }
    window.setTimeout(() => setShareToast(null), 2600);
  };

  const handleStartChat = async () => {
    setIsBusy(true);
    try {
      const room = await findOrCreateChatRoom({
        item,
        buyerId: currentUser.id,
      });
      onOpenChatRoom({
        ...room,
        item,
        buyer: currentUser,
        seller: item.seller,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSafeReserve = async () => {
    setIsBusy(true);
    try {
      const room = await reserveItemSafely({
        item,
        buyerId: currentUser.id,
        selectedSafeZone,
      });
      onItemReserved(item.id);
      onOpenChatRoom({
        ...room,
        item: { ...item, status: 'RESERVED' },
        buyer: currentUser,
        seller: item.seller,
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-28">
      {/* Image Slider Header */}
      <div className="relative mx-auto max-w-3xl bg-slate-100">
        <div className="relative aspect-[4/3] max-h-[380px] w-full overflow-hidden">
          <ItemThumbnail
            src={images[slideIdx] ?? null}
            alt={item.title}
            className="h-full w-full"
          />

          {/* Top Floating Controls */}
          <div className="absolute left-0 right-0 top-0 flex items-center justify-between p-4">
            <button
              type="button"
              onClick={onBack}
              aria-label="뒤로가기"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur-sm hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                aria-label="공유하기"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur-sm hover:bg-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label="관심 목록 담기"
                className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm hover:bg-white ${
                  isWishlisted ? 'text-[#4F46E5]' : 'text-slate-800'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isWishlisted ? 'fill-[#4F46E5]' : ''}`} />
              </button>
            </div>
          </div>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSlideIdx((prev) => (prev - 1 + images.length) % images.length)
                }
                aria-label="이전 사진"
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % images.length)}
                aria-label="다음 사진"
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Counter Badge */}
          <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/75 px-2.5 py-1 font-mono-num text-xs font-bold text-white">
            {images.length > 0 ? `${slideIdx + 1}/${images.length}` : '1/1'}
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {shareToast && (
          <div className="rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">
            {shareToast}
          </div>
        )}

        {/* Seller Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-slate-100 text-base font-extrabold text-[#4F46E5]">
              {(seller?.nickname || '인')[0]}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-white ring-2 ring-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-extrabold text-slate-900">
                {sellerDisplay}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-slate-500">매너학점</span>
                <span className="font-mono-num font-bold text-[#4F46E5]">
                  {sellerGpa.toFixed(1)} / 4.5 ({sellerGrade})
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#4F46E5]"
                  style={{ width: `${gpaPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Popular Wishlist Banner */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-[#FEF6DF] px-4 py-3 text-xs font-bold leading-relaxed text-[#92400E]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <span>
            개강 인기 매물! 현재 <span className="font-mono-num">{item.wishlist_count}명</span>의
            학우가 관심 목록에 담았습니다.
          </span>
        </div>

        {/* Item Info */}
        <section className="space-y-2.5 px-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>{item.category}</span>
            <span>·</span>
            <span>{formatRelativeTime(item.created_at)} 등록</span>
            {item.status !== 'AVAILABLE' && (
              <>
                <span>·</span>
                <span className="font-bold text-[#C83716]">
                  {item.status === 'RESERVED' ? '안전예약 진행중' : '거래완료'}
                </span>
              </>
            )}
          </div>
          <h1 className="text-xl font-extrabold leading-snug text-slate-900">{item.title}</h1>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {item.description}
          </p>
        </section>

        {/* Safe Zones Selection */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <h2 className="mb-3 text-sm font-extrabold text-slate-900">
            인하공전 안심 직거래 구역 선택 (CCTV 안심존)
          </h2>

          <div className="space-y-2.5">
            {safeZonesList.map((zone) => {
              const selected = selectedSafeZone === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setSelectedSafeZone(zone)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#4F46E5] bg-[#F5F7FF] shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        selected ? 'text-[#4F46E5]' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`text-sm ${
                        selected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                      }`}
                    >
                      {zone}
                    </span>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      selected ? 'border-[#4F46E5]' : 'border-slate-300'
                    }`}
                  >
                    {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#4F46E5]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3.5 text-xs leading-relaxed text-slate-500">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
            <span>
              지정 구역 거래 시 에스크로 안심 예약금이 적용되어 노쇼가 방지됩니다.
            </span>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md pb-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleWishlist}
              className="flex min-w-[44px] flex-col items-center justify-center border-r border-slate-200 pr-3"
            >
              <Heart
                className={`h-5 w-5 ${
                  isWishlisted ? 'fill-[#C83716] text-[#C83716]' : 'text-slate-400'
                }`}
              />
              <span
                className={`mt-0.5 font-mono-num text-xs font-bold ${
                  isWishlisted ? 'text-[#C83716]' : 'text-slate-500'
                }`}
              >
                {item.wishlist_count}
              </span>
            </button>
            <div className="font-mono-num text-lg font-extrabold text-slate-900">
              {formatPriceKRW(item.price, item.is_free_share)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleStartChat}
              className="h-11 rounded-xl border border-[#4F46E5] bg-white px-4 text-xs font-bold text-[#4F46E5] transition-colors hover:bg-[#EEF2FF] disabled:opacity-50 sm:text-sm"
            >
              1:1 채팅
            </button>
            <button
              type="button"
              disabled={isBusy || item.status === 'SOLD'}
              onClick={handleSafeReserve}
              className="h-11 rounded-xl bg-[#C83716] px-4 text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50 sm:px-5 sm:text-sm"
            >
              {item.status === 'RESERVED' ? '예약 진행중' : '안전예약 결제'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
