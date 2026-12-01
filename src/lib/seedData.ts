import {
  ChatMessage,
  ChatRoom,
  Item,
  NotificationItem,
  PraiseTag,
  Profile,
  Wishlist,
} from '../types/market';

export const INHA_CATEGORIES = [
  '전체',
  '전공서적',
  '실습기자재/키트',
  '원룸/자취',
  '실습기자재/의류',
  '과잠/굿즈',
  '디지털/전자기기',
  '생활/기타',
] as const;

export const INHA_DEPARTMENTS = [
  '메카트로닉스과',
  '항공운항과',
  '컴퓨터정보과',
  '기계설계과',
  '항공기계과',
  '전자공학과',
  '건축과',
  '실내건축과',
  '호텔경영과',
  '물류시스템과',
] as const;

export const PREFERRED_LOCATIONS = [
  '7호관 앞',
  '종합관 앞',
  '학생회관',
  '도서관 앞',
  '정문/후문',
] as const;

export const SAFE_ZONES = [
  '7호관 항공실습관 1층 로비',
  '학생회관 1층 편의점 앞',
  '도서관 앞 벤치 구역',
  '종합관 중앙 현관 CCTV 앞',
] as const;

export const SEED_IMAGE_MECHATRONICS =
  '/src/assets/images/item_mechatronics_kit_1796114600739.jpg';
export const SEED_IMAGE_AVIATION =
  '/src/assets/images/item_aviation_uniform_1796114601603.jpg';
export const SEED_IMAGE_CALCULUS =
  '/src/assets/images/item_calculus_textbook_1796114601935.jpg';
export const SEED_IMAGE_VARSITY =
  '/src/assets/images/item_varsity_jacket_1796114602425.jpg';

export function recommendCategoryFromTitle(title: string): string {
  const lower = title.toLowerCase();
  if (
    lower.includes('책') ||
    lower.includes('교재') ||
    lower.includes('족보') ||
    lower.includes('미적분') ||
    lower.includes('역학') ||
    lower.includes('서적') ||
    lower.includes('토익')
  ) {
    return '전공서적';
  }
  if (
    lower.includes('키트') ||
    lower.includes('아두이노') ||
    lower.includes('실습') ||
    lower.includes('멀티미터') ||
    lower.includes('제도') ||
    lower.includes('공구')
  ) {
    if (lower.includes('유니폼') || lower.includes('어피복') || lower.includes('정복')) {
      return '실습기자재/의류';
    }
    return '실습기자재/키트';
  }
  if (lower.includes('어피복') || lower.includes('유니폼') || lower.includes('정복') || lower.includes('실습복')) {
    return '실습기자재/의류';
  }
  if (lower.includes('과잠') || lower.includes('후드') || lower.includes('굿즈') || lower.includes('학잠')) {
    return '과잠/굿즈';
  }
  if (lower.includes('원룸') || lower.includes('자취') || lower.includes('기숙사') || lower.includes('양도')) {
    return '원룸/자취';
  }
  if (lower.includes('노트북') || lower.includes('아이패드') || lower.includes('태블릿') || lower.includes('충전기')) {
    return '디지털/전자기기';
  }
  return '전공서적';
}

export function formatPriceKRW(price: number, isFreeShare: boolean): string {
  if (isFreeShare || price <= 0) return '학우 무료나눔';
  return `${price.toLocaleString('ko-KR')}원`;
}

export function formatRelativeTime(isoString?: string): string {
  if (!isoString) return '방금 전';
  const diffMs = Date.now() - new Date(isoString).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return '방금 전';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

export function createInitialSeedState() {
  const now = Date.now();

  const profiles: Profile[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      student_id: '202145012',
      nickname: '인하피플',
      department: '메카트로닉스과',
      admission_year: '21학번',
      email: '202145012@itc.ac.kr',
      is_email_verified: true,
      is_student_card_verified: true,
      student_card_url: null,
      clean_semesters: 4,
      manner_gpa: 4.35,
      manner_grade: 'A+',
      free_slots: ['수 12:00~14:00', '목 15:00~17:00'],
      created_at: new Date(now - 86400_000 * 30).toISOString(),
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      student_id: '202211034',
      nickname: '구름항운',
      department: '항공운항과',
      admission_year: '22학번',
      email: '202211034@itc.ac.kr',
      is_email_verified: true,
      is_student_card_verified: true,
      student_card_url: null,
      clean_semesters: 4,
      manner_gpa: 4.5,
      manner_grade: 'A+',
      free_slots: ['목 12:30~13:15', '금 14:00~16:00'],
      created_at: new Date(now - 86400_000 * 25).toISOString(),
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      student_id: '202332019',
      nickname: '인하보라',
      department: '컴퓨터정보과',
      admission_year: '23학번',
      email: '202332019@itc.ac.kr',
      is_email_verified: true,
      is_student_card_verified: true,
      student_card_url: null,
      clean_semesters: 3,
      manner_gpa: 4.4,
      manner_grade: 'A+',
      free_slots: ['목 12:30~13:15', '월 10:30~12:00'],
      created_at: new Date(now - 86400_000 * 18).toISOString(),
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      student_id: '202241008',
      nickname: '기계장인',
      department: '기계설계과',
      admission_year: '22학번',
      email: '202241008@itc.ac.kr',
      is_email_verified: true,
      is_student_card_verified: true,
      student_card_url: null,
      clean_semesters: 4,
      manner_gpa: 4.3,
      manner_grade: 'A+',
      free_slots: ['화 13:00~15:00', '목 15:00~17:00'],
      created_at: new Date(now - 86400_000 * 12).toISOString(),
    },
  ];

  const praiseTags: PraiseTag[] = [
    {
      id: 'aaaa1111-1111-4111-8111-111111111111',
      profile_id: profiles[0].id,
      tag_label: '약속 시간(공강)을 칼같이 지켜요',
      count: 58,
    },
    {
      id: 'aaaa2222-2222-4222-8222-222222222222',
      profile_id: profiles[0].id,
      tag_label: '물품 상태가 설명과 똑같아요',
      count: 42,
    },
    {
      id: 'aaaa3333-3333-4333-8333-333333333333',
      profile_id: profiles[0].id,
      tag_label: '답장이 빠르고 친절해요',
      count: 37,
    },
    {
      id: 'aaaa4444-4444-4444-8444-444444444444',
      profile_id: profiles[0].id,
      tag_label: '덤이나 족보를 챙겨줬어요',
      count: 19,
    },
  ];

  const items: Item[] = [
    {
      id: 'bbbb1111-1111-4111-8111-111111111111',
      seller_id: profiles[0].id,
      title: '[전자과 2학년] 메카트로닉스 실습 키트 풀세트',
      category: '실습기자재/키트',
      price: 35000,
      is_free_share: false,
      condition_note: '실습 1학기 사용, 모든 센서 정상 작동',
      description:
        '아두이노 우노, 브레드보드, 점퍼선, 저항 세트, 멀티미터까지 전부 포함된 풀세트입니다. 학생회관 앞에서 공강 시간에 바로 직거래 가능합니다!',
      preferred_locations: ['학생회관', '7호관 앞'],
      safe_zones: ['학생회관 1층 편의점 앞', '7호관 항공실습관 1층 로비'],
      image_urls: [SEED_IMAGE_MECHATRONICS],
      status: 'AVAILABLE',
      view_count: 4,
      wishlist_count: 7,
      created_at: new Date(now - 60_000 * 10).toISOString(),
    },
    {
      id: 'bbbb2222-2222-4222-8222-222222222222',
      seller_id: profiles[1].id,
      title: '[항공운항과] 1학년 실습 유니폼 정복 세트 (상태 특A급)',
      category: '실습기자재/의류',
      price: 48000,
      is_free_share: false,
      condition_note: '2회 착용 후 드라이클리닝 완료',
      description:
        '작년 실습 때 2회 착용 후 드라이 완료했습니다. 7호관 로비나 학생회관에서 공강 때 바로 직거래 가능해요! 55사이즈 기준 깔끔하게 맞습니다.',
      preferred_locations: ['7호관 앞', '학생회관'],
      safe_zones: [
        '7호관 항공실습관 1층 로비',
        '학생회관 1층 편의점 앞',
        '도서관 앞 벤치 구역',
      ],
      image_urls: [SEED_IMAGE_AVIATION, SEED_IMAGE_VARSITY],
      status: 'AVAILABLE',
      view_count: 9,
      wishlist_count: 12,
      created_at: new Date(now - 60_000 * 15).toISOString(),
    },
    {
      id: 'bbbb3333-3333-4333-8333-333333333333',
      seller_id: profiles[2].id,
      title: '대학미적분학 9판 (컴정 족보/필기 포함)',
      category: '전공서적',
      price: 15000,
      is_free_share: false,
      condition_note: '연필 밑줄 약간, 핵심 요약 노트 포함',
      description:
        '1학년 기초 미적분 수업 교재입니다. 중간/기말 기출 족보 프린트물과 필기 노트도 함께 챙겨드립니다. 도서관 앞이나 7호관 로비 직거래 희망해요.',
      preferred_locations: ['도서관 앞', '7호관 앞'],
      safe_zones: ['도서관 앞 벤치 구역', '7호관 항공실습관 1층 로비'],
      image_urls: [SEED_IMAGE_CALCULUS],
      status: 'RESERVED',
      view_count: 6,
      wishlist_count: 5,
      created_at: new Date(now - 60_000 * 60).toISOString(),
    },
    {
      id: 'bbbb4444-4444-4444-8444-444444444444',
      seller_id: profiles[3].id,
      title: '[기계설계과] 인하공전 과잠 M사이즈 (드라이 완료)',
      category: '과잠/굿즈',
      price: 28000,
      is_free_share: false,
      condition_note: '소매 오염 없이 깨끗함',
      description:
        '작년 가을에 맞추고 3번 정도 입었습니다. 사이즈가 약간 커서 내놓습니다. 종합관 앞이나 정문/후문 직거래 편해요.',
      preferred_locations: ['종합관 앞', '정문/후문'],
      safe_zones: ['종합관 중앙 현관 CCTV 앞', '학생회관 1층 편의점 앞'],
      image_urls: [SEED_IMAGE_VARSITY],
      status: 'AVAILABLE',
      view_count: 3,
      wishlist_count: 4,
      created_at: new Date(now - 60_000 * 120).toISOString(),
    },
    {
      id: 'bbbb5555-5555-4555-8555-555555555555',
      seller_id: profiles[2].id,
      title: '[컴정] 2학년 자료구조 & C++ 전공교재 무료나눔',
      category: '전공서적',
      price: 0,
      is_free_share: true,
      condition_note: '사용감 있으나 공부하기 깔끔함',
      description:
        '졸업 전에 후배 학우분께 무료나눔 합니다! 메카트로닉스과나 컴퓨터정보과 재학생 분 중 필요하신 분 편하게 채팅 주세요.',
      preferred_locations: ['7호관 앞', '도서관 앞'],
      safe_zones: ['도서관 앞 벤치 구역', '7호관 항공실습관 1층 로비'],
      image_urls: [SEED_IMAGE_CALCULUS],
      status: 'AVAILABLE',
      view_count: 11,
      wishlist_count: 8,
      created_at: new Date(now - 60_000 * 180).toISOString(),
    },
  ];

  const wishlists: Wishlist[] = [
    {
      id: 'cccc1111-1111-4111-8111-111111111111',
      user_id: profiles[0].id,
      item_id: items[1].id,
    },
  ];

  const chatRooms: ChatRoom[] = [
    {
      id: 'dddd1111-1111-4111-8111-111111111111',
      item_id: items[2].id,
      buyer_id: profiles[0].id,
      seller_id: profiles[2].id,
      status: 'RESERVED',
      rendezvous_slot: '내일(목) 3교시 공강 시간(12:30 ~ 13:15)',
      rendezvous_location: '7호관 1층 중앙로비 (CCTV 안심존)',
      is_rendezvous_confirmed: true,
      created_at: new Date(now - 60_000 * 40).toISOString(),
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'eeee1111-1111-4111-8111-111111111111',
      room_id: chatRooms[0].id,
      sender_id: profiles[2].id,
      message_type: 'TEXT',
      content: '학우님 안녕하세요! 내일 3교시 7호관 로비에서 거래 가능할까요?',
      image_url: null,
      created_at: new Date(now - 60_000 * 35).toISOString(),
    },
    {
      id: 'eeee2222-2222-4222-8222-222222222222',
      room_id: chatRooms[0].id,
      sender_id: profiles[0].id,
      message_type: 'TEXT',
      content: '네 좋습니다! 그때 뵐게요. 족보 프린트물도 같이 챙겨주셔서 감사합니다.',
      image_url: null,
      created_at: new Date(now - 60_000 * 30).toISOString(),
    },
    {
      id: 'eeee3333-3333-4333-8333-333333333333',
      room_id: chatRooms[0].id,
      sender_id: null,
      message_type: 'SYSTEM',
      content:
        '직거래 약속이 확정되었습니다. 노쇼 시 매너학점 F 처리 및 이용 정지 페널티가 부여됩니다.',
      image_url: null,
      created_at: new Date(now - 60_000 * 28).toISOString(),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'ffff1111-1111-4111-8111-111111111111',
      user_id: profiles[0].id,
      title: '공강 시간 랑데부 약속 확정',
      body: '인하보라 학우님과 7호관 1층 중앙로비 직거래 약속이 확정되었습니다.',
      is_read: false,
      created_at: new Date(now - 60_000 * 28).toISOString(),
    },
    {
      id: 'ffff2222-2222-4222-8222-222222222222',
      user_id: profiles[0].id,
      title: '내 등록 물품 관심 증가',
      body: '[전자과 2학년] 메카트로닉스 실습 키트 풀세트를 4명의 학우가 조회 중입니다.',
      is_read: false,
      created_at: new Date(now - 60_000 * 8).toISOString(),
    },
  ];

  return {
    profiles,
    praiseTags,
    items,
    wishlists,
    chatRooms,
    chatMessages,
    notifications,
  };
}
