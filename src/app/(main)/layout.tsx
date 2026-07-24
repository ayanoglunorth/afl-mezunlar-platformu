import { Navbar } from '@/components/layout/Navbar';
import { RouteTransition } from '@/components/layout/RouteTransition';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-transparent">
      <Navbar />
      <main className="flex-1 pt-[72px]">
        <div className="p-6 lg:p-8 max-w-6xl mx-auto">
          <RouteTransition>{children}</RouteTransition>
        </div>
      </main>
    </div>
  );
}
