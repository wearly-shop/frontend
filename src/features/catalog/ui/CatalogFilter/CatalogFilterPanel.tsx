'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import {
  CATALOG_GENDER_FILTERS,
  CATALOG_GROUP_FILTERS,
  type CatalogGenderFilter,
  type CatalogGroupFilter,
} from '@/features/catalog/model/catalogFilters';
import { catalogFilterPanel } from '@/features/catalog/ui/catalogClasses';
import type { Brand, CatalogColor, CatalogSize, Subcategory } from '@/store/types';
import { useTranslation } from '@/i18n/useTranslation';

type FilterDraft = {
  gender: CatalogGenderFilter[];
  subcategory: string[];
  group: CatalogGroupFilter[];
  size: string[];
  color: string[];
  brand: string[];
  minPrice: string;
  maxPrice: string;
};

type CatalogFilterPanelProps = {
  isOpen: boolean;
  onClose: () => void;
  brands: Brand[];
  subcategories: Subcategory[];
  colors: CatalogColor[];
  sizes: CatalogSize[];
  selectedBrands: string[];
  selectedColors: string[];
  selectedSizes: string[];
  selectedSubcategories: string[];
  selectedGenders: CatalogGenderFilter[];
  selectedGroups: CatalogGroupFilter[];
  selectedMinPrice?: number;
  selectedMaxPrice?: number;
  onApply: (next: FilterDraft) => void;
};

type AccordionId = 'categories' | 'size' | 'color' | 'brand';

function toggleValue<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function withAllSelected<T extends string>(selected: T[], all: readonly T[]): T[] {
  return selected.length === 0 ? [...all] : selected;
}

function isEverySelected(selected: readonly string[], all: readonly string[]) {
  return all.length > 0 && all.every((value) => selected.includes(value));
}

function toggleAllValues<T extends string>(selected: T[], all: readonly T[]): T[] {
  return isEverySelected(selected, all) ? [] : [...all];
}

function AccordionIcon({ open }: { open: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={`size-5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      aria-hidden
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

function CheckMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      fill="none"
      className="size-3.5"
      aria-hidden
    >
      <path
        d="M3.5 8.2 6.4 11.2 12.5 4.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckboxControl({ checked }: { checked: boolean }) {
  return (
    <span
      className={`inline-flex size-5 shrink-0 items-center justify-center border ${
        checked ? 'border-black bg-black text-white' : 'border-black/35 bg-white text-transparent'
      }`}
      aria-hidden
    >
      <CheckMark />
    </span>
  );
}

export default function CatalogFilterPanel({
  isOpen,
  onClose,
  brands,
  subcategories,
  colors,
  sizes,
  selectedBrands,
  selectedColors,
  selectedSizes,
  selectedSubcategories,
  selectedGenders,
  selectedGroups,
  selectedMinPrice,
  selectedMaxPrice,
  onApply,
}: CatalogFilterPanelProps) {
  const { t, locale } = useTranslation();
  const [openSections, setOpenSections] = useState<Record<AccordionId, boolean>>({
    categories: false,
    size: false,
    color: false,
    brand: false,
  });
  const [draft, setDraft] = useState<FilterDraft>({
    gender: selectedGenders,
    subcategory: selectedSubcategories,
    group: selectedGroups,
    size: selectedSizes,
    color: selectedColors,
    brand: selectedBrands,
    minPrice: selectedMinPrice?.toString() ?? '',
    maxPrice: selectedMaxPrice?.toString() ?? '',
  });

  const brandIds = useMemo(() => brands.map((item) => String(item.id)), [brands]);
  const colorIds = useMemo(() => colors.map((item) => String(item.id)), [colors]);
  const sizeIds = useMemo(() => sizes.map((item) => String(item.id)), [sizes]);
  const subcategoryIds = useMemo(
    () => subcategories.map((item) => item.slug || String(item.id)),
    [subcategories],
  );

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    // Reset the draft from applied filters whenever the drawer opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft({
      gender: withAllSelected(selectedGenders, CATALOG_GENDER_FILTERS),
      subcategory: withAllSelected(selectedSubcategories, subcategoryIds),
      group: withAllSelected(selectedGroups, CATALOG_GROUP_FILTERS),
      size: withAllSelected(selectedSizes, sizeIds),
      color: withAllSelected(selectedColors, colorIds),
      brand: withAllSelected(selectedBrands, brandIds),
      minPrice: selectedMinPrice?.toString() ?? '',
      maxPrice: selectedMaxPrice?.toString() ?? '',
    });
    setOpenSections({
      categories: false,
      size: false,
      color: false,
      brand: false,
    });
  }, [
    isOpen,
    selectedGenders,
    selectedSubcategories,
    selectedGroups,
    selectedMinPrice,
    selectedMaxPrice,
    selectedSizes,
    selectedColors,
    selectedBrands,
    subcategoryIds,
    sizeIds,
    colorIds,
    brandIds,
  ]);

  const toggleSection = (id: AccordionId) => {
    setOpenSections((current) => ({ ...current, [id]: !current[id] }));
  };

  const setList = <K extends keyof FilterDraft>(key: K, value: FilterDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const clearAll = () => {
    const next: FilterDraft = {
      gender: [...CATALOG_GENDER_FILTERS],
      subcategory: subcategoryIds,
      group: [...CATALOG_GROUP_FILTERS],
      size: sizeIds,
      color: colorIds,
      brand: brandIds,
      minPrice: '',
      maxPrice: '',
    };
    setDraft(next);
    onApply(next);
  };

  const groupOptions: Array<{ value: CatalogGroupFilter; label: string }> = [
    { value: 'accessories', label: t.catalog.categoryGroups.accessories },
    { value: 'clothing', label: t.catalog.categoryGroups.clothing },
    { value: 'fragrances', label: t.catalog.categoryGroups.fragrances },
  ];

  return (
    <div
      className={`${catalogFilterPanel.overlay} ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        className={`${catalogFilterPanel.backdrop} ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        aria-label={t.catalog.closeFilters}
        onClick={onClose}
      />

      <aside
        className={`${catalogFilterPanel.aside} ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        role="dialog"
        aria-modal={isOpen}
        aria-label={t.catalog.filterAndSort}
      >
        <div className={catalogFilterPanel.header}>
          <h2 className={catalogFilterPanel.title}>{t.catalog.filterAndSort}</h2>
          <button
            type="button"
            className={catalogFilterPanel.closeBtn}
            onClick={onClose}
            aria-label={t.catalog.closeFilters}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="size-7"
              aria-hidden
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className={catalogFilterPanel.body}>
          <section className="border-b border-black/10 pb-4">
            <h3 className="m-0 mb-3 text-base font-medium text-black">
              {t.catalog.filterGroups.price}
            </h3>
            <div className="flex items-center gap-3">
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded border border-black/20 px-3">
                <span aria-hidden className="text-sm text-black/60">
                  {locale === 'uk' ? '₴' : '$'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t.catalog.minPrice}
                  placeholder={t.catalog.minPrice}
                  value={draft.minPrice}
                  onChange={(event) => setList('minPrice', event.target.value)}
                  className="h-10 w-full min-w-0 border-0 bg-transparent text-sm outline-none"
                />
              </label>
              <span aria-hidden className="text-black/50">
                —
              </span>
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded border border-black/20 px-3">
                <span aria-hidden className="text-sm text-black/60">
                  {locale === 'uk' ? '₴' : '$'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t.catalog.maxPrice}
                  placeholder={t.catalog.maxPrice}
                  value={draft.maxPrice}
                  onChange={(event) => setList('maxPrice', event.target.value)}
                  className="h-10 w-full min-w-0 border-0 bg-transparent text-sm outline-none"
                />
              </label>
            </div>
          </section>

          <section>
            <button
              type="button"
              className={catalogFilterPanel.accordionBtn}
              aria-expanded={openSections.categories}
              onClick={() => toggleSection('categories')}
            >
              {t.catalog.filterGroups.categories}
              <AccordionIcon open={openSections.categories} />
            </button>
            {openSections.categories ? (
              <ul className={catalogFilterPanel.optionList}>
                <li>
                  <label className={catalogFilterPanel.optionLabel}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={isEverySelected(draft.group, CATALOG_GROUP_FILTERS)}
                      onChange={() =>
                        setList('group', toggleAllValues(draft.group, CATALOG_GROUP_FILTERS))
                      }
                    />
                    <CheckboxControl
                      checked={isEverySelected(draft.group, CATALOG_GROUP_FILTERS)}
                    />
                    {t.catalog.selectAll}
                  </label>
                </li>
                {groupOptions.map((option) => (
                  <li key={option.value}>
                    <label className={catalogFilterPanel.optionLabel}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={draft.group.includes(option.value)}
                        onChange={() => setList('group', toggleValue(draft.group, option.value))}
                      />
                      <CheckboxControl checked={draft.group.includes(option.value)} />
                      {option.label}
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {sizes.length > 0 ? (
            <section>
              <button
                type="button"
                className={catalogFilterPanel.accordionBtn}
                aria-expanded={openSections.size}
                onClick={() => toggleSection('size')}
              >
                {t.catalog.filterGroups.size}
                <AccordionIcon open={openSections.size} />
              </button>
              {openSections.size ? (
                <ul className={catalogFilterPanel.optionList}>
                  <li>
                    <label className={catalogFilterPanel.optionLabel}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isEverySelected(draft.size, sizeIds)}
                        onChange={() => setList('size', toggleAllValues(draft.size, sizeIds))}
                      />
                      <CheckboxControl checked={isEverySelected(draft.size, sizeIds)} />
                      {t.catalog.selectAll}
                    </label>
                  </li>
                  {sizes.map((item) => {
                    const value = String(item.id);
                    return (
                      <li key={item.id}>
                        <label className={catalogFilterPanel.optionLabel}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={draft.size.includes(value)}
                            onChange={() => setList('size', toggleValue(draft.size, value))}
                          />
                          <CheckboxControl checked={draft.size.includes(value)} />
                          {item.name}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          ) : null}

          {colors.length > 0 ? (
            <section>
              <button
                type="button"
                className={catalogFilterPanel.accordionBtn}
                aria-expanded={openSections.color}
                onClick={() => toggleSection('color')}
              >
                {t.catalog.filterGroups.color}
                <AccordionIcon open={openSections.color} />
              </button>
              {openSections.color ? (
                <ul className={catalogFilterPanel.optionList}>
                  <li>
                    <label className={catalogFilterPanel.optionLabel}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isEverySelected(draft.color, colorIds)}
                        onChange={() => setList('color', toggleAllValues(draft.color, colorIds))}
                      />
                      <CheckboxControl checked={isEverySelected(draft.color, colorIds)} />
                      {t.catalog.selectAll}
                    </label>
                  </li>
                  {colors.map((item) => {
                    const value = String(item.id);
                    return (
                      <li key={item.id}>
                        <label className={catalogFilterPanel.optionLabel}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={draft.color.includes(value)}
                            onChange={() => setList('color', toggleValue(draft.color, value))}
                          />
                          <CheckboxControl checked={draft.color.includes(value)} />
                          {item.name}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          ) : null}

          {brands.length > 0 ? (
            <section>
              <button
                type="button"
                className={catalogFilterPanel.accordionBtn}
                aria-expanded={openSections.brand}
                onClick={() => toggleSection('brand')}
              >
                {t.catalog.filterGroups.brand}
                <AccordionIcon open={openSections.brand} />
              </button>
              {openSections.brand ? (
                <ul className={catalogFilterPanel.optionList}>
                  <li>
                    <label className={catalogFilterPanel.optionLabel}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isEverySelected(draft.brand, brandIds)}
                        onChange={() => setList('brand', toggleAllValues(draft.brand, brandIds))}
                      />
                      <CheckboxControl checked={isEverySelected(draft.brand, brandIds)} />
                      {t.catalog.selectAll}
                    </label>
                  </li>
                  {brands.map((item) => {
                    const value = String(item.id);
                    return (
                      <li key={item.id}>
                        <label className={catalogFilterPanel.optionLabel}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={draft.brand.includes(value)}
                            onChange={() => setList('brand', toggleValue(draft.brand, value))}
                          />
                          <CheckboxControl checked={draft.brand.includes(value)} />
                          {item.name}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>

        <div className={catalogFilterPanel.footer}>
          <button
            type="button"
            className={catalogFilterPanel.applyBtn}
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {t.catalog.applyFilters}
          </button>
          <button type="button" className={catalogFilterPanel.clearBtn} onClick={clearAll}>
            {t.catalog.clearFilters}
          </button>
        </div>
      </aside>
    </div>
  );
}
