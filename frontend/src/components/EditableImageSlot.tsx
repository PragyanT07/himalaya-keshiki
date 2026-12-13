import React from 'react';
import { Camera } from 'lucide-react';
import { type ActivePhotoSlotConfig, useCurator } from '../context/CuratorContext';

interface EditableImageSlotProps extends ActivePhotoSlotConfig {
  children: React.ReactNode;
  className?: string;
  badgePosition?: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';
}

export const EditableImageSlot: React.FC<EditableImageSlotProps> = ({
  children,
  className = '',
  badgePosition = 'top-right',
  ...slotConfig
}) => {
  const { isAuthenticated, photoEditMode, openSlotEditor } = useCurator();

  if (!isAuthenticated || !photoEditMode) {
    return className ? <div className={className}>{children}</div> : <>{children}</>;
  }

  const posClasses =
    badgePosition === 'top-left'
      ? 'left-3 top-3'
      : badgePosition === 'bottom-left'
        ? 'left-3 bottom-3'
        : badgePosition === 'bottom-right'
          ? 'right-3 bottom-3'
          : 'right-3 top-3';

  const badgeText = slotConfig.allowMultiple
    ? `Manage Gallery (${slotConfig.galleryUrls?.length ?? 0})`
    : 'Change Photo';

  return (
    <div className={`relative group/slot ${className}`}>
      {children}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-inset ring-[#D9381E]/60 transition-all group-hover/slot:ring-[#D9381E]" />
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openSlotEditor(slotConfig);
        }}
        className={`absolute z-30 inline-flex items-center gap-1.5 rounded-md bg-[#0E1729]/90 px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg ring-1 ring-[#C69214]/60 backdrop-blur-md transition-colors hover:bg-[#D9381E] ${posClasses}`}
      >
        <Camera className="h-3.5 w-3.5 text-[#E6B85C]" />
        <span>{badgeText}</span>
      </button>
    </div>
  );
};
