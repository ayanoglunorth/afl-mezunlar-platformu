import { LoginForm } from '@/components/auth/LoginForm';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Giriş Yap | AFL Mezunlar Platformu',
  description: 'AFL Mezunlar ve Öğrenci platformuna giriş yapın.',
};

export default function LoginPage() {
  return (
    <div className="w-full">
      <LoginForm />
    </div>
  );
}
