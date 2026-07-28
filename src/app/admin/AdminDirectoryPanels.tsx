'use client';

import { useMemo, useState } from 'react';
import type { AlumniRegistryEntry, Profile } from '@/types/database';
import { ROLE_LABELS } from '@/lib/utils';

export type AdminDirectoryUser = Pick<
  Profile,
  'id' | 'full_name' | 'role' | 'student_number' | 'university' | 'department' | 'graduation_year'
>;

export type AdminRegistryEntry = AlumniRegistryEntry & {
  has_account: boolean;
};

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase('tr-TR');
}

function includesSearch(value: unknown, query: string) {
  if (!query || value === null || value === undefined) return false;
  return String(value).toLocaleLowerCase('tr-TR').includes(query);
}

export function AdminDirectoryPanels({
  users,
  registryEntries,
}: {
  users: AdminDirectoryUser[];
  registryEntries: AdminRegistryEntry[];
}) {
  const [userQuery, setUserQuery] = useState('');
  const [registryQuery, setRegistryQuery] = useState('');

  const filteredUsers = useMemo(() => {
    const query = normalizeSearch(userQuery);
    if (!query) return users;
    return users.filter((user) =>
      [
        user.full_name,
        user.student_number,
        user.university,
        user.department,
        user.graduation_year,
      ].some((value) => includesSearch(value, query)),
    );
  }, [userQuery, users]);

  const filteredRegistry = useMemo(() => {
    const query = normalizeSearch(registryQuery);
    if (!query) return registryEntries;
    return registryEntries.filter((entry) =>
      [
        entry.full_name,
        entry.student_number,
        entry.field_of_study,
        entry.graduation_year,
      ].some((value) => includesSearch(value, query)),
    );
  }, [registryEntries, registryQuery]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card flex h-[26rem] flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-surface-900">Kullanıcı Ara</h2>
          <p className="mt-1 text-sm text-surface-500">
            {filteredUsers.length} / {users.length} kullanıcı gösteriliyor.
          </p>
        </div>
        <input
          value={userQuery}
          onChange={(event) => setUserQuery(event.target.value)}
          className="input"
          placeholder="İsim, e-posta, okul no, okul veya bölüm ara..."
        />
        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-surface-100">
          {filteredUsers.length > 0 ? (
            <div className="divide-y divide-surface-100">
              {filteredUsers.map((user) => (
                <div key={user.id} className="grid min-h-16 grid-cols-[1fr_auto] items-center gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-surface-900">{user.full_name || 'İsimsiz kullanıcı'}</p>
                    <p className="mt-0.5 truncate text-xs text-surface-500">
                      {[user.student_number, user.department].filter(Boolean).join(' · ') || user.id}
                    </p>
                  </div>
                  <span className="badge badge-neutral shrink-0 text-xs">{ROLE_LABELS[user.role] || user.role}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center px-4 text-center text-sm text-surface-500">
              Bu aramayla kullanıcı bulunamadı.
            </div>
          )}
        </div>
      </section>

      <section className="card flex h-[26rem] flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-surface-900">Mezun Veri Tabanı</h2>
          <p className="mt-1 text-sm text-surface-500">
            {filteredRegistry.length} / {registryEntries.length} mezun kaydı gösteriliyor.
          </p>
        </div>
        <input
          value={registryQuery}
          onChange={(event) => setRegistryQuery(event.target.value)}
          className="input"
          placeholder="İsim, öğrenci numarası, alan veya mezuniyet yılı ara..."
        />
        <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-surface-100">
          {filteredRegistry.length > 0 ? (
            <table className="w-full min-w-[560px] text-sm">
              <thead className="sticky top-0 z-10 bg-surface-50">
                <tr className="border-b border-surface-200 text-left text-xs text-surface-500">
                  <th className="px-4 py-3 font-medium">Öğr. No</th>
                  <th className="px-4 py-3 font-medium">Ad Soyad</th>
                  <th className="px-4 py-3 font-medium">Alan</th>
                  <th className="px-4 py-3 font-medium">Mezuniyet</th>
                  <th className="px-4 py-3 font-medium">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {filteredRegistry.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 text-surface-700">{entry.student_number}</td>
                    <td className="px-4 py-3 font-medium text-surface-900">{entry.full_name}</td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-xs text-surface-500">{entry.field_of_study}</td>
                    <td className="px-4 py-3 text-surface-700">{entry.graduation_year}</td>
                    <td className="px-4 py-3">
                      {entry.has_account ? (
                        <span className="badge badge-brand text-xs">Hesap Oluşturdu</span>
                      ) : (
                        <span className="badge badge-neutral text-xs">Bekliyor</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center px-4 text-center text-sm text-surface-500">
              Bu aramayla mezun kaydı bulunamadı.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
