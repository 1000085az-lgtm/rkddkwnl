import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react';
import { createMarketplaceItem, uploadImageToStorage } from '../lib/marketService';
import {
  INHA_CATEGORIES,
  PREFERRED_LOCATIONS,
  SAFE_ZONES,
  recommendCategoryFromTitle,
} from '../lib/seedData';
import { Item, Profile } from '../types/market';
import { CameraCaptureModal } from './CameraCaptureModal';

interface RegisterItemScreenProps {
  currentUser: Profile;
  onClose: () => void;
  onCreated: (item: Item) => void;
}

const DRAFT_STORAGE_KEY = 'inhatc_item_draft_v1';

interface ItemDraft {
  title: string;
  category: string;
  isManualCategory: boolean;
  priceText: string;
  isFreeShare: boolean;
  preferredLocations: string[];
  includeFreeSlots: boolean;
  description: string;
  imageUrls: string[];
}

export const RegisterItemScreen: React.FC<RegisterItemScreenProps> = ({
  currentUser,
  onClose,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('전공서적');
  const [isManualCategory, setIsManualCategory] = useState(false);
  const [priceText, setPriceText] = useState('');
  const [isFreeShare, setIsFreeShare] = useState(false);
  const [preferredLocations, setPreferredLocations] = useState<string[]>([
    '종합관 앞',
    '학생회관',
  ]);
  const [includeFreeSlots, setIncludeFreeSlots] = useState(true);
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryMultiInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved draft on mount if present
  useEffect(() => {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as ItemDraft;
      if (draft.title || draft.description || draft.imageUrls?.length) {
        setTitle(draft.title || '');
        setCategory(draft.category || '전공서적');
        setIsManualCategory(Boolean(draft.isManualCategory));
        setPriceText(draft.priceText || '');
        setIsFreeShare(Boolean(draft.isFreeShare));
        setPreferredLocations(
          Array.isArray(draft.preferredLocations) && draft.preferredLocations.length > 0
            ? draft.preferredLocations
            : ['종합관 앞', '학생회관']
        );
        setIncludeFreeSlots(draft.includeFreeSlots ?? true);
        setDescription(draft.description || '');
        setImageUrls(Array.isArray(draft.imageUrls) ? draft.imageUrls : []);
        setDraftNotice('임시저장된 작성 내용을 불러왔습니다.');
      }
    } catch {
      // ignore invalid draft
    }
  }, []);

  // Auto-recommend category when typing title unless manually overridden
  const recommendedCategory = recommendCategoryFromTitle(title);
  useEffect(() => {
    if (!isManualCategory && title.trim().length > 0) {
      setCategory(recommendedCategory);
    }
  }, [title, isManualCategory, recommendedCategory]);

  const userFreeSlotsText =
    currentUser.free_slots.length > 0
      ? currentUser.free_slots.join(', ')
      : '수 12:00~14:00, 목 15:00~17:00';

  const handleSaveDraft = () => {
    const draft: ItemDraft = {
      title,
      category,
      isManualCategory,
      priceText,
      isFreeShare,
      preferredLocations,
      includeFreeSlots,
      description,
      imageUrls,
    };
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    setDraftNotice('작성 중인 글이 임시저장되었습니다.');
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    const remainingSlots = 10 - imageUrls.length;
    if (remainingSlots <= 0) {
      setUploadError('사진은 최대 10장까지 등록할 수 있습니다.');
      return;
    }

    const targets = list.slice(0, remainingSlots);
    setUploadError(null);
    setUploadProgress(10);

    try {
      const uploaded: string[] = [];
      for (let i = 0; i < targets.length; i += 1) {
        const result = await uploadImageToStorage('item-images', targets[i], (pct) => {
          const overall = Math.round(((i + pct / 100) / targets.length) * 100);
          setUploadProgress(overall);
        });
        uploaded.push(result.publicUrl);
        if (result.warningMessage) {
          setUploadError(result.warningMessage);
        }
      }
      setImageUrls((prev) => [...prev, ...uploaded]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      setUploadError(`사진 업로드 실패: ${msg}`);
    } finally {
      window.setTimeout(() => setUploadProgress(null), 500);
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= imageUrls.length) return;
    setImageUrls((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
  };

  const removeImage = (index: number) => {
    setImageUrls((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleLocation = (loc: string) => {
    setPreferredLocations((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!title.trim()) {
      setSubmitError('글 제목을 입력해주세요.');
      return;
    }
    const numericPrice = Number(priceText.replace(/\D/g, '')) || 0;
    if (!isFreeShare && numericPrice <= 0) {
      setSubmitError('판매 가격을 입력하거나 [학우 무료나눔]을 선택해주세요.');
      return;
    }
    if (!description.trim()) {
      setSubmitError('물품 상태 및 자세한 설명을 입력해주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const finalDescription = includeFreeSlots
        ? `${description.trim()}\n\n[희망 직거래 공강 시간: ${userFreeSlotsText}]`
        : description.trim();

      const mappedSafeZones =
        preferredLocations.length > 0
          ? SAFE_ZONES.filter((_, idx) => idx < 3)
          : [...SAFE_ZONES.slice(0, 3)];

      const { item } = await createMarketplaceItem({
        seller_id: currentUser.id,
        title: title.trim(),
        category,
        price: isFreeShare ? 0 : numericPrice,
        is_free_share: isFreeShare,
        condition_note: '직거래 상태 확인 가능',
        description: finalDescription,
        preferred_locations:
          preferredLocations.length > 0 ? preferredLocations : ['학생회관'],
        safe_zones: mappedSafeZones,
        image_urls: imageUrls,
      });

      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      onCreated({ ...item, seller: currentUser });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '물품 등록 중 오류가 발생했습니다.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryChoices = INHA_CATEGORIES.filter((c) => c !== '전체');

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-28">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="등록 닫기"
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
          <h1 className="text-base font-extrabold text-slate-900">물품 등록하기</h1>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="h-10 rounded-lg px-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            임시저장
          </button>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {draftNotice && (
          <div className="flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            <span>{draftNotice}</span>
            <button type="button" onClick={() => setDraftNotice(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tip Banner */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-[#EEF2FF] px-4 py-3 text-xs leading-relaxed text-[#3730A3]">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
          <span>
            인하공전 학우 <strong className="font-extrabold">91%</strong>가 지난 학기 전공책과
            실습키트를 판매해 교재비를 아끼고 있어요! 편하게 등록하세요.
          </span>
        </div>

        {/* Photo Upload Strip */}
        <div>
          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto py-1">
            <button
              type="button"
              onClick={() => setIsPhotoSheetOpen(true)}
              className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 bg-white text-slate-500 transition-colors hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              <Camera className="h-6 w-6" />
              <span className="font-mono-num text-xs font-bold">
                {imageUrls.length}/10
              </span>
            </button>

            {imageUrls.map((url, idx) => (
              <div
                key={`${url.slice(0, 24)}-${idx}`}
                className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
              >
                <img
                  src={url}
                  alt={`업로드 사진 ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 bg-slate-900/80 py-0.5 text-center text-[10px] font-bold text-white">
                    대표
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  aria-label="사진 삭제"
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
                >
                  <X className="h-3 w-3" />
                </button>
                {imageUrls.length > 1 && (
                  <div className="absolute left-1 top-1 flex gap-0.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImage(idx, -1)}
                        aria-label="왼쪽으로 이동"
                        className="flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                    )}
                    {idx < imageUrls.length - 1 && (
                      <button
                        type="button"
                        onClick={() => moveImage(idx, 1)}
                        aria-label="오른쪽으로 이동"
                        className="flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            사진 추가 ({imageUrls.length}/10) · 첫 번째 사진이 대표 이미지로 표시됩니다
          </p>

          {uploadProgress !== null && (
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#4F46E5]">
                <span>item-images 버킷 업로드 중...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#4F46E5] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {uploadError && (
            <div className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Title, Category, Price Card */}
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-800">글 제목</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: [기계과] 2학년 유체역학 교재 + 기출 족보"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-extrabold text-slate-800">카테고리 선택</label>
              {title.trim().length > 0 && (
                <span className="text-[11px] font-bold text-[#4F46E5]">
                  자동 추천: {recommendedCategory}
                </span>
              )}
            </div>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setIsManualCategory(true);
                }}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 pr-10 text-sm font-bold text-[#4F46E5] outline-none focus:border-[#4F46E5] focus:bg-white"
              >
                {categoryChoices.map((cat) => (
                  <option key={cat} value={cat}>
                    {!isManualCategory && cat === recommendedCategory
                      ? `자동 추천: ${cat}`
                      : cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-800">가격 설정</label>
            <div className="flex items-center gap-3">
              <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#4F46E5] focus-within:bg-white">
                <span className="mr-2 font-mono-num text-sm font-bold text-slate-400">₩</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isFreeShare}
                  value={isFreeShare ? '0' : priceText}
                  onChange={(e) => {
                    const num = e.target.value.replace(/\D/g, '');
                    setPriceText(num ? Number(num).toLocaleString('ko-KR') : '');
                  }}
                  placeholder="판매 가격 입력"
                  className="w-full bg-transparent font-mono-num text-sm font-bold text-slate-900 outline-none disabled:text-slate-400"
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isFreeShare}
                onClick={() => setIsFreeShare((prev) => !prev)}
                className="flex shrink-0 items-center gap-2 py-1"
              >
                <span
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isFreeShare ? 'bg-[#4F46E5]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      isFreeShare ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  학우 무료나눔
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Preferred Locations & Free Slots Card */}
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5">
          <div>
            <label className="mb-2.5 block text-xs font-extrabold text-slate-800">
              선호 거래 장소 (복수 선택)
            </label>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_LOCATIONS.map((loc) => {
                const active = preferredLocations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => toggleLocation(loc)}
                    className={`h-9 rounded-full px-4 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#4F46E5] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
              <div className="text-xs font-semibold leading-snug text-slate-700">
                내 공강 시간 자동 표시 ({userFreeSlotsText})
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeFreeSlots}
              onClick={() => setIncludeFreeSlots((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                includeFreeSlots ? 'bg-[#4F46E5]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  includeFreeSlots ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Description Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <label className="mb-2 block text-xs font-extrabold text-slate-800">자세한 설명</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="물품 상태(밑줄, 사용감 등)를 자세히 적어주세요. 솔직할수록 매너학점이 올라갑니다."
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
          />
        </div>

        {submitError && (
          <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Submit CTA */}
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-100 bg-white/95 p-4 backdrop-blur-md pb-safe">
          <div className="mx-auto max-w-2xl">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-13 w-full items-center justify-center rounded-2xl bg-[#4F46E5] text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? '인하공전 마켓에 등록 중...' : '인하공전 마켓에 등록하기'}
            </button>
          </div>
        </div>
      </form>

      {/* Photo Source Action Sheet */}
      {isPhotoSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">사진 추가 방법 선택</h3>
              <button
                type="button"
                onClick={() => setIsPhotoSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsPhotoSheetOpen(false);
                  setIsCameraModalOpen(true);
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-sm font-bold text-white"
              >
                <Camera className="h-4 w-4" />
                웹캠으로 직접 촬영하기
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPhotoSheetOpen(false);
                  mobileCameraInputRef.current?.click();
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4 text-[#C83716]" />
                모바일 카메라로 바로 찍기
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPhotoSheetOpen(false);
                  galleryMultiInputRef.current?.click();
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-800 hover:bg-slate-100"
              >
                <ImageIcon className="h-4 w-4 text-[#4F46E5]" />
                앨범 / 파일 다중 선택 (최대 10장)
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          if (e.target.files) void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={galleryMultiInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        title="물품 사진 직접 촬영"
        subtitle="물품 상태가 잘 보이도록 밝은 곳에서 촬영해주세요."
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureFile={(file) => void handleUploadFiles([file])}
      />
    </div>
  );
};
