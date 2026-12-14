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
          ? 'right-3 bottom-12'
          : 'right-3 top-3';

  const badgeText = slotConfig.allowMultiple
    ? `Manage Gallery (${slotConfig.galleryUrls?.length ?? 0})`
    : 'Change Photo';

  return (
    <div className={`relative group/slot h-full w-full ${className}`}>
      {children}
      <div className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] ring-2 ring-inset ring-[#D9381E]/70 transition-all group-hover/slot:ring-[#E6B85C]" />
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openSlotEditor(slotConfig);
        }}
        className={`absolute z-40 inline-flex items-center gap-1.5 rounded-lg border border-[#C69214]/70 bg-[#0A1120]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all hover:scale-[1.03] hover:border-[#E6B85C] hover:bg-[#D9381E] ${posClasses}`}
      >
        <Camera className="h-3.5 w-3.5 text-[#E6B85C]" />
        <span>{badgeText}</span>
      </button>
    </div>
  );
};
