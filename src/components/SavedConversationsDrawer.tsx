import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Pencil,
  Check,
  Cloud,
  HardDrive,
  MessageSquare,
  Clock,
  Loader2,
} from 'lucide-react';
import type { SavedConversationMeta } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface SavedConversationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: SavedConversationMeta[];
  activeConversationId: string | null;
  isLoadingList: boolean;
  isCloudSynced: boolean;
  onNewChat: () => void;
  onSelectConversation: (meta: SavedConversationMeta) => void;
  onRenameConversation: (meta: SavedConversationMeta, newTitle: string) => void;
  onDeleteConversation: (meta: SavedConversationMeta) => void;
}

export const SavedConversationsDrawer: React.FC<SavedConversationsDrawerProps> = ({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  isLoadingList,
  isCloudSynced,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}) => {
  const { tr } = useLanguage();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  if (!isOpen) return null;

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-sm h-full bg-white dark:bg-[#121418] border-l border-[#E2E8F0] dark:border-[#262A33] flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Сохранённые диалоги', 'Хадгалсан яриа', 'Saved Conversations')}
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {isCloudSynced ? (
                <>
                  <Cloud className="w-3 h-3 text-[#059669] dark:text-[#34D399]" />
                  <span>{tr('Облако (Firestore)', 'Үүл (Firestore)', 'Cloud (Firestore)')}</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{tr('На этом устройстве', 'Энэ төхөөрөмжид', 'Saved on device')}</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Новый диалог', 'Шинэ яриа', 'New conversation')}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isLoadingList ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{tr('Загрузка диалогов...', 'Яриа ачаалж байна...', 'Loading conversations...')}</span>
            </div>
          ) : conversations.length === 0 ? (
            <div className="py-10 text-center space-y-2 px-4">
              <MessageSquare className="w-6 h-6 mx-auto text-[#94A3B8]" />
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Пока нет сохранённых диалогов. Все ваши разговоры с Архи сохраняются сюда автоматически.',
                  'Одоогоор хадгалсан яриа алга. Архитай хийсэн бүх яриа энд автоматаар хадгалагдана.',
                  'No saved conversations yet. Your chats with Archie are automatically saved here.'
                )}
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const isEditing = editingId === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    isActive
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#172033]'
                      : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#1A1D23] hover:border-[#94A3B8]'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editValue.trim()) {
                            onRenameConversation(conv, editValue.trim());
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 min-w-0 px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editValue.trim()) {
                            onRenameConversation(conv, editValue.trim());
                          }
                          setEditingId(null);
                        }}
                        className="p-1 rounded bg-[#1D4ED8] text-white cursor-pointer"
                        aria-label={tr('Сохранить', 'Хадгалах', 'Save')}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv);
                        onClose();
                      }}
                      className="w-full text-left cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] line-clamp-1">
                          {conv.title}
                        </span>
                        {conv.isResearch && (
                          <Clock className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                        )}
                      </div>
                      {conv.preview && (
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] line-clamp-2 leading-snug">
                          {conv.preview}
                        </p>
                      )}
                    </button>
                  )}

                  <div className="mt-2 pt-2 border-t border-[#E2E8F0]/70 dark:border-[#262A33] flex items-center justify-between gap-2 text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    <span className="tabular-nums">
                      {conv.messageCount} {tr('сообщ.', 'мессеж', 'msgs')} · {formatDate(conv.updatedAt)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(conv.id);
                          setEditValue(conv.title);
                        }}
                        className="p-1 rounded hover:bg-[#E2E8F0] dark:hover:bg-[#262A33] cursor-pointer"
                        title={tr('Переименовать', 'Нэр өөрчлөх', 'Rename')}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv)}
                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/50 hover:text-red-600 cursor-pointer"
                        title={tr('Удалить', 'Устгах', 'Delete')}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
