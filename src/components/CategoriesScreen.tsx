import React from 'react';
import {
  BookOpen,
  Cpu,
  GraduationCap,
  Home as HomeIcon,
  Laptop,
  Package,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { INHA_CATEGORIES, INHA_DEPARTMENTS } from '../lib/seedData';
import { Item } from '../types/market';

interface CategoriesScreenProps {
  items: Item[];
  onPickCategory: (category: string) => void;
  onPickDepartment: (department: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  전체: <Sparkles className="h-5 w-5" />,
  전공서적: <BookOpen className="h-5 w-5" />,
  '실습기자재/키트': <Cpu className="h-5 w-5" />,
  '원룸/자취': <HomeIcon className="h-5 w-5" />,
  '실습기자재/의류': <Shirt className="h-5 w-5" />,
  '과잠/굿즈': <GraduationCap className="h-5 w-5" />,
  '디지털/전자기기': <Laptop className="h-5 w-5" />,
  '생활/기타': <Package className="h-5 w-5" />,
};

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  items,
  onPickCategory,
  onPickDepartment,
}) => {
  const countForCategory = (cat: string) =>
    cat === '전체' ? items.length : items.filter((i) => i.category === cat).length;

  return (
    <div className="min-h-screen bg-[#F8F9FC] pb-24">
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <h1 className="text-base font-extrabold text-slate-900">카테고리 & 학과별 장터</h1>
          <span className="text-xs font-semibold text-slate-500">
            총 {items.length}개 매물
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-5">
        {/* Category Grid */}
        <section>
          <h2 className="mb-3 text-sm font-extrabold text-slate-900">물품 카테고리</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {INHA_CATEGORIES.map((category) => {
              const count = countForCategory(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onPickCategory(category)}
                  className="flex flex-col items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-all hover:border-[#4F46E5] hover:shadow-sm active:scale-[0.98]"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                    {CATEGORY_ICONS[category] || <Package className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{category}</div>
                    <div className="mt-0.5 font-mono-num text-xs font-semibold text-slate-500">
                      {count}건
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Department Explorer */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">인하공전 학과별 전공장터</h2>
            <span className="text-xs font-semibold text-[#4F46E5]">학과 선택 시 바로 필터</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {INHA_DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => onPickDepartment(dept)}
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-700 transition-colors hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
              >
                {dept}
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
