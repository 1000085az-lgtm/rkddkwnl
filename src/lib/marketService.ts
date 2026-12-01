import {
  ChatMessage,
  ChatRoom,
  Item,
  ItemStatus,
  NotificationItem,
  PraiseTag,
  Profile,
  Wishlist,
} from '../types/market';
import { createInitialSeedState } from './seedData';
import { getSupabaseClient, getSupabaseRuntimeConfig } from './supabase';

const FALLBACK_STORAGE_KEY = 'inhatc_market_fallback_v1';
const CURRENT_PROFILE_ID_KEY = 'inhatc_current_profile_id';

interface FallbackDatabase {
  profiles: Profile[];
  praiseTags: PraiseTag[];
  items: Item[];
  wishlists: Wishlist[];
  chatRooms: ChatRoom[];
  chatMessages: ChatMessage[];
  notifications: NotificationItem[];
}

export type StorageBucketName = 'item-images' | 'chat-images' | 'student-cards';

export interface UploadImageResult {
  publicUrl: string;
  usedFallback: boolean;
  warningMessage?: string;
}

function loadFallbackDb(): FallbackDatabase {
  if (typeof window === 'undefined') {
    return createInitialSeedState();
  }
  const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as FallbackDatabase;
      if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.profiles)) {
        return parsed;
      }
    } catch {
      // ignore corrupted local cache and reseed
    }
  }
  const seeded = createInitialSeedState();
  window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveFallbackDb(db: FallbackDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors in localStorage
  }
}

export function getSavedCurrentProfileId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(CURRENT_PROFILE_ID_KEY);
}

export function setSavedCurrentProfileId(profileId: string | null): void {
  if (typeof window === 'undefined') return;
  if (profileId) {
    window.localStorage.setItem(CURRENT_PROFILE_ID_KEY, profileId);
  } else {
    window.localStorage.removeItem(CURRENT_PROFILE_ID_KEY);
  }
}

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map(String);
      } catch {
        // fallback split
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeProfile(raw: Record<string, unknown>): Profile {
  return {
    id: String(raw.id),
    student_id: String(raw.student_id ?? ''),
    nickname: String(raw.nickname ?? '인하학우'),
    department: String(raw.department ?? '메카트로닉스과'),
    admission_year: String(raw.admission_year ?? '24학번'),
    email: String(raw.email ?? ''),
    is_email_verified: Boolean(raw.is_email_verified),
    is_student_card_verified: Boolean(raw.is_student_card_verified),
    student_card_url: raw.student_card_url ? String(raw.student_card_url) : null,
    clean_semesters: Number(raw.clean_semesters ?? 1),
    manner_gpa: Number(raw.manner_gpa ?? 4.2),
    manner_grade: String(raw.manner_grade ?? 'A+'),
    free_slots: normalizeStringArray(raw.free_slots),
    created_at: raw.created_at ? String(raw.created_at) : undefined,
  };
}

function normalizeItem(raw: Record<string, unknown>, profileMap?: Map<string, Profile>): Item {
  const sellerId = String(raw.seller_id ?? '');
  return {
    id: String(raw.id),
    seller_id: sellerId,
    title: String(raw.title ?? ''),
    category: String(raw.category ?? '전공서적'),
    price: Number(raw.price ?? 0),
    is_free_share: Boolean(raw.is_free_share),
    condition_note: String(raw.condition_note ?? ''),
    description: String(raw.description ?? ''),
    preferred_locations: normalizeStringArray(raw.preferred_locations),
    safe_zones: normalizeStringArray(raw.safe_zones),
    image_urls: normalizeStringArray(raw.image_urls),
    status: (raw.status as ItemStatus) || 'AVAILABLE',
    view_count: Number(raw.view_count ?? 0),
    wishlist_count: Number(raw.wishlist_count ?? 0),
    created_at: raw.created_at ? String(raw.created_at) : undefined,
    seller: profileMap?.get(sellerId),
  };
}

function fileToCompressedDataUrl(file: File, maxWidth = 1080): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageToStorage(
  bucket: StorageBucketName,
  file: File,
  onProgress?: (pct: number) => void
): Promise<UploadImageResult> {
  onProgress?.(15);
  const client = getSupabaseClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ? ext : 'jpg';
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const path = `${bucket}/${fileName}`;

  if (client) {
    onProgress?.(45);
    const { data, error } = await client.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/jpeg',
    });

    if (!error && data?.path) {
      onProgress?.(90);
      const { data: urlData } = client.storage.from(bucket).getPublicUrl(data.path);
      onProgress?.(100);
      return {
        publicUrl: urlData.publicUrl,
        usedFallback: false,
      };
    }

    // If Supabase Storage failed, provide exact error cause and fallback DataURL
    const reason = error?.message || '스토리지 버킷 접근 권한 또는 네트워크 오류';
    const dataUrl = await fileToCompressedDataUrl(file);
    onProgress?.(100);
    return {
      publicUrl: dataUrl,
      usedFallback: true,
      warningMessage: `Supabase Storage(${bucket}) 업로드 실패: ${reason}. 임시 로컬 이미지로 미리보기를 유지했습니다.`,
    };
  }

  onProgress?.(70);
  const dataUrl = await fileToCompressedDataUrl(file);
  onProgress?.(100);
  return {
    publicUrl: dataUrl,
    usedFallback: true,
    warningMessage: '로컬 Fallback 모드에서 이미지가 저장되었습니다.',
  };
}

export async function testSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  const cfg = getSupabaseRuntimeConfig();
  if (!cfg.isConfigured) {
    return {
      ok: false,
      message: 'SUPABASE_URL 또는 SUPABASE_ANON_KEY가 유효하지 않거나 기본값 상태입니다.',
    };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, message: 'Supabase 클라이언트 초기화 실패' };
  }
  const { error } = await client.from('profiles').select('id').limit(1);
  if (error) {
    return { ok: false, message: `연결 오류: ${error.message}` };
  }
  return { ok: true, message: 'Supabase DB와 정상적으로 연결되었습니다.' };
}

export async function fetchAllMarketplaceData(currentUserId?: string | null): Promise<{
  profiles: Profile[];
  items: Item[];
  wishlists: Wishlist[];
  chatRooms: ChatRoom[];
  notifications: NotificationItem[];
  praiseTags: PraiseTag[];
  usingFallback: boolean;
}> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  if (!client) {
    const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
    const items = db.items.map((item) => ({
      ...item,
      seller: profileMap.get(item.seller_id),
    }));
    return {
      profiles: db.profiles,
      items,
      wishlists: db.wishlists,
      chatRooms: enrichChatRooms(db.chatRooms, items, profileMap, db.chatMessages),
      notifications: currentUserId
        ? db.notifications.filter((n) => n.user_id === currentUserId)
        : db.notifications,
      praiseTags: db.praiseTags,
      usingFallback: true,
    };
  }

  try {
    const [profilesRes, itemsRes, wishlistsRes, roomsRes, messagesRes, notiRes, tagsRes] =
      await Promise.all([
        client.from('profiles').select('*'),
        client.from('items').select('*').order('created_at', { ascending: false }),
        client.from('wishlists').select('*'),
        client.from('chat_rooms').select('*').order('created_at', { ascending: false }),
        client.from('chat_messages').select('*').order('created_at', { ascending: true }),
        currentUserId
          ? client
              .from('notifications')
              .select('*')
              .eq('user_id', currentUserId)
              .order('created_at', { ascending: false })
          : client.from('notifications').select('*').order('created_at', { ascending: false }),
        client.from('praise_tags').select('*').order('count', { ascending: false }),
      ]);

    if (profilesRes.error || itemsRes.error) {
      throw new Error(profilesRes.error?.message || itemsRes.error?.message);
    }

    const remoteProfiles = (profilesRes.data || []).map((r) =>
      normalizeProfile(r as Record<string, unknown>)
    );
    const mergedProfiles =
      remoteProfiles.length > 0 ? mergeById(remoteProfiles, db.profiles) : db.profiles;
    const profileMap = new Map(mergedProfiles.map((p) => [p.id, p]));

    const remoteItems = (itemsRes.data || []).map((r) =>
      normalizeItem(r as Record<string, unknown>, profileMap)
    );
    const mergedItems =
      remoteItems.length > 0
        ? remoteItems
        : db.items.map((it) => ({ ...it, seller: profileMap.get(it.seller_id) }));

    const remoteWishlists = (wishlistsRes.data as Wishlist[] | null) || db.wishlists;
    const remoteRooms = (roomsRes.data as ChatRoom[] | null) || db.chatRooms;
    const remoteMessages = (messagesRes.data as ChatMessage[] | null) || db.chatMessages;
    const remoteNotis = (notiRes.data as NotificationItem[] | null) || db.notifications;
    const remoteTags =
      (tagsRes.data && tagsRes.data.length > 0
        ? (tagsRes.data as PraiseTag[])
        : db.praiseTags) || db.praiseTags;

    return {
      profiles: mergedProfiles,
      items: mergedItems,
      wishlists: remoteWishlists,
      chatRooms: enrichChatRooms(remoteRooms, mergedItems, profileMap, remoteMessages),
      notifications: remoteNotis,
      praiseTags: remoteTags,
      usingFallback: false,
    };
  } catch {
    const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
    const items = db.items.map((item) => ({
      ...item,
      seller: profileMap.get(item.seller_id),
    }));
    return {
      profiles: db.profiles,
      items,
      wishlists: db.wishlists,
      chatRooms: enrichChatRooms(db.chatRooms, items, profileMap, db.chatMessages),
      notifications: currentUserId
        ? db.notifications.filter((n) => n.user_id === currentUserId)
        : db.notifications,
      praiseTags: db.praiseTags,
      usingFallback: true,
    };
  }
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const map = new Map<string, T>();
  secondary.forEach((item) => map.set(item.id, item));
  primary.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function enrichChatRooms(
  rooms: ChatRoom[],
  items: Item[],
  profileMap: Map<string, Profile>,
  messages: ChatMessage[]
): ChatRoom[] {
  const itemMap = new Map(items.map((i) => [i.id, i]));
  return rooms.map((room) => {
    const roomMsgs = messages.filter((m) => m.room_id === room.id);
    return {
      ...room,
      item: itemMap.get(room.item_id),
      buyer: profileMap.get(room.buyer_id),
      seller: profileMap.get(room.seller_id),
      last_message: roomMsgs[roomMsgs.length - 1],
    };
  });
}

export async function authenticateOrCreateProfile(input: {
  student_id: string;
  nickname: string;
  department: string;
  admission_year: string;
  email: string;
  is_email_verified: boolean;
  is_student_card_verified: boolean;
  student_card_url: string | null;
}): Promise<{ profile: Profile; usedFallback: boolean }> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  const existingLocal = db.profiles.find(
    (p) => p.student_id === input.student_id || (input.email && p.email === input.email)
  );

  const targetProfile: Profile = existingLocal
    ? {
        ...existingLocal,
        nickname: input.nickname || existingLocal.nickname,
        department: input.department || existingLocal.department,
        admission_year: input.admission_year || existingLocal.admission_year,
        email: input.email || existingLocal.email,
        is_email_verified: existingLocal.is_email_verified || input.is_email_verified,
        is_student_card_verified:
          existingLocal.is_student_card_verified || input.is_student_card_verified,
        student_card_url: input.student_card_url ?? existingLocal.student_card_url,
      }
    : {
        id: crypto.randomUUID(),
        student_id: input.student_id,
        nickname: input.nickname || '인하피플',
        department: input.department || '메카트로닉스과',
        admission_year: input.admission_year || '24학번',
        email: input.email || `${input.student_id}@itc.ac.kr`,
        is_email_verified: input.is_email_verified,
        is_student_card_verified: input.is_student_card_verified,
        student_card_url: input.student_card_url,
        clean_semesters: 1,
        manner_gpa: 4.3,
        manner_grade: 'A+',
        free_slots: ['수 12:00~14:00', '목 15:00~17:00'],
        created_at: new Date().toISOString(),
      };

  if (client) {
    try {
      const { data: existingRemote } = await client
        .from('profiles')
        .select('*')
        .eq('student_id', input.student_id)
        .maybeSingle();

      const payload = {
        id: existingRemote?.id || targetProfile.id,
        student_id: targetProfile.student_id,
        nickname: targetProfile.nickname,
        department: targetProfile.department,
        admission_year: targetProfile.admission_year,
        email: targetProfile.email,
        is_email_verified: targetProfile.is_email_verified,
        is_student_card_verified: targetProfile.is_student_card_verified,
        student_card_url: targetProfile.student_card_url,
        clean_semesters: existingRemote?.clean_semesters ?? targetProfile.clean_semesters,
        manner_gpa: existingRemote?.manner_gpa ?? targetProfile.manner_gpa,
        manner_grade: existingRemote?.manner_grade ?? targetProfile.manner_grade,
        free_slots: existingRemote?.free_slots ?? targetProfile.free_slots,
      };

      const { data: savedRow, error } = await client
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single();

      if (!error && savedRow) {
        const normalized = normalizeProfile(savedRow as Record<string, unknown>);
        await seedDefaultPraiseTagsForProfile(normalized.id, client);
        setSavedCurrentProfileId(normalized.id);
        updateLocalProfileCache(db, normalized);
        return { profile: normalized, usedFallback: false };
      }
    } catch {
      // fall through to local fallback
    }
  }

  updateLocalProfileCache(db, targetProfile);
  ensureLocalPraiseTags(db, targetProfile.id);
  saveFallbackDb(db);
  setSavedCurrentProfileId(targetProfile.id);
  return { profile: targetProfile, usedFallback: true };
}

function updateLocalProfileCache(db: FallbackDatabase, profile: Profile) {
  const idx = db.profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) {
    db.profiles[idx] = profile;
  } else {
    db.profiles.unshift(profile);
  }
  saveFallbackDb(db);
}

function ensureLocalPraiseTags(db: FallbackDatabase, profileId: string) {
  const hasTags = db.praiseTags.some((t) => t.profile_id === profileId);
  if (!hasTags) {
    const defaults = [
      '약속 시간(공강)을 칼같이 지켜요',
      '물품 상태가 설명과 똑같아요',
      '답장이 빠르고 친절해요',
      '덤이나 족보를 챙겨줬어요',
    ];
    defaults.forEach((label) => {
      db.praiseTags.push({
        id: crypto.randomUUID(),
        profile_id: profileId,
        tag_label: label,
        count: 1,
      });
    });
  }
}

async function seedDefaultPraiseTagsForProfile(
  profileId: string,
  client: NonNullable<ReturnType<typeof getSupabaseClient>>
) {
  const { data } = await client
    .from('praise_tags')
    .select('id')
    .eq('profile_id', profileId)
    .limit(1);
  if (data && data.length > 0) return;
  const labels = [
    '약속 시간(공강)을 칼같이 지켜요',
    '물품 상태가 설명과 똑같아요',
    '답장이 빠르고 친절해요',
    '덤이나 족보를 챙겨줬어요',
  ];
  await client.from('praise_tags').insert(
    labels.map((tag_label) => ({
      id: crypto.randomUUID(),
      profile_id: profileId,
      tag_label,
      count: 1,
    }))
  );
}

export async function updateProfileDetails(
  profileId: string,
  updates: Partial<Profile>
): Promise<Profile | null> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  if (client) {
    try {
      const { data, error } = await client
        .from('profiles')
        .update(updates)
        .eq('id', profileId)
        .select()
        .single();
      if (!error && data) {
        const normalized = normalizeProfile(data as Record<string, unknown>);
        updateLocalProfileCache(db, normalized);
        return normalized;
      }
    } catch {
      // fallback
    }
  }

  const idx = db.profiles.findIndex((p) => p.id === profileId);
  if (idx >= 0) {
    db.profiles[idx] = { ...db.profiles[idx], ...updates };
    saveFallbackDb(db);
    return db.profiles[idx];
  }
  return null;
}

export async function createMarketplaceItem(input: {
  seller_id: string;
  title: string;
  category: string;
  price: number;
  is_free_share: boolean;
  condition_note: string;
  description: string;
  preferred_locations: string[];
  safe_zones: string[];
  image_urls: string[];
}): Promise<{ item: Item; usedFallback: boolean }> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();
  const newItem: Item = {
    id: crypto.randomUUID(),
    seller_id: input.seller_id,
    title: input.title,
    category: input.category,
    price: input.is_free_share ? 0 : input.price,
    is_free_share: input.is_free_share,
    condition_note: input.condition_note || '깨끗한 상태',
    description: input.description,
    preferred_locations: input.preferred_locations,
    safe_zones: input.safe_zones,
    image_urls: input.image_urls,
    status: 'AVAILABLE',
    view_count: 1,
    wishlist_count: 0,
    created_at: new Date().toISOString(),
  };

  if (client) {
    try {
      const { data, error } = await client
        .from('items')
        .insert({
          id: newItem.id,
          seller_id: newItem.seller_id,
          title: newItem.title,
          category: newItem.category,
          price: newItem.price,
          is_free_share: newItem.is_free_share,
          condition_note: newItem.condition_note,
          description: newItem.description,
          preferred_locations: newItem.preferred_locations,
          safe_zones: newItem.safe_zones,
          image_urls: newItem.image_urls,
          status: newItem.status,
          view_count: newItem.view_count,
          wishlist_count: newItem.wishlist_count,
        })
        .select()
        .single();
      if (!error && data) {
        const saved = normalizeItem(data as Record<string, unknown>);
        db.items.unshift(saved);
        saveFallbackDb(db);
        return { item: saved, usedFallback: false };
      }
    } catch {
      // fallback
    }
  }

  db.items.unshift(newItem);
  saveFallbackDb(db);
  return { item: newItem, usedFallback: true };
}

export async function incrementItemViewCount(itemId: string): Promise<void> {
  const db = loadFallbackDb();
  const idx = db.items.findIndex((i) => i.id === itemId);
  const nextCount = (idx >= 0 ? db.items[idx].view_count : 0) + 1;
  if (idx >= 0) {
    db.items[idx].view_count = nextCount;
    saveFallbackDb(db);
  }
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('items').update({ view_count: nextCount }).eq('id', itemId);
    } catch {
      // ignore
    }
  }
}

export async function toggleWishlistItem(
  userId: string,
  itemId: string
): Promise<{ isWishlisted: boolean; wishlistCount: number }> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  const existingLocalIdx = db.wishlists.findIndex(
    (w) => w.user_id === userId && w.item_id === itemId
  );
  const itemIdx = db.items.findIndex((i) => i.id === itemId);
  const currentCount = itemIdx >= 0 ? db.items[itemIdx].wishlist_count : 0;

  let isWishlisted: boolean;
  let nextCount: number;

  if (existingLocalIdx >= 0) {
    db.wishlists.splice(existingLocalIdx, 1);
    isWishlisted = false;
    nextCount = Math.max(0, currentCount - 1);
  } else {
    db.wishlists.push({
      id: crypto.randomUUID(),
      user_id: userId,
      item_id: itemId,
    });
    isWishlisted = true;
    nextCount = currentCount + 1;
  }

  if (itemIdx >= 0) {
    db.items[itemIdx].wishlist_count = nextCount;
  }
  saveFallbackDb(db);

  if (client) {
    try {
      const { data: existingRemote } = await client
        .from('wishlists')
        .select('id')
        .eq('user_id', userId)
        .eq('item_id', itemId)
        .maybeSingle();

      if (existingRemote) {
        await client.from('wishlists').delete().eq('id', existingRemote.id);
      } else {
        await client.from('wishlists').insert({
          id: crypto.randomUUID(),
          user_id: userId,
          item_id: itemId,
        });
      }
      await client.from('items').update({ wishlist_count: nextCount }).eq('id', itemId);
    } catch {
      // already updated locally
    }
  }

  return { isWishlisted, wishlistCount: nextCount };
}

export async function findOrCreateChatRoom(params: {
  item: Item;
  buyerId: string;
}): Promise<ChatRoom> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();
  const sellerId = params.item.seller_id;

  if (client) {
    try {
      const { data: existing } = await client
        .from('chat_rooms')
        .select('*')
        .eq('item_id', params.item.id)
        .eq('buyer_id', params.buyerId)
        .maybeSingle();

      if (existing) {
        return existing as ChatRoom;
      }

      const newRoomPayload = {
        id: crypto.randomUUID(),
        item_id: params.item.id,
        buyer_id: params.buyerId,
        seller_id: sellerId,
        status: params.item.status,
        rendezvous_slot: null,
        rendezvous_location: params.item.safe_zones?.[0] || '7호관 항공실습관 1층 로비',
        is_rendezvous_confirmed: false,
      };
      const { data: inserted, error } = await client
        .from('chat_rooms')
        .insert(newRoomPayload)
        .select()
        .single();
      if (!error && inserted) {
        db.chatRooms.unshift(inserted as ChatRoom);
        saveFallbackDb(db);
        return inserted as ChatRoom;
      }
    } catch {
      // fall through
    }
  }

  const localExisting = db.chatRooms.find(
    (r) => r.item_id === params.item.id && r.buyer_id === params.buyerId
  );
  if (localExisting) return localExisting;

  const newRoom: ChatRoom = {
    id: crypto.randomUUID(),
    item_id: params.item.id,
    buyer_id: params.buyerId,
    seller_id: sellerId,
    status: params.item.status,
    rendezvous_slot: null,
    rendezvous_location: params.item.safe_zones?.[0] || '7호관 항공실습관 1층 로비',
    is_rendezvous_confirmed: false,
    created_at: new Date().toISOString(),
  };
  db.chatRooms.unshift(newRoom);
  saveFallbackDb(db);
  return newRoom;
}

export async function reserveItemSafely(params: {
  item: Item;
  buyerId: string;
  selectedSafeZone: string;
}): Promise<ChatRoom> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  const itemIdx = db.items.findIndex((i) => i.id === params.item.id);
  if (itemIdx >= 0) {
    db.items[itemIdx].status = 'RESERVED';
  }
  saveFallbackDb(db);

  if (client) {
    try {
      await client.from('items').update({ status: 'RESERVED' }).eq('id', params.item.id);
    } catch {
      // ignore
    }
  }

  const room = await findOrCreateChatRoom({
    item: { ...params.item, status: 'RESERVED' },
    buyerId: params.buyerId,
  });

  if (client) {
    try {
      await client
        .from('chat_rooms')
        .update({
          status: 'RESERVED',
          rendezvous_location: params.selectedSafeZone,
        })
        .eq('id', room.id);
    } catch {
      // ignore
    }
  }

  const localRoomIdx = db.chatRooms.findIndex((r) => r.id === room.id);
  if (localRoomIdx >= 0) {
    db.chatRooms[localRoomIdx].status = 'RESERVED';
    db.chatRooms[localRoomIdx].rendezvous_location = params.selectedSafeZone;
    saveFallbackDb(db);
  }

  await sendChatMessage({
    roomId: room.id,
    senderId: null,
    messageType: 'SYSTEM',
    content: `안전예약 결제가 완료되었습니다. 지정 안심존(${params.selectedSafeZone})에서 공강 시간을 매칭해 직거래를 진행해주세요.`,
  });

  await createNotification({
    userId: params.buyerId,
    title: '안전예약 결제 완료',
    body: `'${params.item.title}' 안전예약이 완료되었습니다. (${params.selectedSafeZone})`,
  });

  return {
    ...room,
    status: 'RESERVED',
    rendezvous_location: params.selectedSafeZone,
  };
}

export async function fetchChatMessages(roomId: string): Promise<ChatMessage[]> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  if (client) {
    try {
      const { data, error } = await client
        .from('chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });
      if (!error && data) {
        return data as ChatMessage[];
      }
    } catch {
      // fallback
    }
  }

  return db.chatMessages.filter((m) => m.room_id === roomId);
}

export async function sendChatMessage(params: {
  roomId: string;
  senderId: string | null;
  messageType: 'TEXT' | 'IMAGE' | 'SYSTEM';
  content: string;
  imageUrl?: string | null;
}): Promise<ChatMessage> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();
  const newMsg: ChatMessage = {
    id: crypto.randomUUID(),
    room_id: params.roomId,
    sender_id: params.senderId,
    message_type: params.messageType,
    content: params.content,
    image_url: params.imageUrl ?? null,
    created_at: new Date().toISOString(),
  };

  if (client) {
    try {
      const { data, error } = await client
        .from('chat_messages')
        .insert({
          id: newMsg.id,
          room_id: newMsg.room_id,
          sender_id: newMsg.sender_id,
          message_type: newMsg.message_type,
          content: newMsg.content,
          image_url: newMsg.image_url,
        })
        .select()
        .single();
      if (!error && data) {
        const saved = data as ChatMessage;
        db.chatMessages.push(saved);
        saveFallbackDb(db);
        return saved;
      }
    } catch {
      // fallback
    }
  }

  db.chatMessages.push(newMsg);
  saveFallbackDb(db);
  return newMsg;
}

export async function confirmRendezvousSchedule(params: {
  roomId: string;
  slot: string;
  location: string;
  userId: string;
}): Promise<{ roomUpdates: Partial<ChatRoom>; systemMessage: ChatMessage }> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  const updates: Partial<ChatRoom> = {
    rendezvous_slot: params.slot,
    rendezvous_location: params.location,
    is_rendezvous_confirmed: true,
    status: 'RESERVED',
  };

  if (client) {
    try {
      await client.from('chat_rooms').update(updates).eq('id', params.roomId);
    } catch {
      // fallback
    }
  }

  const idx = db.chatRooms.findIndex((r) => r.id === params.roomId);
  if (idx >= 0) {
    db.chatRooms[idx] = { ...db.chatRooms[idx], ...updates };
    saveFallbackDb(db);
  }

  const systemMessage = await sendChatMessage({
    roomId: params.roomId,
    senderId: null,
    messageType: 'SYSTEM',
    content:
      '직거래 약속이 확정되었습니다. 노쇼 시 매너학점 F 처리 및 이용 정지 페널티가 부여됩니다.',
  });

  await createNotification({
    userId: params.userId,
    title: '직거래 랑데부 약속 확정',
    body: `${params.slot} · ${params.location} 약속이 확정되었습니다.`,
  });

  return { roomUpdates: updates, systemMessage };
}

export async function incrementPraiseTagCount(tagId: string): Promise<PraiseTag[]> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();

  const idx = db.praiseTags.findIndex((t) => t.id === tagId);
  let nextCount = 1;
  if (idx >= 0) {
    db.praiseTags[idx].count += 1;
    nextCount = db.praiseTags[idx].count;
    saveFallbackDb(db);
  }

  if (client) {
    try {
      await client.from('praise_tags').update({ count: nextCount }).eq('id', tagId);
    } catch {
      // ignore
    }
  }

  return [...db.praiseTags];
}

export async function createNotification(params: {
  userId: string;
  title: string;
  body: string;
}): Promise<NotificationItem> {
  const db = loadFallbackDb();
  const client = getSupabaseClient();
  const noti: NotificationItem = {
    id: crypto.randomUUID(),
    user_id: params.userId,
    title: params.title,
    body: params.body,
    is_read: false,
    created_at: new Date().toISOString(),
  };

  if (client) {
    try {
      const { data, error } = await client
        .from('notifications')
        .insert({
          id: noti.id,
          user_id: noti.user_id,
          title: noti.title,
          body: noti.body,
          is_read: false,
        })
        .select()
        .single();
      if (!error && data) {
        const saved = data as NotificationItem;
        db.notifications.unshift(saved);
        saveFallbackDb(db);
        return saved;
      }
    } catch {
      // fallback
    }
  }

  db.notifications.unshift(noti);
  saveFallbackDb(db);
  return noti;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const db = loadFallbackDb();
  db.notifications = db.notifications.map((n) =>
    n.user_id === userId ? { ...n, is_read: true } : n
  );
  saveFallbackDb(db);

  const client = getSupabaseClient();
  if (client) {
    try {
      await client.from('notifications').update({ is_read: true }).eq('user_id', userId);
    } catch {
      // ignore
    }
  }
}
