import { useState } from 'react';
import {
  Leaf,
  Bell,
  BellOff,
  Trees,
  Utensils,
  MapPin,
  CreditCard,
  AlarmClock,
  Languages,
  ShieldCheck,
  HelpCircle,
  LogOut,
  LogIn,
  ChevronRight,
  Pencil,
  Check,
} from 'lucide-react';
import type { FavoriteRecord, Merchant, UserProfile } from '../../types';
import { formatEur } from '../../utils/commerce';
import type { Lang } from '../../utils/i18n';
import { SafeImage } from '../shared/SafeImage';

interface ProfileImpactViewProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  lang: Lang;
  merchants: Merchant[];
  favorites: FavoriteRecord[];
  onToggleLang: () => void;
  onToggleFavoriteAlert: (merchantId: number) => void;
  onUpdateDietary: (prefs: string[]) => void;
  onOpenAuth: () => void;
  onLogOut: () => void;
  onNotify: (msg: string) => void;
}

const ALL_DIETARY = ['Vegetarian', 'Vegan', 'Tree Nut Allergy', 'Gluten Sensitive', 'Dairy Free', 'Halal'];

export function ProfileImpactView({
  profile,
  isAuthenticated,
  lang,
  merchants,
  favorites,
  onToggleLang,
  onToggleFavoriteAlert,
  onUpdateDietary,
  onOpenAuth,
  onLogOut,
  onNotify,
}: ProfileImpactViewProps) {
  const [editingDiet, setEditingDiet] = useState(false);
  const [showSafetyInfo, setShowSafetyInfo] = useState(false);

  const favMerchants = favorites
    .map((f) => {
      const m = merchants.find((item) => item.id === f.merchantId);
      return m ? { merchant: m, alertsEnabled: f.alertsEnabled } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const goalPct = Math.min(100, Math.round((profile.foodSavedKg / 50) * 100));

  const toggleDietChip = (tag: string) => {
    const next = profile.dietaryPrefs.includes(tag)
      ? profile.dietaryPrefs.filter((p) => p !== tag)
      : [...profile.dietaryPrefs, tag];
    onUpdateDietary(next);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Identity & Impact */}
        <div className="lg:col-span-6 space-y-5">
          {/* Profile Card */}
          <div className="surface-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <SafeImage
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    variant="avatar"
                    className="w-18 h-18 rounded-full object-cover border-2 border-primary-fixed"
                  />
                  <span className="w-4 h-4 rounded-full bg-primary border-2 border-white absolute bottom-0 right-0" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface truncate">
                    {profile.fullName}
                  </h1>
                  <p className="text-xs text-tertiary font-semibold truncate">
                    Ledra &amp; Phaneromeni, {profile.city}
                  </p>
                  <p className="text-[11px] text-outline mt-0.5">
                    Rescuing since {profile.joinedLabel} •{' '}
                    <span className="font-bold text-primary tabular-nums">
                      {profile.rescuerPoints} pts
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Edit account profile"
                className="min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface shrink-0"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-primary-fixed/55 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-on-primary-container">
                    {profile.tierLabel}
                  </p>
                  <p className="text-[11px] text-on-primary-container/80">
                    Top 5% food rescuer in {profile.city}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white text-primary text-[11px] font-extrabold whitespace-nowrap shrink-0">
                TIER {profile.tierLevel}
              </span>
            </div>
          </div>

          {/* Lifetime Impact */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-on-surface">Your Impact in Cyprus</h2>
              <span className="text-xs font-bold text-primary">Lifetime</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="surface-card rounded-2xl p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                  Food Rescued
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-primary tabular-nums mt-1">
                  {profile.foodSavedKg.toFixed(1)}
                  <span className="text-xs font-bold ml-0.5">kg</span>
                </p>
              </div>
              <div className="surface-card rounded-2xl p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                  CO₂e Avoided
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-tertiary tabular-nums mt-1">
                  {profile.co2SavedKg.toFixed(1)}
                  <span className="text-xs font-bold ml-0.5">kg</span>
                </p>
              </div>
              <div className="surface-card rounded-2xl p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                  Money Saved
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-secondary tabular-nums mt-1">
                  {formatEur(profile.moneySavedEur)}
                </p>
              </div>
            </div>

            {/* Troodos Reforestation Initiative */}
            <div className="surface-card rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm text-on-surface flex items-center gap-2">
                  <Trees className="w-4.5 h-4.5 text-primary shrink-0" />
                  Troodos Reforestation Initiative
                </span>
                <span className="text-xs font-extrabold text-primary tabular-nums whitespace-nowrap">
                  {profile.foodSavedKg.toFixed(1)} / 50 kg • Goal Unlocked!
                </span>
              </div>
              <div className="h-3 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Milestone Reached! Your native olive sapling will be planted in the Troodos foothills under your name this autumn.
              </p>
            </div>
          </div>

          {/* Favorite Places */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-on-surface">Favorite Places</h2>
              <span className="text-xs font-bold text-secondary tabular-nums">
                {favMerchants.length} saved
              </span>
            </div>
            <div className="space-y-2.5">
              {favMerchants.length === 0 ? (
                <div className="surface-card rounded-2xl p-5 text-center text-xs text-on-surface-variant">
                  Tap the heart icon on any Cypriot bakery to get evening bag drop alerts.
                </div>
              ) : (
                favMerchants.map(({ merchant, alertsEnabled }) => (
                  <div
                    key={merchant.id}
                    className="surface-card rounded-2xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={merchant.coverUrl}
                        alt={merchant.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-on-surface truncate">
                          {merchant.name}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">
                          {merchant.branch} • Daily bags at {merchant.pickupWindowStart}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteAlert(merchant.id)}
                      aria-label={
                        alertsEnabled
                          ? `Mute surplus alerts for ${merchant.name}`
                          : `Enable surplus alerts for ${merchant.name}`
                      }
                      className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
                        alertsEnabled
                          ? 'bg-secondary-fixed text-secondary'
                          : 'bg-surface-container text-outline'
                      }`}
                    >
                      {alertsEnabled ? <Bell className="w-4.5 h-4.5" /> : <BellOff className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Preferences & App Regulations */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-on-surface">Preferences &amp; Safety</h2>
            <div className="surface-card rounded-3xl divide-y divide-surface-container overflow-hidden">
              <div>
                <button
                  type="button"
                  onClick={() => setEditingDiet((v) => !v)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                      <Utensils className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface">Dietary Restrictions</p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {profile.dietaryPrefs.length > 0
                          ? profile.dietaryPrefs.join(', ')
                          : 'None selected'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-outline transition-transform ${editingDiet ? 'rotate-90' : ''}`} />
                </button>
                {editingDiet && (
                  <div className="px-4 pb-4 flex flex-wrap gap-2">
                    {ALL_DIETARY.map((tag) => {
                      const active = profile.dietaryPrefs.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleDietChip(tag)}
                          className={`min-h-[36px] px-3 rounded-full text-xs font-bold flex items-center gap-1 transition-colors ${
                            active
                              ? 'bg-primary text-white'
                              : 'bg-surface-container-low text-on-surface-variant'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNotify('Saved Cyprus locations: Ledra St 44 (Nicosia) & Limassol Marina.')}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-tertiary shrink-0">
                    <MapPin className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">Saved Cyprus Locations</p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Ledra St 44 (Nicosia) • Limassol Marina
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-outline shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNotify('Default method: Apple Pay (Bank of Cyprus Visa •••• 4092) + Cash on Collection enabled.')}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-secondary shrink-0">
                    <CreditCard className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">Payment &amp; Cash Option</p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Apple Pay, Visa (•4092), Cash on collection
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-outline shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNotify('Evening flash alerts active for 19:00 – 20:30 EET.')}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-secondary-bright shrink-0">
                    <AlarmClock className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">Flash Surplus Alerts</p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Active (19:00 – 20:30 Cyprus evening rush)
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-outline shrink-0" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-on-surface">App &amp; Regulations</h2>
            <div className="surface-card rounded-3xl divide-y divide-surface-container overflow-hidden">
              <button
                type="button"
                onClick={onToggleLang}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface shrink-0">
                    <Languages className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">Language &amp; Region</p>
                    <p className="text-xs text-on-surface-variant">
                      {lang === 'en' ? 'English (Κύπρος)' : 'Ελληνικά (Κύπρος)'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-secondary whitespace-nowrap shrink-0">
                  {lang === 'en' ? 'Ελληνικά' : 'English'}
                </span>
              </button>

              <div>
                <button
                  type="button"
                  onClick={() => setShowSafetyInfo((v) => !v)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                      <ShieldCheck className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface">
                        Food Safety &amp; Refund Guarantee
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        EU 852/2004 &amp; Cyprus Sanitary Compliance
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-outline transition-transform ${showSafetyInfo ? 'rotate-90' : ''}`} />
                </button>
                {showSafetyInfo && (
                  <p className="px-4 pb-4 text-xs text-on-surface-variant leading-relaxed">
                    Every partner bakery, tavern, and deli on CheapBytes Cyprus holds a verified municipal health permit and RoC VAT registration. If a reserved bag runs out or does not meet freshness standards, we refund 100% automatically.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNotify('Cyprus Support Desk available daily 09:00 – 22:00 EET (support@cheapbytes.cy).')}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-outline shrink-0">
                    <HelpCircle className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">Help Desk &amp; FAQ</p>
                    <p className="text-xs text-on-surface-variant">Local support in Nicosia &amp; Limassol</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-outline shrink-0" />
              </button>
            </div>
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onLogOut}
              className="w-full min-h-[50px] rounded-full bg-surface-container hover:bg-error-container text-error font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Log Out of CheapBytes
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full min-h-[50px] rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Sign In with Google to Sync Impact
            </button>
          )}

          <p className="text-center text-[11px] text-outline">
            CheapBytes Cyprus v2.4.1 • Reducing food waste across Nicosia, Limassol, Larnaca &amp; Paphos
          </p>
        </div>
      </div>
    </div>
  );
}
