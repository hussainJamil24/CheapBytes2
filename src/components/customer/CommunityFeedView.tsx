import { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Plus,
  Trophy,
  Flame,
  BadgeCheck,
  X,
  Send,
  Sparkles,
  Leaf,
} from 'lucide-react';
import type { CommunityPost, Merchant } from '../../types';
import { GALLERY_PRESETS, PHOTOS } from '../../data/media';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface CommunityFeedViewProps {
  posts: CommunityPost[];
  merchants: Merchant[];
  currentUserUid: string;
  onToggleLike: (postId: number, emoji?: string) => void;
  onToggleBookmark: (postId: number) => void;
  onAddComment: (postId: number, body: string) => Promise<void>;
  onCreatePost: (payload: {
    merchantId: number;
    city: string;
    title: string;
    caption: string;
    photoUrl: string;
    paidEur: number;
    retailValueEur: number;
    foodKg: number;
    itemizedReveal: Array<{ name: string; qty: string; estValueEur: number; tag: string }>;
  }) => Promise<void>;
}

const LEADERBOARD = [
  { name: 'Maria K.', city: 'Limassol', kg: 58.6, avatar: PHOTOS.avatarMaria },
  { name: 'Elena M.', city: 'Nicosia', kg: 50.9, avatar: PHOTOS.avatarElena },
  { name: 'Giorgos P.', city: 'Nicosia', kg: 34.2, avatar: PHOTOS.avatarGiorgos },
];

const REACTION_EMOJIS = ['🥖', '🔥', '🌿', '😍'] as const;

export function CommunityFeedView({
  posts,
  merchants,
  currentUserUid,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onCreatePost,
}: CommunityFeedViewProps) {
  const [cityFilter, setCityFilter] = useState('All');
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentText, setCommentText] = useState('');

  // Composer form
  const [merchantId, setMerchantId] = useState<number>(merchants[0]?.id ?? 1);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [paidEur, setPaidEur] = useState('4.50');
  const [retailValueEur, setRetailValueEur] = useState('16.00');
  const [foodKg, setFoodKg] = useState('2.1');
  const [photoUrl, setPhotoUrl] = useState<string>(PHOTOS.haulZorbas);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedPost = posts.find((p) => p.id === selectedPostId) ?? null;
  const visiblePosts =
    cityFilter === 'All' ? posts : posts.filter((p) => p.city === cityFilter);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 3 || caption.trim().length < 5) {
      setFormError('Please add a headline and a short description of your haul.');
      return;
    }
    const paid = Number(paidEur);
    const retail = Number(retailValueEur);
    if (!Number.isFinite(paid) || !Number.isFinite(retail) || paid <= 0 || retail <= paid) {
      setFormError('Estimated retail value should be higher than the amount paid.');
      return;
    }
    const chosenMerchant = merchants.find((m) => m.id === merchantId) ?? merchants[0];
    await onCreatePost({
      merchantId: chosenMerchant?.id ?? 1,
      city: chosenMerchant?.city ?? 'Nicosia',
      title: title.trim(),
      caption: caption.trim(),
      photoUrl,
      paidEur: paid,
      retailValueEur: retail,
      foodKg: Math.max(0.3, Number(foodKg) || 1.8),
      itemizedReveal: [
        { name: 'Assorted Evening Surplus', qty: '1 bag', estValueEur: retail, tag: 'Verified Haul' },
      ],
    });
    setTitle('');
    setCaption('');
    setComposerOpen(false);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
            <Leaf className="w-3.5 h-3.5" />
            Cyprus Rescuer Community
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight mt-0.5">
            Mystery Bag Reveals &amp; Hauls
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="min-h-[46px] px-5 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center gap-2 self-start shadow-md whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          Share Your Haul
        </button>
      </div>

      {/* Main Grid: Feed + Community Pulse Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sidebar Widgets (Top on mobile, right on desktop) */}
        <aside className="lg:col-span-4 lg:order-2 space-y-4">
          {/* Collective Pulse Dial */}
          <div className="surface-card rounded-3xl p-5 flex items-center gap-4 bg-gradient-to-br from-primary-fixed/45 to-white">
            <svg width="78" height="78" viewBox="0 0 80 80" className="shrink-0" aria-hidden="true">
              <circle cx="40" cy="40" r="32" fill="none" stroke="#e6e2db" strokeWidth="8" />
              <circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="#426650"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="201"
                strokeDashoffset="32"
                transform="rotate(-90 40 40)"
              />
              <text x="40" y="44" textAnchor="middle" fill="#1c1c18" fontSize="14" fontWeight="800">
                84%
              </text>
            </svg>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                Island Weekly Pulse
              </p>
              <p className="text-lg font-extrabold text-on-surface tabular-nums">
                8,420 / 10,000 kg
              </p>
              <p className="text-xs text-on-surface-variant">
                1,580 kg away from planting 50 extra Troodos olive trees!
              </p>
            </div>
          </div>

          {/* Weekly Challenge */}
          <div className="surface-card rounded-3xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-secondary flex items-center gap-1.5">
                <Flame className="w-4 h-4" />
                Nicosia Evening Challenge
              </span>
              <span className="text-[11px] font-bold text-primary tabular-nums">2 / 3 bags</span>
            </div>
            <p className="text-xs text-on-surface-variant">
              Rescue 3 bakery bags this week to unlock a <strong>€3.00 bonus voucher</strong>.
            </p>
            <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-secondary-bright" />
            </div>
          </div>

          {/* Top Rescuers Leaderboard */}
          <div className="surface-card rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-on-surface uppercase tracking-wider">
              <Trophy className="w-4 h-4 text-secondary-bright" />
              Top Cyprus Rescuers
            </div>
            <div className="space-y-2.5">
              {LEADERBOARD.map((entry, idx) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-surface-container-low"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 text-center text-xs font-extrabold text-secondary tabular-nums">
                      #{idx + 1}
                    </span>
                    <SafeImage
                      src={entry.avatar}
                      alt={entry.name}
                      variant="avatar"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-on-surface truncate">{entry.name}</p>
                      <p className="text-[10px] text-outline">{entry.city}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-container text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                    {entry.kg.toFixed(1)} kg
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Haul Posts Feed */}
        <div className="lg:col-span-8 lg:order-1 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {['All', 'Nicosia', 'Limassol', 'Larnaca', 'Paphos'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
                className={`min-h-[38px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  cityFilter === c
                    ? 'bg-primary text-white'
                    : 'bg-white border border-outline-variant/50 text-on-surface-variant'
                }`}
              >
                {c === 'All' ? 'All Cyprus' : c}
              </button>
            ))}
          </div>

          {visiblePosts.map((post) => {
            const isLiked = post.likedBy.includes(currentUserUid);
            const isSaved = post.bookmarkedBy.includes(currentUserUid);
            const ratio = post.paidEur > 0 ? (post.retailValueEur / post.paidEur).toFixed(1) : '3.0';

            return (
              <article key={post.id} className="surface-card rounded-3xl overflow-hidden">
                {/* Author Header */}
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={post.authorAvatar}
                      alt={post.authorName}
                      variant="avatar"
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-extrabold text-on-surface truncate">
                          {post.authorName}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-primary-fixed/70 text-on-primary-container text-[10px] font-bold whitespace-nowrap hidden sm:inline-flex">
                          {post.authorBadge}
                        </span>
                      </div>
                      <p className="text-xs text-tertiary font-semibold truncate">
                        {post.merchantName} • {post.timeAgoLabel}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0">
                    {ratio}x value
                  </span>
                </div>

                {/* Photo */}
                <button
                  type="button"
                  onClick={() => setSelectedPostId(post.id)}
                  className="block w-full relative h-64 sm:h-76 bg-surface-container text-left group overflow-hidden"
                  aria-label={`Open haul breakdown for ${post.title}`}
                >
                  <SafeImage
                    src={post.photoUrl}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-black/70 text-white text-xs font-bold tabular-nums backdrop-blur-sm">
                      Paid {formatEur(post.paidEur)} • Worth {formatEur(post.retailValueEur)}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/95 text-primary text-xs font-extrabold flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                      Haul Breakdown
                    </span>
                  </div>
                </button>

                {/* Caption & Actions */}
                <div className="p-4 space-y-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className="text-left font-extrabold text-base text-on-surface hover:text-secondary transition-colors"
                    >
                      {post.title}
                    </button>
                    <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                      {post.caption}
                    </p>
                  </div>

                  {post.verifiedReply && (
                    <div className="rounded-2xl bg-primary-fixed/35 p-3 border border-primary/15 text-xs">
                      <p className="font-extrabold text-primary flex items-center gap-1">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        {post.verifiedReply.merchantName} ({post.verifiedReply.branch})
                      </p>
                      <p className="text-on-surface-variant mt-0.5">{post.verifiedReply.message}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-container">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`min-h-[40px] px-3 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${
                          isLiked
                            ? 'bg-secondary-fixed text-secondary'
                            : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-secondary' : ''}`} />
                        <span className="tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedPostId(post.id)}
                        className="min-h-[40px] px-3 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-xs font-bold flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="tabular-nums">{post.comments.length}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(post.id)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark haul'}
                      className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors ${
                        isSaved
                          ? 'bg-primary-fixed text-primary'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-primary' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Haul Breakdown Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="haul-breakdown-title"
        >
          <div className="bg-surface w-full sm:max-w-xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl surface-card-lifted overflow-hidden">
            <div className="px-5 py-3.5 border-b border-outline-variant/30 flex items-center justify-between bg-surface">
              <h2 id="haul-breakdown-title" className="text-base font-extrabold text-on-surface">
                Haul Breakdown
              </h2>
              <button
                type="button"
                onClick={() => setSelectedPostId(null)}
                aria-label="Close haul breakdown"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="h-56 rounded-2xl overflow-hidden">
                <SafeImage
                  src={selectedPost.photoUrl}
                  alt={selectedPost.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <p className="text-xs font-bold text-tertiary">{selectedPost.merchantName}</p>
                <h3 className="text-xl font-extrabold text-on-surface mt-0.5">{selectedPost.title}</h3>
                <p className="text-sm text-on-surface-variant mt-1">{selectedPost.caption}</p>
              </div>

              {/* Itemized Reveal */}
              <div className="surface-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-outline">
                    Inside the Mystery Bag
                  </h4>
                  <span className="text-xs font-extrabold text-primary tabular-nums">
                    Saved {formatEur(selectedPost.retailValueEur - selectedPost.paidEur)}
                  </span>
                </div>
                {selectedPost.itemizedReveal.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-2 py-2 border-b last:border-b-0 border-surface-container text-sm"
                  >
                    <div>
                      <span className="font-bold text-on-surface">
                        {item.qty} {item.name}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-surface-container-low text-[10px] font-bold text-tertiary">
                        {item.tag}
                      </span>
                    </div>
                    <span className="font-bold text-on-surface-variant tabular-nums whitespace-nowrap">
                      ~{formatEur(item.estValueEur)}
                    </span>
                  </div>
                ))}
                <div className="pt-2 flex items-center justify-between text-xs font-extrabold">
                  <span>Paid {formatEur(selectedPost.paidEur)}</span>
                  <span className="text-secondary tabular-nums">
                    Total Est. Value {formatEur(selectedPost.retailValueEur)}
                  </span>
                </div>
              </div>

              {/* Emoji Reactions */}
              <div className="flex flex-wrap gap-2">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onToggleLike(selectedPost.id, emoji)}
                    className="min-h-[38px] px-3 rounded-full bg-white border border-outline-variant/50 hover:border-secondary text-xs font-bold flex items-center gap-1.5 tabular-nums"
                  >
                    <span>{emoji}</span>
                    <span>{selectedPost.reactions[emoji] ?? 0}</span>
                  </button>
                ))}
              </div>

              {/* Comments */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-outline">
                  Community Comments ({selectedPost.comments.length})
                </h4>
                {selectedPost.comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-2.5 bg-white rounded-2xl p-3 border border-outline-variant/30">
                    <SafeImage
                      src={c.authorAvatar}
                      alt={c.authorName}
                      variant="avatar"
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-on-surface">{c.authorName}</p>
                        <span className="text-[10px] text-outline">{c.timeAgoLabel}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{c.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                await onAddComment(selectedPost.id, commentText.trim());
                setCommentText('');
              }}
              className="p-3.5 bg-white border-t border-outline-variant/30 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment to the rescuer..."
                aria-label="Write a comment"
                className="flex-1 min-h-[44px] px-4 rounded-full bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                type="submit"
                aria-label="Send comment"
                className="min-w-[44px] min-h-[44px] rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share Your Haul Composer Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-haul-title"
        >
          <form
            onSubmit={handlePublish}
            className="bg-surface w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl surface-card-lifted overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-outline-variant/30 flex items-center justify-between">
              <h2 id="share-haul-title" className="text-base font-extrabold text-on-surface">
                Share Your Rescue Haul
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close haul composer"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              <div>
                <label htmlFor="haul-merchant" className="block text-xs font-bold text-on-surface mb-1">
                  Partner Bakery or Tavern
                </label>
                <select
                  id="haul-merchant"
                  value={merchantId}
                  onChange={(e) => setMerchantId(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                >
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.branch} ({m.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="haul-title" className="block text-xs font-bold text-on-surface mb-1">
                  Headline
                </label>
                <input
                  id="haul-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Warm tahinopita & sourdough jackpot!"
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="haul-paid" className="block text-xs font-bold text-on-surface mb-1">
                    Paid (€)
                  </label>
                  <input
                    id="haul-paid"
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={paidEur}
                    onChange={(e) => setPaidEur(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="haul-retail" className="block text-xs font-bold text-on-surface mb-1">
                    Worth (€)
                  </label>
                  <input
                    id="haul-retail"
                    type="number"
                    step="0.1"
                    min="1"
                    value={retailValueEur}
                    onChange={(e) => setRetailValueEur(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="haul-kg" className="block text-xs font-bold text-on-surface mb-1">
                    Weight (kg)
                  </label>
                  <input
                    id="haul-kg"
                    type="number"
                    step="0.1"
                    min="0.2"
                    value={foodKg}
                    onChange={(e) => setFoodKg(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-on-surface mb-1.5">Choose Haul Photo</p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {GALLERY_PRESETS.slice(0, 6).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPhotoUrl(preset.url)}
                      className={`w-18 h-16 rounded-xl overflow-hidden shrink-0 border-2 ${
                        photoUrl === preset.url ? 'border-secondary' : 'border-transparent opacity-75'
                      }`}
                    >
                      <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="haul-caption" className="block text-xs font-bold text-on-surface mb-1">
                  What was inside?
                </label>
                <textarea
                  id="haul-caption"
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Tell fellow Cypriot rescuers what you received..."
                  className="w-full p-3.5 rounded-2xl bg-white border border-outline-variant/60 text-sm resize-none"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-bold text-error">
                  {formError}
                </p>
              )}
            </div>

            <div className="p-4 bg-white border-t border-outline-variant/30">
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm shadow-md"
              >
                Publish Haul (+20 Eco-Points)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
