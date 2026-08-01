import { Code, ShieldCheck } from '@phosphor-icons/react/dist/ssr';

export function AboutUs() {
  return (
    <div className="w-full rounded-2xl border border-surface-200 bg-white p-8 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mt-12 transition-all hover:border-surface-300">
      <div className="text-center mb-10">
        <h2 className="text-2xl font-bold tracking-tight text-surface-900">Hakkımızda</h2>
        <p className="mt-3 text-base text-surface-600 font-medium">
          Bu platform, <span className="text-brand-700 font-semibold">2022 AFL mezunu</span> mühendislik öğrencileri tarafından sevgiyle hazırlanmıştır.
        </p>
      </div>

      <div className="grid gap-10 sm:grid-cols-2 max-w-3xl mx-auto">
        <div className="flex flex-col items-center text-center group">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 mb-5 transition-transform group-hover:scale-110 group-hover:bg-brand-100">
            <Code className="h-6 w-6" weight="duotone" />
          </div>
          <h3 className="text-lg font-bold text-surface-900 mb-3">Yazılım Geliştirme</h3>
          <ul className="space-y-2 text-surface-600 font-medium">
            <li>Kuzey Sınay</li>
            <li>İbrahim Ayanoğlu</li>
          </ul>
        </div>

        <div className="flex flex-col items-center text-center group">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 mb-5 transition-transform group-hover:scale-110 group-hover:bg-brand-100">
            <ShieldCheck className="h-6 w-6" weight="duotone" />
          </div>
          <h3 className="text-lg font-bold text-surface-900 mb-3">Güvenlik ve Test</h3>
          <ul className="space-y-2 text-surface-600 font-medium">
            <li>Ahmet Faruk Bilgin</li>
            <li>Bilal Yıldırım</li>
            <li>Yusuf Sami Akca</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
