import { Search, X, Check } from 'lucide-react';
import { FarmMarketArt } from './FarmMarketArt';
import { animalArt, cropArt, itemArt } from '../mobile/FarmArtRegistry';
import type { KhoTabType } from './KhoModal';

const tabs = [
  ['crop', 'Hạt giống', cropArt('carrot', 'seed_item')],
  ['fertilizer', 'Phân bón', itemArt('fertilizer_growth_normal')],
  ['animal', 'Vật nuôi', animalArt('chicken')],
  ['feed', 'Thức ăn', itemArt('feed_normal')],
  ['egg', 'Trứng', itemArt('chicken_egg')],
] as const;

export const searchKey = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

type Props = {
  tab: KhoTabType;
  select(id: KhoTabType): void;
  query: string;
  search(value: string): void;
  count: number;
  affordable?: boolean;
  toggleAffordable?(): void;
};

export function MarketNav({ tab, select, query, search, count, affordable, toggleAffordable }: Props) {
  const shop = !!toggleAffordable;
  const label = tabs.find(([key]) => key === tab)![1].toLowerCase();
  return (
    <>
      <nav
        className={shop ? 'farm-market-tabs farm-market-tabs--four' : 'farm-market-tabs'}
        aria-label={shop ? 'Nhóm hàng' : 'Ngăn kho'}
      >
        {tabs.map(
          ([id, name, art]) =>
            !(shop && id === 'egg') && (
              <button
                type="button"
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  if (tab !== id) {
                    search('');
                    select(id);
                  }
                }}
              >
                <FarmMarketArt enabled art={art} />
                <span>{name}</span>
              </button>
            ),
        )}
      </nav>
      <div className="farm-finder">
        <div>
          <Search size={16} aria-hidden />
          <input
            type="search"
            value={query}
            aria-label={`Tìm ${label}`}
            placeholder={`Tìm ${label}`}
            onChange={(e) => search(e.currentTarget.value)}
          />
          {query && (
            <button type="button" aria-label="Xóa tìm kiếm" onClick={() => search('')}>
              <X size={15} />
            </button>
          )}
        </div>
        {shop && (
          <button type="button" aria-pressed={affordable} onClick={toggleAffordable}>
            {affordable && <Check size={14} />} Mua được
          </button>
        )}
        <output aria-label="Số loại tìm thấy">{count} loại</output>
      </div>
    </>
  );
}

export function EmptySearch({ reset }: { reset(): void }) {
  return (
    <div className="farm-no-results">
      <Search size={24} aria-hidden />
      <p>Không có vật phẩm phù hợp trong nhóm này.</p>
      <button type="button" onClick={reset}>
        Xóa bộ lọc
      </button>
    </div>
  );
}
