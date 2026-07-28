'use client';

import { useState, useTransition } from 'react';
import type { Profile } from '@/types/database';
import { approveAlumni } from './actions';
import Image from 'next/image';
import { SiteNotice } from '@/components/ui/SiteNotice';

export function PendingAlumniList({ initialAlumni }: { initialAlumni: Profile[] }) {
  const [alumniList, setAlumniList] = useState<Profile[]>(initialAlumni);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (alumniList.length === 0) {
    return (
      <div className="py-12 text-center text-surface-500">
        Onay bekleyen mezun bulunmuyor.
      </div>
    );
  }

  const handleApprove = (id: string) => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await approveAlumni(id);
        if (res.success) {
          setAlumniList((prev) => prev.filter((a) => a.id !== id));
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Onay sırasında bir hata oluştu');
      }
    });
  };

  return (
    <div className="space-y-4">
      {error && (
        <SiteNotice type="error" message={error} onDismiss={() => setError(null)} />
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-200 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider">
              <th className="pb-3 pr-4">Mezun Bilgileri</th>
              <th className="pb-3 pr-4">Mezuniyet / Üniversite</th>
              <th className="pb-3 pr-4">Kayıt Tarihi</th>
              <th className="pb-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-200">
            {alumniList.map((alumni) => (
              <tr key={alumni.id}>
                <td className="py-4 pr-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center shrink-0 overflow-hidden border border-surface-200">
                      {alumni.avatar_url ? (
                        <Image src={alumni.avatar_url} alt={alumni.full_name} fill className="object-cover" />
                      ) : (
                        <span className="text-sm font-bold text-brand-700">
                          {alumni.full_name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-surface-900">{alumni.full_name}</p>
                      <p className="text-xs text-surface-500">{alumni.nickname ? `@${alumni.nickname}` : 'Nickname yok'}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 pr-4">
                  <p className="font-medium text-surface-900">{alumni.graduation_year || 'Belirtilmemiş'}</p>
                  <p className="text-xs text-surface-500 max-w-[200px] truncate">{alumni.university || 'Belirtilmemiş'}</p>
                </td>
                <td className="py-4 pr-4">
                  <p className="text-surface-700">{new Date(alumni.created_at).toLocaleDateString('tr-TR')}</p>
                </td>
                <td className="py-4 text-right">
                  <button
                    onClick={() => handleApprove(alumni.id)}
                    disabled={isPending}
                    className="btn-primary py-1.5 px-3 text-xs disabled:opacity-50"
                  >
                    Onayla
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
