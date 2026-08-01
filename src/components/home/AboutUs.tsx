export function AboutUs() {
  return (
    <div className="mt-8 border-t border-surface-200 pt-8 pb-4 flex flex-col items-center justify-center text-center">
      <p className="text-sm font-medium text-surface-500 mb-6">
        2022 AFL mezunu mühendislik öğrencileri tarafından hazırlandı.
      </p>
      <div className="flex flex-col sm:flex-row gap-x-12 gap-y-6 text-sm text-surface-500">
        <div>
          <span className="block font-semibold text-surface-700 mb-1">Yazılım Geliştirme</span>
          <span>Kuzey Sınay, İbrahim Ayanoğlu</span>
        </div>
        <div>
          <span className="block font-semibold text-surface-700 mb-1">Güvenlik ve Test</span>
          <span>Ahmet Faruk Bilgin, Bilal Yıldırım, Yusuf Sami Akca</span>
        </div>
      </div>
    </div>
  );
}
