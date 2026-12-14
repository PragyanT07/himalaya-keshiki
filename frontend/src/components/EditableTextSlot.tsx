import React from 'react';
import { Pencil } from 'lucide-react';
import { type ActiveTextSlotConfig, useCurator } from '../context/CuratorContext';

interface EditableTextSlotProps extends ActiveTextSlotConfig {
  children: React.ReactNode;
  className?: string;
}

export const EditableTextSlot: React.FC<EditableTextSlotProps> = ({
  children,
  className = '',
  ...textConfig
}) => {
  const { isAuthenticated, textEditMode, openTextEditor } = useCurator();

  if (!isAuthenticated || !textEditMode) {
    return className ? <div className={className}>{children}</div> : <>{children}</>;
  }

  return (
    <div className={`relative group/text-slot rounded-lg p-2 -m-2 ring-1 ring-dashed ring-[#C69214]/70 transition-all hover:ring-[#E6B85C] ${className}`}>
      {children}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openTextEditor(textConfig);
        }}
        className="absolute right-2 top-2 z-40 inline-flex items-center gap-1.5 rounded-lg border border-[#C69214]/75 bg-[#0A1120]/95 px-2.5 py-1 text-xs font-semibold text-[#F5D076] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-[#C69214] hover:text-[#080B12]"
      >
        <Pencil className="h-3 w-3" />
        <span>Edit Text</span>
      </button>
    </div>
  );
};
