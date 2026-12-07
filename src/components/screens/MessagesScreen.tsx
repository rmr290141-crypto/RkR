import React, {useState} from 'react';
import {ArrowLeft, Gift, Phone, Search, Send, Video} from 'lucide-react';
import {
  ConversationThread,
  Language,
  UserProfile,
} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';

interface MessagesScreenProps {
  language: Language;
  currentUser: UserProfile;
  users: UserProfile[];
  threads: ConversationThread[];
  onSendMessage: (threadId: string, text: string) => void;
  onMarkThreadRead: (threadId: string) => void;
  onOpenGiftForUser: (peer: UserProfile) => void;
  onPreviewCall: (mode: 'audio' | 'video', peer: UserProfile) => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({
  language,
  currentUser,
  users,
  threads,
  onSendMessage,
  onMarkThreadRead,
  onOpenGiftForUser,
  onPreviewCall,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | 'friends' | 'family' | 'requests'>('all');
  const [search, setSearch] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    threads[0]?.id || null
  );
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const filteredThreads = threads.filter((th) => {
    const peer = users.find((u) => u.id === th.peerId);
    const matchesCat = filter === 'all' || th.category === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      peer?.name.toLowerCase().includes(q) ||
      peer?.id.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const activeThread =
    threads.find((th) => th.id === selectedThreadId) || filteredThreads[0] || null;
  const activePeer = activeThread
    ? users.find((u) => u.id === activeThread.peerId) || null
    : null;

  const handleOpenThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setMobileChatOpen(true);
    onMarkThreadRead(threadId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    onSendMessage(activeThread.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
      {/* Thread List */}
      <section
        className={`lg:col-span-5 rounded-2xl border border-purple-100 bg-white overflow-hidden flex flex-col ${
          mobileChatOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-purple-100/80 space-y-3">
          <h1 className="font-display text-xl font-bold text-[#1E1128]">
            {t.messagesTitle}
          </h1>

          <div className="relative">
            <Search className="w-4 h-4 text-purple-500 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-purple-200 bg-[#FAF7FC] text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                {id: 'all', label: t.allCategories},
                {id: 'friends', label: t.friendsTab},
                {id: 'family', label: t.familyTab},
                {id: 'requests', label: t.requestsTab},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-purple-900 text-white'
                    : 'bg-[#F8F4FA] text-purple-950/75 hover:bg-purple-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-purple-100/80 overflow-y-auto flex-1">
          {filteredThreads.map((th) => {
            const peer = users.find((u) => u.id === th.peerId);
            if (!peer) return null;
            const lastMsg = th.messages[th.messages.length - 1];
            const isSelected = activeThread?.id === th.id;

            return (
              <button
                key={th.id}
                type="button"
                onClick={() => handleOpenThread(th.id)}
                className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                  isSelected ? 'bg-pink-50/70' : 'hover:bg-[#FAF6FD]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={peer.avatarUrl}
                    name={peer.name}
                    initials={peer.initials}
                    tint={peer.avatarTint}
                    size="sm"
                    frameId={peer.equippedFrameId}
                    vipTier={peer.vipTier}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#1E1128] truncate">
                        {peer.name}
                      </span>
                      {peer.familyRole && (
                        <span className="text-[11px] text-purple-700 font-medium">
                          · {peer.familyRole}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-purple-900/65 truncate mt-0.5">
                      {lastMsg?.text}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[11px] text-purple-900/50 tabular-nums">
                    {th.lastActive}
                  </span>
                  {th.unreadCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {th.unreadCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Conversation */}
      <section
        className={`lg:col-span-7 rounded-2xl border border-purple-100 bg-white overflow-hidden flex flex-col ${
          mobileChatOpen ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {activeThread && activePeer ? (
          <>
            <div className="px-4 py-3 border-b border-purple-100/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-purple-950"
                  aria-label="Back to threads"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <Avatar
                  src={activePeer.avatarUrl}
                  name={activePeer.name}
                  initials={activePeer.initials}
                  tint={activePeer.avatarTint}
                  size="sm"
                  frameId={activePeer.equippedFrameId}
                  vipTier={activePeer.vipTier}
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#1E1128] truncate">
                    {activePeer.name}
                  </h2>
                  <p className="text-[11px] text-purple-900/65 truncate">
                    {activePeer.country} · {activePeer.id}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onPreviewCall('audio', activePeer)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-purple-900 hover:bg-purple-50"
                  aria-label={t.audioCallPreview}
                  title={t.audioCallPreview}
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewCall('video', activePeer)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-purple-900 hover:bg-purple-50"
                  aria-label={t.videoCallPreview}
                  title={t.videoCallPreview}
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenGiftForUser(activePeer)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-pink-600 hover:bg-pink-50"
                  aria-label={t.sendGift}
                  title={t.sendGift}
                >
                  <Gift className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#FDFBFE] max-h-[420px]">
              {activeThread.messages.map((msg) => {
                const isMine = msg.senderId === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                        isMine
                          ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white'
                          : 'bg-white border border-purple-100 text-[#1E1128]'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <p
                        className={`text-[10px] mt-1 tabular-nums ${
                          isMine ? 'text-pink-100' : 'text-purple-900/50'
                        }`}
                      >
                        {msg.timestamp}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-purple-100/80 flex items-center gap-2 bg-white"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'বার্তা লিখুন...'
                    : 'Write a message...'
                }
                className="flex-1 h-11 px-3.5 rounded-xl border border-purple-200 bg-[#FAF7FC] text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.sendBtn}</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-xs text-purple-900/60">
            {language === 'bn'
              ? 'কথোপকথন দেখতে তালিকা থেকে একটি চ্যাট বেছে নিন।'
              : 'Select a conversation from the list.'}
          </div>
        )}
      </section>
    </div>
  );
};
