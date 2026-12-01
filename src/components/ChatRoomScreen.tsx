import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  ChevronLeft,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  MoreVertical,
  Plus,
  Send,
  Shield,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  confirmRendezvousSchedule,
  fetchChatMessages,
  sendChatMessage,
  uploadImageToStorage,
} from '../lib/marketService';
import { SAFE_ZONES, formatPriceKRW, formatRelativeTime } from '../lib/seedData';
import { ChatMessage, ChatRoom, Profile } from '../types/market';
import { CameraCaptureModal } from './CameraCaptureModal';
import { ItemThumbnail } from './ItemThumbnail';

interface ChatRoomScreenProps {
  currentUser: Profile;
  chatRooms: ChatRoom[];
  activeRoom: ChatRoom | null;
  onSelectRoom: (room: ChatRoom) => void;
  onBackFromRoom: () => void;
  onRoomUpdated: (roomId: string, updates: Partial<ChatRoom>) => void;
}

const MATCH_CANDIDATES = [
  {
    slot: '내일(목) 3교시 공강 시간(12:30 ~ 13:15)',
    location: '7호관 1층 중앙로비 (CCTV 안심존)',
  },
  {
    slot: '수요일 4교시 공강 시간(12:00 ~ 14:00)',
    location: '학생회관 1층 편의점 앞 (CCTV 안심존)',
  },
  {
    slot: '목요일 오후 공강 시간(15:00 ~ 17:00)',
    location: '도서관 앞 벤치 구역 (CCTV 안심존)',
  },
];

export const ChatRoomScreen: React.FC<ChatRoomScreenProps> = ({
  currentUser,
  chatRooms,
  activeRoom,
  onSelectRoom,
  onBackFromRoom,
  onRoomUpdated,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [matchIndex, setMatchIndex] = useState(0);
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!activeRoom) return;
    let cancelled = false;
    void fetchChatMessages(activeRoom.id).then((msgs) => {
      if (!cancelled) setMessages(msgs);
    });
    return () => {
      cancelled = true;
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Chat Room List View when no specific room is active
  if (!activeRoom) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] pb-24">
        <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
            <h1 className="text-base font-extrabold text-slate-900">1:1 캠퍼스 채팅</h1>
            <span className="font-mono-num text-xs font-bold text-[#4F46E5]">
              {chatRooms.length}개의 대화
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-3xl divide-y divide-slate-100 px-4 pt-3">
          {chatRooms.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white py-16 text-center">
              <MessageSquare className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">진행 중인 채팅이 없습니다.</p>
              <p className="mt-1 text-xs text-slate-400">
                물품 상세 화면에서 [1:1 채팅]을 눌러 학우와 대화를 시작해보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {chatRooms.map((room) => {
                const partner =
                  room.seller_id === currentUser.id ? room.buyer : room.seller;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onSelectRoom(room)}
                    className="flex w-full items-center gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-4 text-left transition-all hover:border-[#4F46E5]"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
                      <ItemThumbnail
                        src={room.item?.image_urls?.[0]}
                        alt={room.item?.title || '거래 물품'}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-extrabold text-slate-900">
                          {partner
                            ? `${partner.nickname} (${partner.department})`
                            : '인하공전 학우'}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTime(
                            room.last_message?.created_at || room.created_at
                          )}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">
                        {room.item?.title || '캠퍼스 직거래 물품'}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {room.last_message?.content ||
                          (room.is_rendezvous_confirmed
                            ? `약속 확정: ${room.rendezvous_slot}`
                            : '공강 시간 랑데부 스케줄러로 약속을 잡아보세요.')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </main>
      </div>
    );
  }

  const partner =
    activeRoom.seller_id === currentUser.id ? activeRoom.buyer : activeRoom.seller;
  const partnerName = partner
    ? `${partner.nickname} (${partner.department} ${partner.admission_year})`
    : '인하보라 (컴퓨터정보과 23학번)';
  const partnerGpa = partner?.manner_gpa ?? 4.4;
  const partnerGrade = partner?.manner_grade ?? 'A+';

  const currentMatch = {
    slot: activeRoom.rendezvous_slot || MATCH_CANDIDATES[matchIndex].slot,
    location:
      activeRoom.rendezvous_location ||
      activeRoom.item?.safe_zones?.[0] ||
      MATCH_CANDIDATES[matchIndex].location ||
      SAFE_ZONES[0],
  };

  const handleAutoMatch = () => {
    const nextIdx = (matchIndex + 1) % MATCH_CANDIDATES.length;
    setMatchIndex(nextIdx);
    onRoomUpdated(activeRoom.id, {
      rendezvous_slot: MATCH_CANDIDATES[nextIdx].slot,
      rendezvous_location: MATCH_CANDIDATES[nextIdx].location,
      is_rendezvous_confirmed: false,
    });
  };

  const handleConfirmRendezvous = async () => {
    const { roomUpdates, systemMessage } = await confirmRendezvousSchedule({
      roomId: activeRoom.id,
      slot: currentMatch.slot,
      location: currentMatch.location,
      userId: currentUser.id,
    });
    onRoomUpdated(activeRoom.id, roomUpdates);
    setMessages((prev) => [...prev, systemMessage]);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending) return;
    setIsSending(true);
    setInputText('');
    try {
      const msg = await sendChatMessage({
        roomId: activeRoom.id,
        senderId: currentUser.id,
        messageType: 'TEXT',
        content: trimmed,
      });
      setMessages((prev) => [...prev, msg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleUploadChatPhoto = async (file: File) => {
    setUploadError(null);
    setUploadProgress(15);
    try {
      const res = await uploadImageToStorage('chat-images', file, (pct) =>
        setUploadProgress(pct)
      );
      if (res.warningMessage) {
        setUploadError(res.warningMessage);
      }
      const msg = await sendChatMessage({
        roomId: activeRoom.id,
        senderId: currentUser.id,
        messageType: 'IMAGE',
        content: '사진을 보냈습니다.',
        imageUrl: res.publicUrl,
      });
      setMessages((prev) => [...prev, msg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      setUploadError(`채팅 이미지 업로드 실패: ${msg}`);
    } finally {
      window.setTimeout(() => setUploadProgress(null), 400);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FC]">
      {/* Chat Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBackFromRoom}
              aria-label="채팅 목록으로"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-sm font-extrabold text-[#4F46E5]">
              {(partner?.nickname || '인')[0]}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold text-slate-900">
                {partnerName}
              </div>
              <div className="font-mono-num text-[11px] font-bold text-[#4F46E5]">
                매너학점 {partnerGpa.toFixed(1)} ({partnerGrade})
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackFromRoom}
            aria-label="채팅 메뉴"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>

        {/* Item Summary Strip */}
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100">
              <ItemThumbnail
                src={activeRoom.item?.image_urls?.[0]}
                alt={activeRoom.item?.title || '물품'}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-slate-900">
                {activeRoom.item?.title || '대학미적분학 9판'} (
                {formatPriceKRW(
                  activeRoom.item?.price ?? 15000,
                  Boolean(activeRoom.item?.is_free_share)
                )}
                )
              </div>
              <div className="text-[11px] text-slate-500">인하공전 캠퍼스 직거래</div>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#4F46E5]">
            {activeRoom.status === 'RESERVED' ? '예약 진행중' : '거래 가능'}
          </span>
        </div>
      </header>

      {/* Scrollable Chat Body */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 pb-28 pt-4">
        {/* Free-Slot Rendezvous Scheduler Card */}
        <section className="rounded-3xl border-2 border-[#4F46E5] bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Calendar className="h-4 w-4 text-[#4F46E5]" />
              <span>공강 시간 랑데부 스케줄러</span>
            </div>
            <button
              type="button"
              onClick={handleAutoMatch}
              className="rounded-lg px-2 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#EEF2FF]"
            >
              자동 매칭
            </button>
          </div>

          <div className="mb-3 rounded-2xl bg-[#F5F7FF] p-3.5">
            <div className="flex items-start gap-2 text-xs font-extrabold text-[#4F46E5] sm:text-sm">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{currentMatch.slot} 일치!</span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
              <span>추천 장소: {currentMatch.location}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirmRendezvous}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-[#C83716] text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.98] sm:text-sm"
          >
            {activeRoom.is_rendezvous_confirmed
              ? '이 시간으로 약속 다시 확정하기'
              : '이 시간으로 약속 확정하기'}
          </button>
        </section>

        {/* Messages */}
        <div className="space-y-3">
          {messages.map((msg) => {
            if (msg.message_type === 'SYSTEM') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto flex max-w-md items-start gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600 shadow-2xs"
                >
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
                  <span>{msg.content}</span>
                </div>
              );
            }

            const isMine = msg.sender_id === currentUser.id;
            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] overflow-hidden rounded-2xl text-sm leading-relaxed ${
                    isMine
                      ? 'rounded-tr-xs bg-[#4F46E5] text-white'
                      : 'rounded-tl-xs border border-slate-200/80 bg-white text-slate-800'
                  }`}
                >
                  {msg.message_type === 'IMAGE' && msg.image_url && (
                    <img
                      src={msg.image_url}
                      alt="전송된 사진"
                      referrerPolicy="no-referrer"
                      className="max-h-60 w-full object-cover"
                    />
                  )}
                  <div className="px-4 py-2.5">{msg.content}</div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {uploadProgress !== null && (
          <div className="rounded-xl bg-white p-3 shadow-xs">
            <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#4F46E5]">
              <span>chat-images 버킷 업로드 중...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-[#4F46E5] transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </main>

      {/* Bottom Message Composer */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur-md pb-safe">
        <form
          onSubmit={handleSendText}
          className="mx-auto flex max-w-3xl items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setIsAttachmentOpen((prev) => !prev)}
            aria-label="사진 첨부"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
          >
            <Plus className="h-5 w-5" />
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="메시지 보내기..."
            className="h-11 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            aria-label="메시지 전송"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-sm transition-transform active:scale-95 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Attachment Sheet */}
      {isAttachmentOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">채팅 사진 보내기</h3>
              <button
                type="button"
                onClick={() => setIsAttachmentOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsAttachmentOpen(false);
                  setIsCameraModalOpen(true);
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-sm font-bold text-white"
              >
                <Camera className="h-4 w-4" />
                웹캠으로 직접 촬영
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAttachmentOpen(false);
                  mobileCameraInputRef.current?.click();
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-slate-800"
              >
                <Upload className="h-4 w-4 text-[#C83716]" />
                모바일 카메라로 촬영
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAttachmentOpen(false);
                  galleryInputRef.current?.click();
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-800"
              >
                <ImageIcon className="h-4 w-4 text-[#4F46E5]" />
                앨범에서 사진 선택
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
          const file = e.target.files?.[0];
          if (file) void handleUploadChatPhoto(file);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadChatPhoto(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        title="채팅 사진 직접 촬영"
        subtitle="물품 실물이나 거래 장소 사진을 바로 보낼 수 있습니다."
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureFile={(file) => void handleUploadChatPhoto(file)}
      />
    </div>
  );
};
