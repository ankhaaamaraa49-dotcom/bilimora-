import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

export const OfflineBanner: React.FC = () => {
  const { tr } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/50 bg-[#0B1019] px-3 py-2 text-xs font-mono text-amber-200 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>
        {tr(
          'Офлайн-режим: 3D-лаборатория и CAS-верификатор работают локально.',
          'Офлайн горим: 3D лаборатори ба CAS шалгагч дотооддоо ажиллаж байна.',
          'Offline mode: 3D lab and CAS verifier run locally from cache.'
        )}
      </span>
    </div>
  );
};
