import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { NotificationItem } from '../types/market';
import { formatRelativeTime } from '../lib/seedData';

interface NotificationsModalProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  notifications,
  onClose,
  onMarkAllRead,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[82vh] w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#4F46E5]" />
            <h3 className="text-base font-bold text-slate-900">캠퍼스 알림</h3>
          </div>
          <div className="flex items-center gap-1">
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
              >
                <CheckCheck className="h-4 w-4" />
                모두 읽음
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="알림 닫기"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-400">
              새로운 알림이 없습니다.
            </div>
          ) : (
            notifications.map((noti) => (
              <div
                key={noti.id}
                className={`px-5 py-4 transition-colors ${
                  noti.is_read ? 'bg-white' : 'bg-[#F5F7FF]'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{noti.title}</span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatRelativeTime(noti.created_at)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{noti.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
