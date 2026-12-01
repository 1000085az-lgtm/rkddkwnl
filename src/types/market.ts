export type ItemStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export type MessageType = 'TEXT' | 'IMAGE' | 'SYSTEM';

export type AppScreen =
  | 'auth'
  | 'home'
  | 'categories'
  | 'register'
  | 'detail'
  | 'chat_list'
  | 'chat_room'
  | 'profile';

export interface Profile {
  id: string;
  student_id: string;
  nickname: string;
  department: string;
  admission_year: string;
  email: string;
  is_email_verified: boolean;
  is_student_card_verified: boolean;
  student_card_url: string | null;
  clean_semesters: number;
  manner_gpa: number;
  manner_grade: string;
  free_slots: string[];
  created_at?: string;
}

export interface PraiseTag {
  id: string;
  profile_id: string;
  tag_label: string;
  count: number;
}

export interface Item {
  id: string;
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
  status: ItemStatus;
  view_count: number;
  wishlist_count: number;
  created_at?: string;
  seller?: Profile;
}

export interface Wishlist {
  id: string;
  user_id: string;
  item_id: string;
  created_at?: string;
}

export interface ChatRoom {
  id: string;
  item_id: string;
  buyer_id: string;
  seller_id: string;
  status: string;
  rendezvous_slot: string | null;
  rendezvous_location: string | null;
  is_rendezvous_confirmed: boolean;
  created_at?: string;
  item?: Item;
  buyer?: Profile;
  seller?: Profile;
  last_message?: ChatMessage;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string | null;
  message_type: MessageType;
  content: string;
  image_url: string | null;
  created_at?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at?: string;
}

export interface UploadProgressState {
  isUploading: boolean;
  progress: number;
  error: string | null;
}
