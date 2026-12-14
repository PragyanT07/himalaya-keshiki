import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getDevSession,
  getDispatchSession,
  type MediaSlotTargetType,
} from '../services/api';

export interface ActivePhotoSlotConfig {
  label: string;
  targetType: MediaSlotTargetType;
  targetId: string;
  fieldKey?: string;
  slotKind?: 'hero' | 'gallery' | 'card' | 'avatar';
  currentUrl?: string;
  galleryUrls?: string[];
  allowMultiple?: boolean;
  regionId?: string;
  onUpdated?: (result: Record<string, unknown>) => void;
}

export interface TextSlotField {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
}

export interface ActiveTextSlotConfig {
  label: string;
  sectionKey: string;
  existingData?: Record<string, unknown>;
  fields: TextSlotField[];
  onUpdated?: (updatedData: Record<string, unknown>) => void;
}

interface CuratorContextValue {
  isAuthenticated: boolean;
  sessionSource: 'dispatch' | 'dev' | null;
  photoEditMode: boolean;
  setPhotoEditMode: (v: boolean) => void;
  togglePhotoEditMode: () => void;
  textEditMode: boolean;
  setTextEditMode: (v: boolean) => void;
  toggleTextEditMode: () => void;
  draftStatus: 'DRAFT' | null;
  setDraftStatus: (status: 'DRAFT' | null) => void;
  activeSlot: ActivePhotoSlotConfig | null;
  openSlotEditor: (config: ActivePhotoSlotConfig) => void;
  closeSlotEditor: () => void;
  activeTextSlot: ActiveTextSlotConfig | null;
  openTextEditor: (config: ActiveTextSlotConfig) => void;
  closeTextEditor: () => void;
  refreshAuth: () => void;
}

const CuratorContext = createContext<CuratorContextValue | null>(null);

export const CuratorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionSource, setSessionSource] = useState<'dispatch' | 'dev' | null>(null);
  const [photoEditMode, setPhotoEditMode] = useState(false);
  const [textEditMode, setTextEditMode] = useState(false);
  const [draftStatus, setDraftStatus] = useState<'DRAFT' | null>(null);
  const [activeSlot, setActiveSlot] = useState<ActivePhotoSlotConfig | null>(null);
  const [activeTextSlot, setActiveTextSlot] = useState<ActiveTextSlotConfig | null>(null);

  const refreshAuth = useCallback(() => {
    const dispatch = getDispatchSession();
    if (dispatch?.token) {
      setSessionSource('dispatch');
      return;
    }
    const dev = getDevSession();
    if (dev?.token) {
      setSessionSource('dev');
      return;
    }
    setSessionSource(null);
    setPhotoEditMode(false);
    setTextEditMode(false);
    setActiveSlot(null);
    setActiveTextSlot(null);
  }, []);

  useEffect(() => {
    refreshAuth();
    const handleStorage = () => refreshAuth();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('hk-auth-changed', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('hk-auth-changed', handleStorage);
    };
  }, [refreshAuth]);

  const togglePhotoEditMode = useCallback(() => {
    setPhotoEditMode((prev) => !prev);
  }, []);

  const toggleTextEditMode = useCallback(() => {
    setTextEditMode((prev) => !prev);
  }, []);

  const openSlotEditor = useCallback((config: ActivePhotoSlotConfig) => {
    setActiveSlot(config);
  }, []);

  const closeSlotEditor = useCallback(() => {
    setActiveSlot(null);
  }, []);

  const openTextEditor = useCallback((config: ActiveTextSlotConfig) => {
    setActiveTextSlot(config);
  }, []);

  const closeTextEditor = useCallback(() => {
    setActiveTextSlot(null);
  }, []);

  return (
    <CuratorContext.Provider
      value={{
        isAuthenticated: sessionSource !== null,
        sessionSource,
        photoEditMode,
        setPhotoEditMode,
        togglePhotoEditMode,
        textEditMode,
        setTextEditMode,
        toggleTextEditMode,
        draftStatus,
        setDraftStatus,
        activeSlot,
        openSlotEditor,
        closeSlotEditor,
        activeTextSlot,
        openTextEditor,
        closeTextEditor,
        refreshAuth,
      }}
    >
      {children}
    </CuratorContext.Provider>
  );
};

export function useCurator(): CuratorContextValue {
  const ctx = useContext(CuratorContext);
  if (!ctx) {
    return {
      isAuthenticated: false,
      sessionSource: null,
      photoEditMode: false,
      setPhotoEditMode: () => {},
      togglePhotoEditMode: () => {},
      textEditMode: false,
      setTextEditMode: () => {},
      toggleTextEditMode: () => {},
      draftStatus: null,
      setDraftStatus: () => {},
      activeSlot: null,
      openSlotEditor: () => {},
      closeSlotEditor: () => {},
      activeTextSlot: null,
      openTextEditor: () => {},
      closeTextEditor: () => {},
      refreshAuth: () => {},
    };
  }
  return ctx;
}
