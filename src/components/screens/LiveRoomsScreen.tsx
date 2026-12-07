import React, {useState} from 'react';
import {Headphones, Plus, Search, Users} from 'lucide-react';
import {Language, UserProfile, VoiceRoom} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {BottomSheet} from '../ui/BottomSheet';

interface LiveRoomsScreenProps {
  language: Language;
  rooms: VoiceRoom[];
  users: UserProfile[];
  currentUser: UserProfile;
  onEnterRoom: (roomId: string) => void;
  onCreateRoom: (title: string, category: VoiceRoom['category'], langTag: string) => void;
}

const CATEGORIES: Array<'All' | VoiceRoom['category']> = [
  'All',
  'Music',
  'International',
  'Poetry',
  'Chat',
];

export const LiveRoomsScreen: React.FC<LiveRoomsScreenProps> = ({
  language,
  rooms,
  users,
  currentUser,
  onEnterRoom,
  onCreateRoom,
}) => {
  const t = TRANSLATIONS[language];
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | VoiceRoom['category']>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<VoiceRoom['category']>('Chat');
  const [newLangTag, setNewLangTag] = useState('বাংলা · English');

  const allUsers = [currentUser, ...users];

  const filteredRooms = rooms.filter((room) => {
    const matchesCat = category === 'All' || room.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      room.titleEn.toLowerCase().includes(q) ||
      room.titleBn.toLowerCase().includes(q) ||
      room.languageTag.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateRoom(newTitle.trim(), newCategory, newLangTag);
    setNewTitle('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1128]">
            {t.liveRoomsHeading}
          </h1>
          <p className="text-xs text-purple-900/70 mt-0.5">
            {language === 'bn'
              ? 'যেকোনো রুমে যোগ দিন অথবা নিজের ভয়েস রুম খুলুন'
              : 'Join an open audio lounge or start your own voice room'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'bn' ? 'রুম তৈরি করুন' : 'Create Voice Room'}</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-purple-500 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-purple-200 bg-white text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-purple-900 text-white'
                    : 'bg-white border border-purple-100 text-purple-950/75 hover:bg-[#F8F4FA]'
                }`}
              >
                {cat === 'All' ? t.allCategories : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRooms.map((room) => {
          const host = allUsers.find((u) => u.id === room.hostId) || currentUser;
          const occupiedSeats = room.seats.filter((s) => s.user !== null).length;

          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onEnterRoom(room.id)}
              className="text-left rounded-2xl border border-purple-100 bg-white p-4 hover:border-pink-300 transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-pink-500 to-purple-700 shrink-0 flex items-center justify-center text-white">
                  {room.coverUrl ? (
                    <img
                      src={room.coverUrl}
                      alt={room.titleEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Headphones className="w-6 h-6" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs text-purple-800/70 truncate">
                    {room.category} · {room.languageTag}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#1E1128] line-clamp-1 mt-0.5">
                    {language === 'bn' ? room.titleBn : room.titleEn}
                  </h3>
                  <p className="text-xs text-purple-950/75 mt-1 truncate">
                    {language === 'bn' ? 'হোস্ট:' : 'Host:'} {host.name}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-purple-100/80 flex items-center justify-between text-xs">
                <span className="text-purple-900/75 flex items-center gap-1.5 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  {occupiedSeats}/{room.seats.length} {language === 'bn' ? 'স্পিকার' : 'speakers'} ·{' '}
                  {room.listenerCount} {language === 'bn' ? 'শ্রোতা' : 'listening'}
                </span>
                <span className="font-semibold text-pink-700">{t.enterRoom}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Create Room Sheet */}
      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={language === 'bn' ? 'নতুন ভয়েস রুম তৈরি করুন' : 'Create Voice Room'}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-purple-950 mb-1.5">
              {language === 'bn' ? 'রুমের শিরোনাম' : 'Room title'}
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'যেমন: রাতের আড্ডা ও গান'
                  : 'e.g. Evening Tea & Music Lounge'
              }
              className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                {language === 'bn' ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as VoiceRoom['category'])
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm bg-white"
              >
                <option value="Chat">Chat</option>
                <option value="Music">Music</option>
                <option value="International">International</option>
                <option value="Poetry">Poetry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                {language === 'bn' ? 'ভাষা' : 'Language'}
              </label>
              <select
                value={newLangTag}
                onChange={(e) => setNewLangTag(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm bg-white"
              >
                <option value="বাংলা · English">বাংলা · English</option>
                <option value="বাংলা">বাংলা</option>
                <option value="English">English</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold"
          >
            {language === 'bn' ? 'রুম চালু করুন' : 'Open Room (Demo)'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
