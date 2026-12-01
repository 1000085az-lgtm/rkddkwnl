import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { CategoriesScreen } from './components/CategoriesScreen';
import { ChatRoomScreen } from './components/ChatRoomScreen';
import { HomeFeedScreen } from './components/HomeFeedScreen';
import { ItemDetailScreen } from './components/ItemDetailScreen';
import { NotificationsModal } from './components/NotificationsModal';
import { ProfileScreen } from './components/ProfileScreen';
import { RegisterItemScreen } from './components/RegisterItemScreen';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';
import {
  fetchAllMarketplaceData,
  getSavedCurrentProfileId,
  markAllNotificationsRead,
  setSavedCurrentProfileId,
} from './lib/marketService';
import {
  AppScreen,
  ChatRoom,
  Item,
  NotificationItem,
  PraiseTag,
  Profile,
  Wishlist,
} from './types/market';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('auth');
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [praiseTags, setPraiseTags] = useState<PraiseTag[]>([]);

  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [activeChatRoom, setActiveChatRoom] = useState<ChatRoom | null>(null);

  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isNotiModalOpen, setIsNotiModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async (preferredProfileId?: string | null) => {
    setIsLoading(true);
    try {
      const targetId = preferredProfileId ?? getSavedCurrentProfileId();
      const data = await fetchAllMarketplaceData(targetId);

      setItems(data.items);
      setWishlists(data.wishlists);
      setChatRooms(data.chatRooms);
      setNotifications(data.notifications);
      setPraiseTags(data.praiseTags);

      if (targetId) {
        const found = data.profiles.find((p) => p.id === targetId);
        if (found) {
          setCurrentUser(found);
          setScreen((prev) => (prev === 'auth' ? 'home' : prev));
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAuthenticated = async (profile: Profile) => {
    setCurrentUser(profile);
    setSavedCurrentProfileId(profile.id);
    setScreen('home');
    await loadData(profile.id);
  };

  const handleLogout = () => {
    setSavedCurrentProfileId(null);
    setCurrentUser(null);
    setActiveChatRoom(null);
    setSelectedItem(null);
    setScreen('auth');
  };

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await markAllNotificationsRead(currentUser.id);
  };

  const handleWishlistUpdated = (
    itemId: string,
    isWishlisted: boolean,
    nextCount: number
  ) => {
    if (!currentUser) return;
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, wishlist_count: nextCount } : it))
    );
    setSelectedItem((prev) =>
      prev && prev.id === itemId ? { ...prev, wishlist_count: nextCount } : prev
    );
    setWishlists((prev) => {
      if (isWishlisted) {
        return [
          ...prev,
          { id: crypto.randomUUID(), user_id: currentUser.id, item_id: itemId },
        ];
      }
      return prev.filter(
        (w) => !(w.user_id === currentUser.id && w.item_id === itemId)
      );
    });
  };

  const handleOpenChatRoom = (room: ChatRoom) => {
    setChatRooms((prev) => {
      const exists = prev.some((r) => r.id === room.id);
      return exists
        ? prev.map((r) => (r.id === room.id ? { ...r, ...room } : r))
        : [room, ...prev];
    });
    setActiveChatRoom(room);
    setScreen('chat_room');
  };

  const handleRoomUpdated = (roomId: string, updates: Partial<ChatRoom>) => {
    setChatRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, ...updates } : r))
    );
    setActiveChatRoom((prev) =>
      prev && prev.id === roomId ? { ...prev, ...updates } : prev
    );
  };

  const handleItemReserved = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, status: 'RESERVED' } : it))
    );
    setSelectedItem((prev) =>
      prev && prev.id === itemId ? { ...prev, status: 'RESERVED' } : prev
    );
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.is_read).length;

  const isSelectedItemWishlisted = Boolean(
    currentUser &&
      selectedItem &&
      wishlists.some(
        (w) => w.user_id === currentUser.id && w.item_id === selectedItem.id
      )
  );

  if (isLoading && !currentUser && screen === 'auth') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FC]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-[#EEF2FF] border-t-[#4F46E5]" />
          <p className="text-sm font-bold text-slate-600">인하공전 마켓 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      {screen === 'auth' || !currentUser ? (
        <AuthScreen
          onAuthenticated={(profile) => void handleAuthenticated(profile)}
          onOpenSupabaseConfig={() => setIsConfigModalOpen(true)}
        />
      ) : (
        <>
          {screen === 'home' && (
            <HomeFeedScreen
              items={items}
              currentUser={currentUser}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              departmentFilter={departmentFilter}
              onClearDepartmentFilter={() => setDepartmentFilter(null)}
              unreadNotificationsCount={unreadNotificationsCount}
              onOpenNotifications={() => setIsNotiModalOpen(true)}
              onOpenSupabaseConfig={() => setIsConfigModalOpen(true)}
              onSelectItem={(item) => {
                setSelectedItem(item);
                setScreen('detail');
              }}
              onOpenRegister={() => setScreen('register')}
            />
          )}

          {screen === 'categories' && (
            <CategoriesScreen
              items={items}
              onPickCategory={(cat) => {
                setSelectedCategory(cat);
                setDepartmentFilter(null);
                setScreen('home');
              }}
              onPickDepartment={(dept) => {
                setDepartmentFilter(dept);
                setSelectedCategory('전체');
                setScreen('home');
              }}
            />
          )}

          {screen === 'register' && (
            <RegisterItemScreen
              currentUser={currentUser}
              onClose={() => setScreen('home')}
              onCreated={(newItem) => {
                setItems((prev) => [newItem, ...prev]);
                setSelectedCategory('전체');
                setDepartmentFilter(null);
                setScreen('home');
              }}
            />
          )}

          {screen === 'detail' && selectedItem && (
            <ItemDetailScreen
              item={selectedItem}
              currentUser={currentUser}
              isWishlisted={isSelectedItemWishlisted}
              onBack={() => setScreen('home')}
              onWishlistUpdated={handleWishlistUpdated}
              onOpenChatRoom={handleOpenChatRoom}
              onItemReserved={handleItemReserved}
            />
          )}

          {(screen === 'chat_list' || screen === 'chat_room') && (
            <ChatRoomScreen
              currentUser={currentUser}
              chatRooms={chatRooms}
              activeRoom={screen === 'chat_room' ? activeChatRoom : null}
              onSelectRoom={(room) => {
                setActiveChatRoom(room);
                setScreen('chat_room');
              }}
              onBackFromRoom={() => {
                setActiveChatRoom(null);
                setScreen('chat_list');
              }}
              onRoomUpdated={handleRoomUpdated}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              currentUser={currentUser}
              items={items}
              wishlists={wishlists}
              chatRooms={chatRooms}
              praiseTags={praiseTags}
              onPraiseTagsUpdated={setPraiseTags}
              onProfileUpdated={(updated) => setCurrentUser(updated)}
              onSelectItem={(item) => {
                setSelectedItem(item);
                setScreen('detail');
              }}
              onFilterDepartment={(dept) => {
                setDepartmentFilter(dept);
                setSelectedCategory('전체');
                setScreen('home');
              }}
              onOpenSupabaseConfig={() => setIsConfigModalOpen(true)}
              onLogout={handleLogout}
            />
          )}

          {(screen === 'home' ||
            screen === 'categories' ||
            screen === 'chat_list' ||
            screen === 'profile') && (
            <BottomNav
              activeScreen={screen}
              onNavigate={(target) => {
                if (target === 'chat_list') {
                  setActiveChatRoom(null);
                }
                setScreen(target);
              }}
              unreadChatCount={chatRooms.length}
            />
          )}
        </>
      )}

      <SupabaseConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onConfigUpdated={() => void loadData(currentUser?.id)}
      />

      <NotificationsModal
        isOpen={isNotiModalOpen}
        notifications={notifications}
        onClose={() => setIsNotiModalOpen(false)}
        onMarkAllRead={() => void handleMarkAllRead()}
      />
    </div>
  );
}
