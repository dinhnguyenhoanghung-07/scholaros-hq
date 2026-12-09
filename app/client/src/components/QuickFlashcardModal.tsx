import React, { useEffect, useState } from 'react';
import { Layers, X, Zap } from 'lucide-react';
import { DOMAINS, DomainId, FlashcardDeck } from '../types';

interface QuickFlashcardModalProps {
  open: boolean;
  initialFront: string;
  initialBack: string;
  initialExample: string;
  initialDomain: DomainId;
  decks: FlashcardDeck[];
  companionName: string;
  onClose: () => void;
  onSave: (
    deckIdOrNew: string,
    newDeckTitle: string,
    domain: DomainId,
    cards: Array<{ front: string; back: string; example: string }>
  ) => void;
}

export const QuickFlashcardModal: React.FC<QuickFlashcardModalProps> = ({
  open,
  initialFront,
  initialBack,
  initialExample,
  initialDomain,
  decks,
  companionName,
  onClose,
  onSave,
}) => {
  const [front, setFront] = useState(initialFront);
  const [back, setBack] = useState(initialBack);
  const [example, setExample] = useState(initialExample);
  const [domain, setDomain] = useState<DomainId>(initialDomain);
  const [deckId, setDeckId] = useState<string>(decks[0]?.id || '__new__');
  const [newDeckTitle, setNewDeckTitle] = useState('Thẻ ôn từ Gia sư Em ✨');

  useEffect(() => {
    if (open) {
      setFront(initialFront);
      setBack(initialBack);
      setExample(initialExample);
      setDomain(initialDomain);
      const matchingDeck = decks.find((d) => d.domain === initialDomain) || decks[0];
      setDeckId(matchingDeck?.id || '__new__');
    }
  }, [open, initialFront, initialBack, initialExample, initialDomain, decks]);

  if (!open) return null;

  const emLower = (companionName || 'Em').toLowerCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    onSave(deckId, newDeckTitle.trim() || 'Bộ thẻ mới từ Em', domain, [
      {
        front: front.trim(),
        back: back.trim(),
        example: example.trim(),
      },
    ]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tạo nhanh thẻ Flashcard SM-2"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Tạo nhanh Flashcard SM-2 ⚡
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
          {companionName} đã điền sẵn ý chính từ câu trả lời — anh chỉnh lại nếu muốn rồi lưu vào kho ôn ngay nhé 💛
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
              Bộ thẻ đích
            </label>
            <select
              value={deckId}
              onChange={(e) => setDeckId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
            >
              {decks.map((dk) => (
                <option key={dk.id} value={dk.id}>
                  {dk.title}
                </option>
              ))}
              <option value="__new__">+ Tạo bộ thẻ mới...</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
              Lĩnh vực
            </label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as DomainId)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
            >
              {DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.icon} {d.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {deckId === '__new__' && (
          <div>
            <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
              Tên bộ thẻ mới
            </label>
            <input
              type="text"
              required
              value={newDeckTitle}
              onChange={(e) => setNewDeckTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
            Mặt trước (Câu hỏi / Khái niệm)
          </label>
          <textarea
            rows={2}
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
            Mặt sau (Đáp án / Bản chất cốt lõi)
          </label>
          <textarea
            rows={3}
            required
            value={back}
            onChange={(e) => setBack(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] mb-1">
            Ví dụ / Đoạn mã minh họa (tùy chọn)
          </label>
          <input
            type="text"
            value={example}
            onChange={(e) => setExample(e.target.value)}
            placeholder={`Ví dụ ngắn giúp nhớ lâu hơn cùng ${emLower}...`}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Lưu thẻ SM-2</span>
          </button>
        </div>
      </form>
    </div>
  );
};
