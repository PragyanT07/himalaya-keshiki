import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import {
  createDispatchCategory,
  deleteDispatchCategory,
  updateDispatchCategory,
} from '../../services/api';
import type { CatalogCategoryRecord } from '../../types/api';

interface CategoriesCmsPanelProps {
  categories: CatalogCategoryRecord[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const CategoriesCmsPanel: React.FC<CategoriesCmsPanelProps> = ({
  categories,
  onRefresh,
  onToast,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [slug, setSlug] = useState('');
  const [groupType, setGroupType] = useState<'trekking-massif' | 'activity-category'>('trekking-massif');
  const [nameEn, setNameEn] = useState('');
  const [nameJa, setNameJa] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [sortOrder, setSortOrder] = useState(categories.length + 1);
  const [savingNew, setSavingNew] = useState(false);

  const [reassignModal, setReassignModal] = useState<{
    category: CatalogCategoryRecord;
    linkedCount: number;
    targetSlug: string;
  } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNew(true);
    try {
      const cleanSlug =
        slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
        nameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await createDispatchCategory({
        slug: cleanSlug,
        groupType,
        nameEn: nameEn.trim(),
        nameJa: nameJa.trim() || nameEn.trim(),
        subtitleEn: subtitleEn.trim(),
        subtitleJa: subtitleEn.trim(),
        descriptionEn: descriptionEn.trim(),
        heroImage: '',
        sortOrder,
        isActive: true,
      });
      await onRefresh();
      setShowCreate(false);
      setSlug('');
      setNameEn('');
      setNameJa('');
      setSubtitleEn('');
      setDescriptionEn('');
      onToast(`Created category "${nameEn.trim()}"`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to create category');
    } finally {
      setSavingNew(false);
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[idx];
    const swapWith = categories[targetIdx];
    await Promise.all([
      updateDispatchCategory(current.id, { sortOrder: swapWith.sortOrder }),
      updateDispatchCategory(swapWith.id, { sortOrder: current.sortOrder }),
    ]);
    await onRefresh();
    onToast('Reordered categories.');
  };

  const handleDelete = async (cat: CatalogCategoryRecord) => {
    try {
      await deleteDispatchCategory(cat.id);
      await onRefresh();
      onToast(`Deleted category "${cat.nameEn}"`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete failed';
      const fallbackTarget = categories.find((c) => c.id !== cat.id)?.slug ?? '';
      if (msg.includes('linked') && fallbackTarget) {
        const match = msg.match(/(\d+)\s+expedition/);
        setReassignModal({
          category: cat,
          linkedCount: match ? Number(match[1]) : 1,
          targetSlug: fallbackTarget,
        });
      } else {
        onToast(msg);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
            Categories &amp; Massifs ({categories.length})
          </h2>
          <p className="text-[13px] text-slate-500">
            Controls the Trekking in Nepal Massif sidebar, Activities dropdown, and Batch Upload category picker.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category / Massif</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Name (EN)</label>
              <input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Kanchenjunga & Makalu"
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Name (JA)</label>
              <input
                required
                value={nameJa}
                onChange={(e) => setNameJa(e.target.value)}
                placeholder="e.g. 五つの宝庫"
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Group Type</label>
              <select
                value={groupType}
                onChange={(e) =>
                  setGroupType(e.target.value as 'trekking-massif' | 'activity-category')
                }
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                <option value="trekking-massif">Trekking Massif (Trekking in Nepal)</option>
                <option value="activity-category">Activity Category (Activities)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated if blank"
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Subtitle / Altitude</label>
              <input
                value={subtitleEn}
                onChange={(e) => setSubtitleEn(e.target.value)}
                placeholder="e.g. 1,200m — 5,388m"
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">Description (EN)</label>
            <input
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              placeholder="Short corridor summary for mega-menu"
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingNew}
              className="rounded-md bg-[#0E1729] px-5 py-2 text-sm font-semibold text-white hover:bg-[#D9381E]"
            >
              {savingNew ? 'Creating...' : 'Create Category'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {categories.map((cat, idx) => (
          <CategoryEditorRow
            key={cat.id}
            category={cat}
            isFirst={idx === 0}
            isLast={idx === categories.length - 1}
            onMove={(dir) => void handleMove(idx, dir)}
            onSave={async (patch) => {
              await updateDispatchCategory(cat.id, patch);
              await onRefresh();
              onToast(`Saved "${patch.nameEn ?? cat.nameEn}"`);
            }}
            onDelete={() => void handleDelete(cat)}
          />
        ))}
      </div>

      {reassignModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0B111E]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl">
            <h3 className="font-serif text-xl font-semibold">
              Reassign {reassignModal.linkedCount} Linked Expedition(s)
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Choose which category should receive the expeditions currently assigned to{' '}
              <strong>{reassignModal.category.nameEn}</strong> before deleting it:
            </p>
            <select
              value={reassignModal.targetSlug}
              onChange={(e) =>
                setReassignModal({ ...reassignModal, targetSlug: e.target.value })
              }
              className="mt-4 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            >
              {categories
                .filter((c) => c.id !== reassignModal.category.id)
                .map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.nameEn} ({c.nameJa})
                  </option>
                ))}
            </select>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModal(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { category, targetSlug } = reassignModal;
                  setReassignModal(null);
                  await deleteDispatchCategory(category.id, targetSlug);
                  await onRefresh();
                  onToast(`Reassigned and deleted "${category.nameEn}"`);
                }}
                className="rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Reassign &amp; Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CategoryEditorRow: React.FC<{
  category: CatalogCategoryRecord;
  isFirst: boolean;
  isLast: boolean;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<Omit<CatalogCategoryRecord, 'id'>>) => Promise<void>;
  onDelete: () => void;
}> = ({ category, isFirst, isLast, onMove, onSave, onDelete }) => {
  const [nameEn, setNameEn] = useState(category.nameEn);
  const [nameJa, setNameJa] = useState(category.nameJa);
  const [subtitleEn, setSubtitleEn] = useState(category.subtitleEn);
  const [groupType, setGroupType] = useState(category.groupType);
  const [isActive, setIsActive] = useState(category.isActive);
  const [saving, setSaving] = useState(false);

  return (
    <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Name (EN)
          </label>
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="mt-1 w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm font-medium"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Name (JA)
          </label>
          <input
            value={nameJa}
            onChange={(e) => setNameJa(e.target.value)}
            className="mt-1 w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Subtitle / Elevation
          </label>
          <input
            value={subtitleEn}
            onChange={(e) => setSubtitleEn(e.target.value)}
            className="mt-1 w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Group ({category.slug})
          </label>
          <select
            value={groupType}
            onChange={(e) =>
              setGroupType(e.target.value as 'trekking-massif' | 'activity-category')
            }
            className="mt-1 w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
          >
            <option value="trekking-massif">Trekking Massif</option>
            <option value="activity-category">Activity Category</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Active</span>
        </label>
        <button
          type="button"
          disabled={isFirst}
          onClick={() => onMove(-1)}
          title="Move up"
          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={isLast}
          onClick={() => onMove(1)}
          title="Move down"
          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSave({
                nameEn,
                nameJa,
                subtitleEn,
                subtitleJa: subtitleEn,
                groupType,
                isActive,
              });
            } finally {
              setSaving(false);
            }
          }}
          className="inline-flex items-center gap-1 rounded-md bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D9381E]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? '...' : 'Save'}</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${category.nameEn}`}
          className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
