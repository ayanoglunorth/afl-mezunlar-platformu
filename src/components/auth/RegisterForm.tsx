'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { parseStudentNumber } from '@/lib/csv-parser';
import { normalizeNickname, repairTurkishText, sanitizeStringArray } from '@/lib/turkish-text';
import universitiesData from '@/data/universities.json';
import { CompanyAutocomplete } from '@/components/forms/CompanyAutocomplete';
import { SearchableSelect } from '@/components/forms/SearchableSelect';
import { MultiSearchableSelect } from '@/components/forms/MultiSearchableSelect';
import { SiteNotice } from '@/components/ui/SiteNotice';

type Role = 'student' | 'alumni';

type RegistryEntry = {
  id: number;
  student_number: string;
  graduation_year: number;
  field_of_study: string | null;
};

type RegistryVerificationResponse =
  | { ok: true; entry: RegistryEntry }
  | { ok: false; error?: string };


const allUniversities = Object.keys(universitiesData);
const STUDENT_GRADE_OPTIONS = [
  { value: '9. Sınıf', label: '9. Sınıf', disabled: true },
  { value: '10. Sınıf', label: '10. Sınıf', disabled: true },
  { value: '11. Sınıf', label: '11. Sınıf', disabled: true },
  { value: '12. Sınıf', label: '12. Sınıf', disabled: true },
  {
    value: 'YKS 2026 Yeni Mezun',
    label: 'YKS 2026 Yeni Mezun',
    disabled: false,
  },
] as const;
const allDepartments = Array.from(new Set(
  Object.values(universitiesData).flatMap(faculties =>
    Object.values(faculties).flatMap(deps => deps)
  )
)).sort((a, b) => a.localeCompare(b, 'tr-TR'));

const EXPECTATIONS = [
  'Meslek ve Bölüm Seçimi',
  'YKS Çalışma Düzeni ve Motivasyon',
  'Üniversite, Staj ve Yurt Dışı',
  'Girişimcilik ve Projeler',
  'Sınav Stresi Yönetimi',
  'Genel Fikir Alışverişi',
];

const ALUMNI_TOPICS = [
  'Üniversite, meslek ve bölüm tanıtımı / tercihler',
  'YKS çalışma düzeni, motivasyon ve taktikler',
  'Sektör tanıtımı ve iş hayatına hazırlık / stajlar',
  'Yurt dışı eğitim imkanları ve Erasmus süreci',
  'Sınav psikolojisi ve stres yönetimi',
];

export function RegisterForm() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [role, setRole] = useState<Role>('student');

  const handleNextOrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 2 && password !== passwordConfirm) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    setError('');

    if (step === 3) {
      setLoading(true);
      const canContinue = await verifyRegistryBeforeDetails();
      setLoading(false);
      if (!canContinue) return;
    }

    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    } else {
      handleRegister();
    }
  };
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [graduationYear, setGraduationYear] = useState('');
  const [schoolNumber, setSchoolNumber] = useState('');
  const [forgotSchoolNumber, setForgotSchoolNumber] = useState(false);
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');

  // Alumni specific states
  const [educationStatus, setEducationStatus] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [companyLogo, setCompanyLogo] = useState('');
  const [workTitle, setWorkTitle] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const mentorshipCapacity = 5;
  const [alumniMentorshipTopics, setAlumniMentorshipTopics] = useState<string[]>([]);

  // Student states
  const [currentGrade, setCurrentGrade] = useState('');
  const [targetField, setTargetField] = useState('');
  const [targetDepartments, setTargetDepartments] = useState<string[]>([]);
  const [targetUniversities, setTargetUniversities] = useState<string[]>([]);
  const [expectations, setExpectations] = useState<string[]>([]);
  const [studentSchoolNumber, setStudentSchoolNumber] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedKvkk, setAcceptedKvkk] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [phoneVerificationToken, setPhoneVerificationToken] = useState('');
  const [phoneActionLoading, setPhoneActionLoading] = useState(false);
  const [verifiedRegistryEntry, setVerifiedRegistryEntry] = useState<RegistryEntry | null>(null);
  const [verifiedStudentNumber, setVerifiedStudentNumber] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  function clearRegistryVerification() {
    setVerifiedRegistryEntry(null);
    setVerifiedStudentNumber('');
  }

  async function verifyRegistry(studentNumber: string, cleanedFullName: string) {
    const response = await fetch('/api/auth/verify-registry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentNumber, fullName: cleanedFullName }),
    });

    const result = (await response.json()) as RegistryVerificationResponse;
    if (!response.ok) {
      setError('Lütfen verdiğiniz bilgilerin doğruluğunu kontrol edin.');
      return null;
    }

    if (!result.ok) {
      setError(result.error || 'Lütfen verdiğiniz bilgilerin doğruluğunu kontrol edin.');
      return null;
    }

    const uniquenessResponse = await fetch('/api/auth/check-student-number', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentNumber: result.entry.student_number }),
    });
    if (!uniquenessResponse.ok) {
      const uniquenessResult = await uniquenessResponse.json() as { error?: string };
      setError(uniquenessResult.error || 'Bu okul numarasıyla daha önce bir hesap oluşturulmuş.');
      return null;
    }

    setVerifiedRegistryEntry(result.entry);
    setVerifiedStudentNumber(result.entry.student_number);
    return result.entry;
  }

  async function verifyRegistryBeforeDetails() {
    const cleanedFullName = repairTurkishText(fullName).toLocaleUpperCase('tr-TR');

    if (role === 'alumni') {
      if (!graduationYear || graduationYear.length !== 4) {
        setError('Lütfen geçerli bir mezuniyet yılı giriniz.');
        return false;
      }

      if (forgotSchoolNumber) {
        clearRegistryVerification();
        return true;
      }

      const parsed = parseStudentNumber(`${graduationYear}${schoolNumber}`);
      if (!parsed) {
        setError('Geçersiz mezuniyet yılı veya lise okul numarası formatı.');
        return false;
      }

      if (verifiedRegistryEntry && verifiedStudentNumber === parsed.studentNumber) {
        return true;
      }

      return Boolean(await verifyRegistry(parsed.studentNumber, cleanedFullName));
    }

    if (currentGrade !== 'YKS 2026 Yeni Mezun') {
      clearRegistryVerification();
      return true;
    }

    const parsed = parseStudentNumber(`2026${studentSchoolNumber}`);
    if (!parsed) {
      setError('Geçersiz lise okul numarası formatı.');
      return false;
    }

    if (verifiedRegistryEntry && verifiedStudentNumber === parsed.studentNumber) {
      return true;
    }

    return Boolean(await verifyRegistry(parsed.studentNumber, cleanedFullName));
  }

  async function sendPhoneCode() {
    setError('');
    setPhoneActionLoading(true);
    const response = await fetch('/api/auth/phone/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email }),
    });
    const result = await response.json() as { error?: string };
    setPhoneActionLoading(false);
    if (!response.ok) {
      setError(result.error || 'SMS kodu gönderilemedi.');
      return;
    }
    setPhoneCodeSent(true);
  }

  async function verifyPhoneCode() {
    setError('');
    setPhoneActionLoading(true);
    const response = await fetch('/api/auth/phone/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email, code: phoneCode }),
    });
    const result = await response.json() as { error?: string; token?: string; phone?: string };
    setPhoneActionLoading(false);
    if (!response.ok || !result.token) {
      setError(result.error || 'Telefon doğrulanamadı.');
      return;
    }
    setPhoneVerificationToken(result.token);
    if (result.phone) setPhone(result.phone);
  }

  async function handleRegister() {
    setError('');
    setLoading(true);

    try {
      if (!phoneVerificationToken) {
        setError('Kayıt olmadan önce telefon numaranızı SMS ile doğrulayın.');
        setLoading(false);
        return;
      }

      const cleanedFullName = repairTurkishText(fullName).toLocaleUpperCase('tr-TR');
      const cleanedNickname = normalizeNickname(nickname);
      const cleanedUniversity = repairTurkishText(selectedUniversity);
      const cleanedDepartment = repairTurkishText(selectedDepartment);
      const cleanedEducationStatus = repairTurkishText(educationStatus);
      const cleanedCompanyName = repairTurkishText(companyName);
      const cleanedWorkTitle = repairTurkishText(workTitle);
      const cleanedTargetField = repairTurkishText(targetField);
      const cleanedTargetDepartments = sanitizeStringArray(targetDepartments, allDepartments);
      const cleanedTargetUniversities = sanitizeStringArray(targetUniversities, allUniversities);
      const cleanedExpectations = sanitizeStringArray(expectations, EXPECTATIONS);
      const cleanedMentorshipTopics = sanitizeStringArray(alumniMentorshipTopics, ALUMNI_TOPICS);
      let createdUserId: string | null = null;

      // If alumni, verify against alumni registry using secure RPC functions
      if (role === 'alumni') {
        let registryEntry: RegistryEntry | null = null;
        let isVerified = true;

        if (forgotSchoolNumber) {
          if (!graduationYear || graduationYear.length !== 4) {
            setError('Lütfen geçerli bir mezuniyet yılı giriniz.');
            setLoading(false);
            return;
          }
          
          // Bypassing registry check since school number is forgotten.
          // Account will be created but requires admin approval.
          isVerified = false;
        } else {
          const constructedStudentNumber = `${graduationYear}${schoolNumber}`;
          const parsed = parseStudentNumber(constructedStudentNumber);
          if (!parsed) {
            setError('Geçersiz mezuniyet yılı veya lise okul numarası formatı.');
            setLoading(false);
            return;
          }

          const result = await verifyRegistry(parsed.studentNumber, cleanedFullName);
          if (!result) {
            setLoading(false);
            return;
          }

          registryEntry = result;
        }

        // Register with Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: cleanedFullName,
              nickname: cleanedNickname,
              role: 'alumni',
              registry_entry_id: registryEntry?.id || null,
              student_number: registryEntry?.student_number || null,
              graduation_year: registryEntry?.graduation_year || parseInt(graduationYear, 10),
              field_of_study: registryEntry?.field_of_study ? repairTurkishText(registryEntry.field_of_study) : null,
              university: cleanedUniversity,
              department: cleanedDepartment,
              education_status: cleanedEducationStatus,
              is_working: isWorking,
              company_name: isWorking ? cleanedCompanyName : null,
              company_logo: isWorking ? companyLogo : null,
              work_title: isWorking ? cleanedWorkTitle : null,
              linkedin_url: linkedinUrl || null,
              mentorship_capacity: mentorshipCapacity,
              mentorship_availability: 'active',
              mentorship_topics: cleanedMentorshipTopics,
              is_verified: isVerified,
              is_profile_complete: true
            },
          },
        });

        if (authError) {
          setError(authError.message === 'User already registered'
            ? 'Bu e-posta adresi zaten kayıtlı.'
            : authError.message);
          setLoading(false);
          return;
        }

        if (authData.user?.identities && authData.user.identities.length === 0) {
          setError('Bu e-posta adresi sistemde zaten kayıtlı. Lütfen giriş yapın veya farklı bir adres kullanın.');
          setLoading(false);
          return;
        }
        createdUserId = authData.user?.id || null;
      } else {
        // Student registration
        let registryEntry: RegistryEntry | null = null;
        let isVerified = true;

        if (currentGrade === 'YKS 2026 Yeni Mezun') {
          const constructedStudentNumber = `2026${studentSchoolNumber}`;
          const parsed = parseStudentNumber(constructedStudentNumber);
          
          if (!parsed) {
            setError('Geçersiz lise okul numarası formatı.');
            setLoading(false);
            return;
          }

          const result = await verifyRegistry(parsed.studentNumber, cleanedFullName);
          if (!result) {
            setLoading(false);
            return;
          }

          registryEntry = result;
        } else {
          isVerified = false;
        }

        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: cleanedFullName,
              nickname: cleanedNickname,
              role: 'student',
              registry_entry_id: registryEntry?.id || null,
              is_verified: isVerified,
              student_number: registryEntry?.student_number || studentSchoolNumber,
              current_grade: currentGrade,
              field_of_study: cleanedTargetField,
              target_field: cleanedTargetField,
              target_departments: cleanedTargetDepartments,
              target_universities: cleanedTargetUniversities,
              mentorship_expectations: cleanedExpectations,
              is_profile_complete: true
            },
          },
        });

        if (authError) {
          setError(authError.message === 'User already registered'
            ? 'Bu e-posta adresi zaten kayıtlı.'
            : authError.message);
          setLoading(false);
          return;
        }

        if (authData.user?.identities && authData.user.identities.length === 0) {
          setError('Bu e-posta adresi sistemde zaten kayıtlı. Lütfen giriş yapın veya farklı bir adres kullanın.');
          setLoading(false);
          return;
        }
        createdUserId = authData.user?.id || null;
      }

      if (!createdUserId) {
        setError('Hesap oluşturuldu ancak telefon kaydı tamamlanamadı. Lütfen destek ekibiyle iletişime geçin.');
        setLoading(false);
        return;
      }

      const phoneClaimResponse = await fetch('/api/auth/phone/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: createdUserId, token: phoneVerificationToken }),
      });
      if (!phoneClaimResponse.ok) {
        const phoneClaimResult = await phoneClaimResponse.json() as { error?: string };
        setError(phoneClaimResult.error || 'Telefon numarası hesaba kaydedilemedi.');
        setLoading(false);
        return;
      }

      router.push(role === 'alumni' && forgotSchoolNumber ? '/onay-bekliyor' : '/email-dogrulama');
    } catch {
      setError('Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.');
    }

    setLoading(false);
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8 fade-in">
        {/* Logo */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Image src="/afl-logo.svg" alt="AFL Logo" width={841} height={493} className="h-20 w-auto" />
          </Link>
          <h1 className="text-2xl font-bold text-surface-900 mt-6">Hesap Oluştur</h1>
          <p className="text-surface-500 mt-2">Mentörlük ağına katıl</p>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-center text-sm font-medium text-surface-600">Rolünü seç</p>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => { setRole('student'); setStep(2); }}
                className="card-hover cursor-pointer text-center space-y-3 active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-surface-900">Öğrenci</h3>
                <p className="text-xs text-surface-500">Mentorluk almak istiyorum</p>
              </button>
              <button
                onClick={() => { setRole('alumni'); setStep(2); }}
                className="card-hover cursor-pointer text-center space-y-3 active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-surface-900">Mezun</h3>
                <p className="text-xs text-surface-500">Mentorluk vermek istiyorum</p>
              </button>
            </div>
          </div>
        )}

        {step >= 2 && (
          <form onSubmit={handleNextOrSubmit} className="card space-y-5">
            <div className="flex items-center gap-2 mb-6">
              {[2, 3, 4].map(s => (
                <div key={s} className="flex-1">
                  <div className={`h-1.5 rounded-full transition-colors ${step >= s ? (role === 'student' ? 'bg-blue-500' : 'bg-brand-500') : 'bg-surface-200'}`} />
                </div>
              ))}
            </div>

            {error && (
              <SiteNotice type="error" message={error} onDismiss={() => setError('')} />
            )}

            <div className="flex items-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => {
                  if (step > 2) setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                  else { setStep(1); setError(''); }
                }}
                className="btn-ghost p-1.5 rounded-lg"
              >
                <svg className="w-4 h-4 text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className={`badge ${role === 'student' ? 'badge-student' : 'badge-alumni'}`}>
                {role === 'student' ? 'Öğrenci' : 'Mezun'} Kaydı - Adım {step - 1}/3
              </span>
            </div>

            {step === 2 && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div>
                  <label htmlFor="fullName" className="label">Ad Soyad</label>
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value.toLocaleUpperCase('tr-TR'));
                      clearRegistryVerification();
                    }}
                    placeholder="Kimlikteki isminizi yazın"
                    required
                    className="input"
                  />
                  {role === 'alumni' && (
                    <p className="text-xs text-surface-500 mt-1">
                      Mezun veri tabanındaki isminizi yazın
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="nickname" className="label">Nickname</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-surface-400">@</span>
                    <input
                      id="nickname"
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(normalizeNickname(e.target.value) || e.target.value.replace(/^@+/, '').toLocaleLowerCase('en-US'))}
                      placeholder="ornek.nickname"
                      className="input pl-8"
                      minLength={3}
                      maxLength={32}
                      pattern="[a-z0-9][a-z0-9._]{1,30}[a-z0-9]"
                    />
                  </div>
                  <p className="mt-1 text-xs text-surface-500">İsteğe bağlı. Harf, rakam, nokta ve alt çizgi kullanabilirsin.</p>
                </div>

                <div>
                  <label htmlFor="email" className="label">E-posta</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setPhoneVerificationToken('');
                    }}
                    placeholder="ornek@email.com"
                    required
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="label">Şifre</label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="En az 6 karakter"
                      required
                      minLength={6}
                      className="input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600 focus:outline-none"
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="passwordConfirm" className="label">Şifre (Tekrar)</label>
                  <div className="relative">
                    <input
                      id="passwordConfirm"
                      type={showPassword ? "text" : "password"}
                      value={passwordConfirm}
                      onChange={(e) => setPasswordConfirm(e.target.value)}
                      placeholder="Şifrenizi tekrar girin"
                      required
                      minLength={6}
                      className="input pr-10"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && role === 'alumni' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="graduationYear" className="label">Mezuniyet Yılı</label>
                    <input
                      id="graduationYear"
                      type="number"
                      value={graduationYear}
                      onChange={(e) => {
                        setGraduationYear(e.target.value);
                        clearRegistryVerification();
                      }}
                      placeholder="2022"
                      required
                      min={1900}
                      max={2100}
                      className="input"
                    />
                  </div>
                  {!forgotSchoolNumber && (
                    <div>
                      <label htmlFor="schoolNumber" className="label">Lise Okul Numarası</label>
                      <input
                        id="schoolNumber"
                        type="number"
                        value={schoolNumber}
                        onChange={(e) => {
                          setSchoolNumber(e.target.value);
                          clearRegistryVerification();
                        }}
                        placeholder="34"
                        required={!forgotSchoolNumber}
                        className="input"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="forgotSchoolNumber"
                    checked={forgotSchoolNumber}
                    onChange={(e) => {
                      setForgotSchoolNumber(e.target.checked);
                      if (e.target.checked) setSchoolNumber('');
                    }}
                    className="w-4 h-4 rounded border-surface-300 text-brand-500 focus:ring-brand-500"
                  />
                  <label htmlFor="forgotSchoolNumber" className="text-sm text-surface-600 cursor-pointer select-none">
                    Lise okul numaramı hatırlamıyorum
                  </label>
                </div>

                <div>
                  <label htmlFor="educationStatus" className="label">Önümüzdeki güz döneminde lisans kaçıncı sınıfta olacaksınız?</label>
                  <select
                    id="educationStatus"
                    value={educationStatus}
                    onChange={(e) => setEducationStatus(e.target.value)}
                    required
                    className="input appearance-none bg-white"
                  >
                    <option value="">Seçiniz</option>
                    <option value="Hazırlık">Hazırlık</option>
                    <option value="1. Sınıf">1. Sınıf</option>
                    <option value="2. Sınıf">2. Sınıf</option>
                    <option value="3. Sınıf">3. Sınıf</option>
                    <option value="4. Sınıf">4. Sınıf</option>
                    <option value="5. Sınıf">5. Sınıf</option>
                    <option value="6. Sınıf">6. Sınıf</option>
                    <option value="Yüksek Lisans / Doktora">Yüksek Lisans / Doktora</option>
                    <option value="Mezun">Mezun</option>
                  </select>
                </div>

                {educationStatus && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label htmlFor="university" className="label">
                      {educationStatus === 'Mezun' ? 'Mezun Olduğunuz Üniversite' : 'Okumakta Olduğunuz Üniversite'}
                    </label>
                    <SearchableSelect
                      id="university"
                      options={Object.keys(universitiesData)}
                      value={selectedUniversity}
                      onChange={(val) => {
                        setSelectedUniversity(val);
                        setSelectedFaculty('');
                        setSelectedDepartment('');
                      }}
                      placeholder="Üniversite Ara..."
                    />
                  </div>
                )}

                {selectedUniversity && (
                  <div>
                    <label htmlFor="faculty" className="label">Fakülte</label>
                    <select
                      id="faculty"
                      value={selectedFaculty}
                      onChange={(e) => {
                        setSelectedFaculty(e.target.value);
                        setSelectedDepartment('');
                      }}
                      required
                      className="input appearance-none bg-white"
                    >
                      <option value="">Seçiniz</option>
                      {Object.keys((universitiesData as Record<string, Record<string, string[]>>)[selectedUniversity] || {}).map(fac => (
                        <option key={fac} value={fac}>{fac}</option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedFaculty && (
                  <div>
                    <label htmlFor="department" className="label">Bölüm</label>
                    <select
                      id="department"
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      required
                      className="input appearance-none bg-white"
                    >
                      <option value="">Seçiniz</option>
                      {((universitiesData as Record<string, Record<string, string[]>>)[selectedUniversity]?.[selectedFaculty] || []).map((dep: string) => (
                        <option key={dep} value={dep}>{dep}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {step === 4 && role === 'alumni' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div className="flex items-center justify-between p-3 rounded-lg border border-surface-200 bg-surface-50">
                  <div>
                    <div className="text-sm font-medium text-surface-900">Çalışıyor musunuz?</div>
                    <div className="text-xs text-surface-500">Aktif olarak bir şirkette çalışıyorsanız işaretleyin</div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={isWorking}
                      onChange={(e) => {
                        setIsWorking(e.target.checked);
                        if (!e.target.checked) {
                          setCompanyName('');
                          setCompanyLogo('');
                        }
                      }}
                    />
                    <div className="w-11 h-6 bg-surface-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-surface-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                  </label>
                </div>

                {isWorking && (
                  <div className="animate-in slide-in-from-top-2 duration-200 space-y-4">
                    <div>
                      <label className="label">Şirket Adı</label>
                      <CompanyAutocomplete
                        value={companyName}
                        logo={companyLogo}
                        onChange={(name, logo) => {
                          setCompanyName(name);
                          setCompanyLogo(logo);
                        }}
                      />
                    </div>
                    <div>
                      <label htmlFor="workTitle" className="label">Çalışma Düzeyi</label>
                      <select
                        id="workTitle"
                        value={workTitle}
                        onChange={(e) => setWorkTitle(e.target.value)}
                        required={isWorking}
                        className="input appearance-none bg-white"
                      >
                        <option value="">Seçiniz</option>
                        <option value="Stajyer">Stajyer</option>
                        <option value="Yeni Mezun / Junior">Yeni Mezun / Junior</option>
                        <option value="Uzman / Mid-Level">Uzman / Mid-Level</option>
                        <option value="Kıdemli / Senior">Kıdemli / Senior</option>
                        <option value="Yönetici / Manager">Yönetici / Manager</option>
                        <option value="Kurucu / Founder">Kurucu / Founder</option>
                        <option value="Freelance / Bağımsız">Freelance / Bağımsız</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="linkedinUrl" className="label">LinkedIn Profil Linki</label>
                  <input
                    id="linkedinUrl"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="input"
                  />
                  <p className="text-xs text-surface-500 mt-1">Öğrencilerin sizi daha iyi tanıması için (Opsiyonel)</p>
                </div>

                <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                  <p className="text-sm font-semibold text-surface-900">Tercih mentorluğu kapasitesi</p>
                  <p className="text-xs text-surface-500 mt-1">2026 tercih mentorluğu için kapasite en fazla 5 aktif öğrenci olarak uygulanır.</p>
                </div>

                <div>
                  <label className="label">Hangi Konularda Mentörlük Verebilirsiniz?</label>
                  <div className="space-y-2 mt-2">
                    {[
                      'Üniversite, meslek ve bölüm tanıtımı / tercihler',
                      'YKS çalışma düzeni, motivasyon ve taktikler',
                      'Sektör tanıtımı ve iş hayatına hazırlık / stajlar',
                      'Yurt dışı eğitim imkanları ve Erasmus süreci',
                      'Sınav psikolojisi ve stres yönetimi'
                    ].map(topic => (
                      <label key={topic} className="flex items-start gap-3 cursor-pointer group">
                        <div className="relative flex items-center justify-center w-5 h-5 mt-0.5 border rounded border-surface-300 group-hover:border-brand-500 bg-white transition-colors">
                          <input
                            type="checkbox"
                            className="absolute opacity-0 cursor-pointer"
                            checked={alumniMentorshipTopics.includes(topic)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setAlumniMentorshipTopics([...alumniMentorshipTopics, topic]);
                              } else {
                                setAlumniMentorshipTopics(alumniMentorshipTopics.filter(t => t !== topic));
                              }
                            }}
                          />
                          {alumniMentorshipTopics.includes(topic) && (
                            <svg className="w-3.5 h-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-surface-700 leading-snug">{topic}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && role === 'student' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="studentSchoolNumber" className="label">Okul Numarası</label>
                    <input
                      id="studentSchoolNumber"
                      type="text"
                      value={studentSchoolNumber}
                      onChange={(e) => {
                        setStudentSchoolNumber(e.target.value);
                        clearRegistryVerification();
                      }}
                      placeholder="1234"
                      required
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="currentGrade" className="label">Mevcut Sınıfı</label>
                    <select
                      id="currentGrade"
                      value={currentGrade}
                      onChange={(e) => {
                        setCurrentGrade(e.target.value);
                        clearRegistryVerification();
                      }}
                      required
                      className="input appearance-none bg-white"
                    >
                      <option value="">Seçiniz</option>
                      {STUDENT_GRADE_OPTIONS.map((grade) => (
                        <option
                          key={grade.value}
                          value={grade.value}
                          disabled={grade.disabled}
                          title={grade.disabled ? 'İlk etapta, sadece yeni mezunlarımıza YKS tercih süreci mentorluğu sağlamayı hedefliyoruz. Tercih süreci sonunda diğer sınıflarımız için de platformu kullanıma açacağız.' : undefined}
                        >
                          {grade.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-surface-500">
                      İlk etapta, sadece yeni mezunlarımıza YKS tercih süreci mentorluğu sağlamayı hedefliyoruz. Tercih süreci sonunda diğer sınıflarımız için de platformu kullanıma açacağız.
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="targetField" className="label">Sınava Girdiği Alan</label>
                  <select
                    id="targetField"
                    value={targetField}
                    onChange={(e) => setTargetField(e.target.value)}
                    required
                    className="input appearance-none bg-white"
                  >
                    <option value="">Seçiniz</option>
                    <option value="Sayısal">Sayısal</option>
                    <option value="Eşit Ağırlık">Eşit Ağırlık</option>
                    <option value="Sözel">Sözel</option>
                    <option value="Dil">Dil</option>
                  </select>
                </div>
              </div>
            )}

            {step === 4 && role === 'student' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div>
                  <label className="label">İlgi Duyduğu Bölümler (En fazla 4)</label>
                  <MultiSearchableSelect
                    id="targetDepartments"
                    options={allDepartments}
                    value={targetDepartments}
                    onChange={setTargetDepartments}
                    placeholder="Bölüm ara..."
                    maxSelections={4}
                  />
                </div>

                <div>
                  <label className="label">Hedef Üniversiteler</label>
                  <MultiSearchableSelect
                    id="targetUniversities"
                    options={allUniversities}
                    value={targetUniversities}
                    onChange={setTargetUniversities}
                    placeholder="Üniversite ara..."
                  />
                </div>

                <div>
                  <label className="label">Mentorluk Beklentisi</label>
                  <div className="space-y-2 mt-2">
                    {[
                      'Meslek ve Bölüm Seçimi',
                      'YKS Çalışma Düzeni ve Motivasyon',
                      'Üniversite, Staj ve Yurt Dışı',
                      'Girişimcilik ve Projeler',
                      'Sınav Stresi Yönetimi',
                      'Genel Fikir Alışverişi',
                    ].map(exp => (
                      <label key={exp} className="flex items-start gap-3 cursor-pointer group">
                        <div className="relative flex items-center justify-center w-5 h-5 mt-0.5 border rounded border-surface-300 group-hover:border-brand-500 bg-white transition-colors">
                          <input
                            type="checkbox"
                            className="absolute opacity-0 cursor-pointer"
                            checked={expectations.includes(exp)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setExpectations([...expectations, exp]);
                              } else {
                                setExpectations(expectations.filter(e => e !== exp));
                              }
                            }}
                          />
                          {expectations.includes(exp) && (
                            <svg className="w-3.5 h-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-surface-700 leading-snug">{exp}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3 mt-4 animate-in fade-in duration-300">
                <div className="rounded-2xl border border-surface-200 bg-surface-50 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <label htmlFor="phone" className="label">Telefon numarası</label>
                      <p className="mt-1 text-xs leading-5 text-surface-500">
                        Numara yalnızca hesap güvenliği için tutulur ve sadece yöneticiler tarafından görülebilir.
                      </p>
                    </div>
                    {phoneVerificationToken && <span className="badge bg-emerald-500/10 text-emerald-700">Doğrulandı</span>}
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value);
                        setPhoneVerificationToken('');
                        setPhoneCodeSent(false);
                      }}
                      placeholder="05xx xxx xx xx"
                      className="input flex-1 bg-white"
                      disabled={Boolean(phoneVerificationToken)}
                      required
                    />
                    {!phoneVerificationToken && (
                      <button
                        type="button"
                        onClick={sendPhoneCode}
                        disabled={phoneActionLoading || !phone || !email}
                        className="btn-secondary justify-center whitespace-nowrap"
                      >
                        {phoneActionLoading && !phoneCodeSent ? 'Gönderiliyor...' : phoneCodeSent ? 'Kodu yeniden gönder' : 'SMS kodu gönder'}
                      </button>
                    )}
                  </div>
                  {phoneCodeSent && !phoneVerificationToken && (
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={phoneCode}
                        onChange={(event) => setPhoneCode(event.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="SMS doğrulama kodu"
                        className="input flex-1 bg-white"
                      />
                      <button
                        type="button"
                        onClick={verifyPhoneCode}
                        disabled={phoneActionLoading || phoneCode.length < 4}
                        className="btn-primary justify-center whitespace-nowrap"
                      >
                        {phoneActionLoading ? 'Doğrulanıyor...' : 'Kodu doğrula'}
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-start gap-3">
                  <div className="relative flex items-center justify-center w-5 h-5 mt-0.5 border rounded border-surface-300 hover:border-brand-500 bg-white transition-colors">
                    <input
                      type="checkbox"
                      id="acceptedTerms"
                      required
                      className="absolute opacity-0 cursor-pointer w-full h-full z-10"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                    />
                    {acceptedTerms && (
                      <svg className="w-3.5 h-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <label htmlFor="acceptedTerms" className="text-sm text-surface-600 leading-snug cursor-pointer select-none">
                    <Link href="/kullanici-sozlesmesi" target="_blank" className="text-brand-500 hover:underline">Kullanıcı Sözleşmesi</Link>&apos;ni okudum ve kabul ediyorum.
                  </label>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="relative flex items-center justify-center w-5 h-5 mt-0.5 border rounded border-surface-300 hover:border-brand-500 bg-white transition-colors">
                    <input
                      type="checkbox"
                      id="acceptedKvkk"
                      required
                      className="absolute opacity-0 cursor-pointer w-full h-full z-10"
                      checked={acceptedKvkk}
                      onChange={(e) => setAcceptedKvkk(e.target.checked)}
                    />
                    {acceptedKvkk && (
                      <svg className="w-3.5 h-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <label htmlFor="acceptedKvkk" className="text-sm text-surface-600 leading-snug cursor-pointer select-none">
                    <Link href="/kvkk" target="_blank" className="text-brand-500 hover:underline">KVKK Aydınlatma Metni</Link>&apos;ni okudum ve kabul ediyorum.
                  </label>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 mt-4"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Kayıt oluşturuluyor...
                </span>
              ) : (
                step < 4 ? 'Devam Et' : 'Kayıt Ol'
              )}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-surface-500">
          Zaten hesabın var mı?{' '}
          <Link href="/giris" className="text-brand-400 hover:text-brand-300 font-medium">
            Giriş Yap
          </Link>
        </p>
      </div>
    </div>
  );
}
