import React from 'react';
import { Home, LayoutGrid, MessageSquare, PlusCircle, User } from 'lucide-react';
import { AppScreen } from '../types/market';

interface BottomNavProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  unreadChatCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  onNavigate,
  unreadChatCount = 0,
}) => {
  const tabs: { id: AppScreen; label: string; icon: React.ReactNode; match: AppScreen[] }[] = [
    {
      id: 'home',
      label: '홈',
      icon: <Home className="h-[22px] w-[22px]" />,
      match: ['home', 'detail'],
    },
    {
      id: 'categories',
      label: '카테고리',
      icon: <LayoutGrid className="h-[22px] w-[22px]" />,
      match: ['categories'],
    },
    {
      id: 'register',
      label: '등록',
      icon: <PlusCircle className="h-[22px] w-[22px]" />,
      match: ['register'],
    },
    {
      id: 'chat_list',
      label: '채팅',
      icon: <MessageSquare className="h-[22px] w-[22px]" />,
      match: ['chat_list', 'chat_room'],
    },
    {
      id: 'profile',
      label: '마이',
      icon: <User className="h-[22px] w-[22px]" />,
      match: ['profile'],
    },
  ];

  return (
    <nav
      aria-label="메인 하단 탭"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-4xl grid-cols-5 items-center">
        {tabs.map((tab) => {
          const isActive = tab.match.includes(activeScreen);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-[#4F46E5]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="relative">
                {tab.icon}
                {tab.id === 'chat_list' && unreadChatCount > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C83716] px-1 text-[10px] font-bold text-white">
                    {unreadChatCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] tracking-tight whitespace-nowrap ${
                  isActive ? 'font-bold text-[#4F46E5]' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
