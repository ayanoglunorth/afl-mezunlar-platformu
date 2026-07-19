'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { normalizeTurkishName, parseStudentNumber } from '@/lib/csv-parser';
import universitiesData from '@/lib/universities.json';

type Role = 'student' | 'alumni';

const CompanyAutocomplete = ({ 
  value, 
  logo,
  onChange 
}: { 
  value: string, 
  logo: string,
  onChange: (name: string, logo: string) => void 
}) => {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query || query === value) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data);
        }
      } catch (err) {
        console.error('Clearbit API error', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, value]);

  return (
    <div className="relative">
      <div className="relative">
        {logo && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded overflow-hidden bg-surface-100 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" className="w-full h-full object-contain" />
          </div>
        )}
        <input
          type="text"
          className={`input ${logo ? 'pl-11' : ''}`}
          placeholder="Örn: Google, Aselsan, Trendyol..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            if (!e.target.value) onChange('', '');
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          required
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <svg className="animate-spin h-4 w-4 text-surface-400" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white border border-surface-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {suggestions.map((company) => (
            <li
              key={company.domain}
              className="px-4 py-2 hover:bg-surface-50 cursor-pointer flex items-center gap-3"
              onClick={() => {
                setQuery(company.name);
                onChange(company.name, company.logo);
                setIsOpen(false);
              }}
            >
              {company.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={company.logo} alt="" className="w-6 h-6 rounded object-contain bg-surface-100" />
              ) : (
                <div className="w-6 h-6 rounded bg-surface-100" />
              )}
              <div>
                <div className="text-sm font-medium text-surface-900">{company.name}</div>
                <div className="text-xs text-surface-500">{company.domain}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const SearchableSelect = ({ options, value, onChange, placeholder, id }: { options: string[], value: string, onChange: (v: string) => void, placeholder: string, id: string }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredOptions = query === ''
    ? options
    : options.filter(option => option.toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR')));

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        className="input"
        placeholder={placeholder}
        value={isOpen ? query : value}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          onChange(''); // clear selected value when typing
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          setTimeout(() => {
            setIsOpen(false);
            if (!value) setQuery(''); // Reset query if nothing selected
          }, 200);
        }}
        required
      />
      {isOpen && filteredOptions.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white border border-surface-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filteredOptions.map((option) => (
            <li
              key={option}
              className="px-4 py-2 hover:bg-surface-50 cursor-pointer text-sm text-surface-700"
              onClick={() => {
                onChange(option);
                setQuery('');
                setIsOpen(false);
              }}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const MultiSearchableSelect = ({ options, value, onChange, placeholder, id, maxSelections }: { options: string[], value: string[], onChange: (v: string[]) => void, placeholder: string, id: string, maxSelections?: number }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredOptions = query === ''
    ? options.filter(o => !value.includes(o))
    : options.filter(o => !value.includes(o) && o.toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR')));

  const handleSelect = (option: string) => {
    if (maxSelections && value.length >= maxSelections) return;
    onChange([...value, option]);
    setQuery('');
    setIsOpen(false);
  };

  const handleRemove = (option: string) => {
    onChange(value.filter(v => v !== option));
  };

  return (
    <div className="relative">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {value.map(v => (
            <span key={v} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-50 text-brand-700 text-sm">
              {v}
              <button type="button" onClick={() => handleRemove(v)} className="hover:text-brand-900">&times;</button>
            </span>
          ))}
        </div>
      )}
      {(!maxSelections || value.length < maxSelections) && (
        <input
          id={id}
          type="text"
          className="input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          required={value.length === 0}
        />
      )}
      {isOpen && filteredOptions.length > 0 && (!maxSelections || value.length < maxSelections) && (
        <ul className="absolute z-10 w-full mt-1 bg-white border border-surface-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filteredOptions.map((option) => (
            <li
              key={option}
              className="px-4 py-2 hover:bg-surface-50 cursor-pointer text-sm text-surface-700"
              onClick={() => handleSelect(option)}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const allUniversities = Object.keys(universitiesData);
const allDepartments = Array.from(new Set(
  Object.values(universitiesData).flatMap(faculties =>
    Object.values(faculties).flatMap(deps => deps)
  )
)).sort((a, b) => a.localeCompare(b, 'tr-TR'));

export default function RegisterPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [role, setRole] = useState<Role>('student');

  const handleNextOrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    } else {
      handleRegister();
    }
  };
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [mentorshipCapacity, setMentorshipCapacity] = useState(1);
  const [alumniMentorshipTopics, setAlumniMentorshipTopics] = useState<string[]>([]);

  // Student states
  const [currentGrade, setCurrentGrade] = useState('');
  const [targetField, setTargetField] = useState('');
  const [targetDepartments, setTargetDepartments] = useState<string[]>([]);
  const [targetUniversities, setTargetUniversities] = useState<string[]>([]);
  const [expectations, setExpectations] = useState<string[]>([]);
  const [studentSchoolNumber, setStudentSchoolNumber] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleRegister() {
    setError('');
    setLoading(true);

    try {
      // If alumni, verify against alumni registry first
      if (role === 'alumni') {
        let registryEntry = null;

        if (forgotSchoolNumber) {
          if (!graduationYear || graduationYear.length !== 4) {
            setError('Lütfen geçerli bir mezuniyet yılı giriniz.');
            setLoading(false);
            return;
          }

          const normalizedInput = normalizeTurkishName(fullName);
          const { data: registryEntries, error: registryError } = await supabase
            .from('alumni_registry')
            .select('*')
            .eq('full_name_normalized', normalizedInput)
            .eq('graduation_year', parseInt(graduationYear, 10));

          if (registryError || !registryEntries || registryEntries.length === 0) {
            setError('Belirtilen isim ve mezuniyet yılına ait kayıt bulunamadı. Lütfen isminizi tam kimliğinizdeki gibi yazdığınızdan emin olun.');
            setLoading(false);
            return;
          }

          if (registryEntries.length > 1) {
            setError('Aynı isim ve yılda birden fazla mezun bulundu. Lütfen yönetici ile iletişime geçin.');
            setLoading(false);
            return;
          }

          registryEntry = registryEntries[0];
        } else {
          const constructedStudentNumber = `${graduationYear}${schoolNumber}`;
          const parsed = parseStudentNumber(constructedStudentNumber);
          if (!parsed) {
            setError('Geçersiz mezuniyet yılı veya okul numarası formatı.');
            setLoading(false);
            return;
          }

          // Check alumni registry
          const { data: registryEntries, error: registryError } = await supabase
            .from('alumni_registry')
            .select('*')
            .eq('student_number', parsed.studentNumber);

          if (registryError || !registryEntries || registryEntries.length === 0) {
            setError('Öğrenci numaranız mezun veri tabanında bulunamadı. Lütfen yönetici ile iletişime geçin.');
            setLoading(false);
            return;
          }

          registryEntry = registryEntries[0];

          // Check name match (normalized)
          const normalizedInput = normalizeTurkishName(fullName);
          const normalizedRegistry = normalizeTurkishName(registryEntry.full_name);

          if (normalizedInput !== normalizedRegistry) {
            setError('İsim ve öğrenci numarası eşleşmiyor. Lütfen mezun veri tabanındaki bilgilerinizle (tam kimlik isminiz) kayıt olun.');
            setLoading(false);
            return;
          }
        }

        // Check if already claimed
        if (registryEntry.is_claimed) {
          setError('Bu kayıt zaten başka bir hesap tarafından kullanılmış.');
          setLoading(false);
          return;
        }

        // Register with Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName.toUpperCase(),
              role: 'alumni',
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

        if (authData.user) {
          // Update profile with alumni data
          await supabase
            .from('profiles')
            .update({
              student_number: registryEntry.student_number,
              graduation_year: registryEntry.graduation_year,
              field_of_study: registryEntry.field_of_study,
              university: selectedUniversity,
              department: selectedDepartment,
              education_status: educationStatus,
              is_working: isWorking,
              company_name: isWorking ? companyName : null,
              company_logo: isWorking ? companyLogo : null,
              linkedin_url: linkedinUrl || null,
              mentorship_capacity: mentorshipCapacity,
              mentorship_topics: alumniMentorshipTopics,
              is_verified: true,
            })
            .eq('id', authData.user.id);

          // Mark registry entry as claimed
          await supabase
            .from('alumni_registry')
            .update({
              is_claimed: true,
              claimed_by: authData.user.id,
            })
            .eq('id', registryEntry.id);
        }
      } else {
        // Student registration
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName.toUpperCase(),
              role: 'student',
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

        if (authData.user) {
          await supabase
            .from('profiles')
            .update({
              student_number: studentSchoolNumber,
              current_grade: currentGrade,
              field_of_study: targetField,
              interests: targetDepartments,
              target_universities: targetUniversities,
              mentorship_expectations: expectations,
            })
            .eq('id', authData.user.id);
        }
      }

      router.push('/email-dogrulama');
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
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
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
                    onChange={(e) => setFullName(e.target.value.toLocaleUpperCase('tr-TR'))}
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
                  <label htmlFor="email" className="label">E-posta</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@email.com"
                    required
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="label">Şifre</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    required
                    minLength={6}
                    className="input"
                  />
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
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2022"
                      required
                      min={1900}
                      max={2100}
                      className="input"
                    />
                  </div>
                  {!forgotSchoolNumber && (
                    <div>
                      <label htmlFor="schoolNumber" className="label">Okul Numarası</label>
                      <input
                        id="schoolNumber"
                        type="number"
                        value={schoolNumber}
                        onChange={(e) => setSchoolNumber(e.target.value)}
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
                    Okul numaramı hatırlamıyorum
                  </label>
                </div>

                <div>
                  <label htmlFor="university" className="label">Şu Anki Üniversite</label>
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
                      {Object.keys((universitiesData as any)[selectedUniversity] || {}).map(fac => (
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
                      {((universitiesData as any)[selectedUniversity]?.[selectedFaculty] || []).map((dep: string) => (
                        <option key={dep} value={dep}>{dep}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {step === 4 && role === 'alumni' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300 fade-in">
                <div>
                  <label htmlFor="educationStatus" className="label">Eğitim Durumu</label>
                  <select
                    id="educationStatus"
                    value={educationStatus}
                    onChange={(e) => setEducationStatus(e.target.value)}
                    required
                    className="input appearance-none bg-white"
                  >
                    <option value="">Seçiniz</option>
                    <option value="Lisans Öğrencisi">Lisans Öğrencisi</option>
                    <option value="Yüksek Lisans / Doktora">Yüksek Lisans / Doktora</option>
                    <option value="Mezun">Mezun</option>
                  </select>
                </div>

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
                  <div className="animate-in slide-in-from-top-2 duration-200">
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

                <div>
                  <label htmlFor="mentorshipCapacity" className="label">Mentörlük Kapasitesi</label>
                  <select
                    id="mentorshipCapacity"
                    value={mentorshipCapacity}
                    onChange={(e) => setMentorshipCapacity(parseInt(e.target.value))}
                    required
                    className="input appearance-none bg-white"
                  >
                    <option value={1}>1 Öğrenci</option>
                    <option value={2}>2 Öğrenci</option>
                    <option value={3}>3 Öğrenci</option>
                  </select>
                  <p className="text-xs text-surface-500 mt-1">Aynı anda en fazla kaç öğrenciye mentörlük yapabilirsiniz?</p>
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
                      onChange={(e) => setStudentSchoolNumber(e.target.value)}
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
                      onChange={(e) => setCurrentGrade(e.target.value)}
                      required
                      className="input appearance-none bg-white"
                    >
                      <option value="">Seçiniz</option>
                      <option value="9. Sınıf">9. Sınıf</option>
                      <option value="10. Sınıf">10. Sınıf</option>
                      <option value="11. Sınıf">11. Sınıf</option>
                      <option value="12. Sınıf">12. Sınıf</option>
                      <option value="Mezun">Mezun</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="targetField" className="label">Sınava Gireceği Alan</label>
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
                      'Meslek ve bölüm seçimi konusunda kararsızlık yaşıyorum',
                      'YKS çalışma düzeni, motivasyon ve programlama desteği',
                      'Üniversite hayatı, yurt dışı imkanları ve stajlar hakkında vizyon',
                      'Sınav stresi ve psikolojik süreç yönetimi'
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
