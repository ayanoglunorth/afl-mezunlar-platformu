import type { MentorshipConversation, MentorshipMessage, MentorshipRequest, Profile } from '@/types/database';

export const isAuthBypassEnabled = process.env.NEXT_PUBLIC_AUTH_BYPASS === 'true';

export type TestRole = 'student' | 'alumni' | 'admin';

export function getTestRole(): TestRole {
  if (typeof window !== 'undefined') {
    const storedRole = window.localStorage.getItem('afl-test-role');
    if (storedRole === 'student' || storedRole === 'alumni' || storedRole === 'admin') {
      return storedRole;
    }
  }

  const envRole = process.env.NEXT_PUBLIC_AUTH_BYPASS_ROLE;
  if (envRole === 'student' || envRole === 'alumni' || envRole === 'admin') {
    return envRole;
  }

  return 'student';
}

export function setTestRole(role: TestRole) {
  window.localStorage.setItem('afl-test-role', role);
  window.location.href = role === 'admin' ? '/admin' : '/eslesmeler';
}

const TEST_MESSAGES_KEY = 'afl-test-mentorship-messages';
const TEST_REQUEST_KEY = 'afl-test-mentorship-request';

function nowIso() {
  return new Date().toISOString();
}

export const testProfiles: Record<TestRole, Profile> = {
  student: {
    id: '00000000-0000-4000-8000-000000000001',
    full_name: 'TEST ÖĞRENCİ',
    role: 'student',
    avatar_url: null,
    university: null,
    department: null,
    interests: [],
    graduation_year: null,
    student_number: '1234',
    field_of_study: 'Sayısal',
    bio: null,
    current_grade: '12. Sınıf',
    target_field: 'Sayısal',
    target_departments: ['Bilgisayar Mühendisliği', 'Endüstri Mühendisliği'],
    target_universities: ['Boğaziçi Üniversitesi', 'Orta Doğu Teknik Üniversitesi'],
    mentorship_expectations: ['Meslek ve Bölüm Seçimi', 'YKS Çalışma Düzeni ve Motivasyon'],
    education_status: null,
    is_working: false,
    company_name: null,
    company_logo: null,
    work_title: null,
    linkedin_url: null,
    mentorship_capacity: 5,
    mentorship_topics: [],
    mentorship_availability: 'active',
    is_verified: true,
    is_profile_complete: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  alumni: {
    id: '00000000-0000-4000-8000-000000000002',
    full_name: 'TEST MEZUN',
    role: 'alumni',
    avatar_url: null,
    university: 'Boğaziçi Üniversitesi',
    department: 'Bilgisayar Mühendisliği',
    interests: [],
    graduation_year: 2022,
    student_number: '2022123',
    field_of_study: 'Sayısal',
    bio: null,
    current_grade: null,
    target_field: null,
    target_departments: [],
    target_universities: [],
    mentorship_expectations: [],
    education_status: '4. Sınıf',
    is_working: true,
    company_name: 'Test Teknoloji',
    company_logo: null,
    work_title: 'Stajyer',
    linkedin_url: null,
    mentorship_capacity: 5,
    mentorship_topics: ['Üniversite, meslek ve bölüm tanıtımı / tercihler', 'YKS çalışma düzeni, motivasyon ve taktikler'],
    mentorship_availability: 'active',
    is_verified: true,
    is_profile_complete: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  admin: {
    id: '00000000-0000-4000-8000-000000000003',
    full_name: 'TEST ADMIN',
    role: 'admin',
    avatar_url: null,
    university: null,
    department: null,
    interests: [],
    graduation_year: null,
    student_number: null,
    field_of_study: null,
    bio: null,
    current_grade: null,
    target_field: null,
    target_departments: [],
    target_universities: [],
    mentorship_expectations: [],
    education_status: null,
    is_working: false,
    company_name: null,
    company_logo: null,
    work_title: null,
    linkedin_url: null,
    mentorship_capacity: 5,
    mentorship_topics: [],
    mentorship_availability: 'active',
    is_verified: true,
    is_profile_complete: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

export const testMentors: Profile[] = [
  testProfiles.alumni,
  {
    ...testProfiles.alumni,
    id: '00000000-0000-4000-8000-000000000004',
    full_name: 'TEST TIP MEZUNU',
    university: 'Hacettepe Üniversitesi',
    department: 'Tıp',
    company_name: 'Üniversite Hastanesi',
    work_title: 'Stajyer Doktor',
    mentorship_topics: ['Sınav psikolojisi ve stres yönetimi', 'Üniversite, meslek ve bölüm tanıtımı / tercihler'],
  },
];

export function getTestConversation(): MentorshipConversation {
  return {
    id: 'test-conversation',
    request_id: 'test-request-accepted',
    student_id: testProfiles.student.id,
    mentor_id: testProfiles.alumni.id,
    created_at: nowIso(),
    last_message_at: getTestLastMessage()?.created_at || nowIso(),
  };
}

export function getTestAcceptedRequest(): MentorshipRequest {
  if (typeof window !== 'undefined') {
    const storedRequest = window.localStorage.getItem(TEST_REQUEST_KEY);
    if (storedRequest) {
      return JSON.parse(storedRequest) as MentorshipRequest;
    }
  }

  return {
    id: 'test-request-accepted',
    student_id: testProfiles.student.id,
    mentor_id: testProfiles.alumni.id,
    request_message: 'Test mentorluk isteği',
    status: 'accepted',
    match_reasons: ['Hedef bölümünle uyumlu'],
    match_score: 90,
    created_at: nowIso(),
    responded_at: nowIso(),
    completed_at: null,
  };
}

export function saveTestAcceptedRequest(request: MentorshipRequest) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TEST_REQUEST_KEY, JSON.stringify(request));
}

export function getTestMessages(conversationId = 'test-conversation'): MentorshipMessage[] {
  if (typeof window !== 'undefined') {
    const storedMessages = window.localStorage.getItem(TEST_MESSAGES_KEY);
    if (storedMessages) {
      return (JSON.parse(storedMessages) as MentorshipMessage[]).filter((message) => message.conversation_id === conversationId);
    }
  }

  return [
    {
      id: 'test-message-1',
      conversation_id: conversationId,
      sender_id: testProfiles.alumni.id,
      content: 'Merhaba, tercih listen için bölüm ve üniversite farklarını konuşabiliriz.',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
    },
  ];
}

export function addTestMessage(message: MentorshipMessage) {
  if (typeof window === 'undefined') return;
  const messages = getTestMessages(message.conversation_id);
  window.localStorage.setItem(TEST_MESSAGES_KEY, JSON.stringify([...messages, message]));
}

export function getTestLastMessage(conversationId = 'test-conversation') {
  return getTestMessages(conversationId).at(-1);
}
