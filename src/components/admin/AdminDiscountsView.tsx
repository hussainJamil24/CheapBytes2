import { useState } from 'react';
import { Sliders, RotateCcw, CheckCircle2, ShieldCheck, Percent, Euro } from 'lucide-react';
import type { DiscountPolicy, PlatformSettings } from '../../types';
import { formatEur } from '../../utils/commerce';

interface AdminDiscountsViewProps {
  policies: DiscountPolicy[];
  settings: PlatformSettings;
  onPublish: (payload: {
    policies: Array<{
      categoryKey: string;
      activeFloorPct: number;
      maxDiscountPct: number;
      recommendedPct: number;
    }>;
    settings: {
      baseCommissionPct: number;
      strictUrbanFloor: boolean;
      zeroStockAutoDelist: boolean;
      sepaB2bReconcile: boolean;
      ecoCourierFeeEur: number;
    };
  }) => Promise<void>;
}

const DEFAULT_POLICIES = [
  { categoryKey: 'Bakery', activeFloorPct: 60, maxDiscountPct: 80, recommendedPct: 70 },
  { categoryKey: 'Tavern', activeFloorPct: 55, maxDiscountPct: 75, recommendedPct: 67 },
  { categoryKey: 'Deli', activeFloorPct: 50, maxDiscountPct: 65, recommendedPct: 60 },
  { categoryKey: 'Flash', activeFloorPct: 70, maxDiscountPct: 85, recommendedPct: 75 },
];

export function AdminDiscountsView({
  policies,
  settings,
  onPublish,
}: AdminDiscountsViewProps) {
  const [draftPolicies, setDraftPolicies] = useState(policies);
  const [baseCommissionPct, setBaseCommissionPct] = useState(settings.baseCommissionPct);
  const [strictUrbanFloor, setStrictUrbanFloor] = useState(settings.strictUrbanFloor);
  const [zeroStockAutoDelist, setZeroStockAutoDelist] = useState(settings.zeroStockAutoDelist);
  const [sepaB2bReconcile, setSepaB2bReconcile] = useState(settings.sepaB2bReconcile);
  const [ecoCourierFeeEur, setEcoCourierFeeEur] = useState(settings.ecoCourierFeeEur);
  const [saving, setSaving] = useState(false);

  const updatePolicy = (
    categoryKey: string,
    patch: Partial<{ activeFloorPct: number; maxDiscountPct: number; recommendedPct: number }>,
  ) => {
    setDraftPolicies((prev) =>
      prev.map((p) => (p.categoryKey === categoryKey ? { ...p, ...patch } : p)),
    );
  };

  const handleReset = () => {
    setDraftPolicies((prev) =>
      prev.map((p) => {
        const def = DEFAULT_POLICIES.find((d) => d.categoryKey === p.categoryKey);
        return def ? { ...p, ...def } : p;
      }),
    );
    setBaseCommissionPct(25);
    setStrictUrbanFloor(true);
    setZeroStockAutoDelist(true);
    setSepaB2bReconcile(true);
    setEcoCourierFeeEur(2.2);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onPublish({
        policies: draftPolicies.map((p) => ({
          categoryKey: p.categoryKey,
          activeFloorPct: p.activeFloorPct,
          maxDiscountPct: p.maxDiscountPct,
          recommendedPct: p.recommendedPct,
        })),
        settings: {
          baseCommissionPct,
          strictUrbanFloor,
          zeroStockAutoDelist,
          sepaB2bReconcile,
          ecoCourierFeeEur,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const sampleBag = 10;
  const sampleCut = sampleBag * (baseCommissionPct / 100);
  const samplePayout = sampleBag - sampleCut;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Governance Engine • All 4 Cyprus Districts
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Global Surplus Discount Rules
          </h1>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-4 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[44px] px-5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-md whitespace-nowrap disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Publishing...' : 'Publish Policy'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Category Sliders */}
        <div className="lg:col-span-7 space-y-3.5">
          {draftPolicies.map((policy) => (
            <div key={policy.categoryKey} className="surface-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-base text-on-surface flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-secondary" />
                    {policy.label}
                  </h2>
                  <p className="text-xs text-on-surface-variant">{policy.subtitle}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-extrabold tabular-nums whitespace-nowrap">
                  {policy.activeFloorPct}% – {policy.maxDiscountPct}%
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label
                      htmlFor={`floor-${policy.categoryKey}`}
                      className="font-bold text-on-surface"
                    >
                      Mandatory Minimum Discount Floor
                    </label>
                    <span className="font-extrabold text-primary tabular-nums">
                      -{policy.activeFloorPct}%
                    </span>
                  </div>
                  <input
                    id={`floor-${policy.categoryKey}`}
                    type="range"
                    min={30}
                    max={Math.min(80, policy.maxDiscountPct - 5)}
                    step={5}
                    value={policy.activeFloorPct}
                    onChange={(e) =>
                      updatePolicy(policy.categoryKey, { activeFloorPct: Number(e.target.value) })
                    }
                    className="w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label
                      htmlFor={`max-${policy.categoryKey}`}
                      className="font-bold text-on-surface"
                    >
                      Maximum Discount Ceiling
                    </label>
                    <span className="font-extrabold text-secondary tabular-nums">
                      -{policy.maxDiscountPct}%
                    </span>
                  </div>
                  <input
                    id={`max-${policy.categoryKey}`}
                    type="range"
                    min={Math.max(40, policy.activeFloorPct + 5)}
                    max={90}
                    step={5}
                    value={policy.maxDiscountPct}
                    onChange={(e) =>
                      updatePolicy(policy.categoryKey, { maxDiscountPct: Number(e.target.value) })
                    }
                    className="w-full accent-secondary"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Take-Rate Engine & Automated Guards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-on-surface flex items-center gap-2">
                <Percent className="w-4.5 h-4.5 text-secondary" />
                Platform Take-Rate
              </h2>
              <span className="px-3 py-1 rounded-full bg-secondary text-white text-sm font-extrabold tabular-nums">
                {baseCommissionPct}%
              </span>
            </div>
            <p className="text-xs text-on-surface-variant">
              Applied strictly to surplus food item prices. Eco-Courier delivery fees are always excluded from commission.
            </p>
            <div>
              <label htmlFor="take-rate-slider" className="sr-only">
                Base platform commission rate percentage
              </label>
              <input
                id="take-rate-slider"
                type="range"
                min={15}
                max={35}
                step={1}
                value={baseCommissionPct}
                onChange={(e) => setBaseCommissionPct(Number(e.target.value))}
                className="w-full accent-secondary"
              />
              <div className="flex justify-between text-[11px] text-outline tabular-nums mt-1">
                <span>15%</span>
                <span>25% Standard</span>
                <span>35%</span>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-container-low p-3.5 text-xs space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                Example €10.00 Order Split
              </p>
              <div className="flex justify-between font-bold">
                <span className="text-secondary">CheapBytes Cut ({baseCommissionPct}%)</span>
                <span className="text-secondary tabular-nums">{formatEur(sampleCut)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span className="text-primary">Partner Bakery Payout ({100 - baseCommissionPct}%)</span>
                <span className="text-primary tabular-nums">{formatEur(samplePayout)}</span>
              </div>
            </div>

            <div>
              <label htmlFor="courier-fee-input" className="block text-xs font-bold text-on-surface mb-1 flex items-center gap-1.5">
                <Euro className="w-3.5 h-3.5 text-tertiary" />
                Standard Eco-Courier Delivery Fee (€)
              </label>
              <input
                id="courier-fee-input"
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={ecoCourierFeeEur}
                onChange={(e) => setEcoCourierFeeEur(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="surface-card rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold text-sm text-on-surface flex items-center gap-2">
              <ShieldCheck className="w-4.5 h-4.5 text-primary" />
              Automated Marketplace Safeguards
            </h2>

            {[
              {
                label: 'Strict Urban Discount Floor',
                desc: 'Block Nicosia & Limassol bags priced below category floor.',
                val: strictUrbanFloor,
                set: setStrictUrbanFloor,
              },
              {
                label: 'Zero-Stock Instant Delist',
                desc: 'Lock listings automatically as soon as stock reaches 0.',
                val: zeroStockAutoDelist,
                set: setZeroStockAutoDelist,
              },
              {
                label: 'SEPA B2B Cash Reconciliation',
                desc: 'Offset 25% commission from cash-on-collection orders.',
                val: sepaB2bReconcile,
                set: setSepaB2bReconcile,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-surface-container"
              >
                <div>
                  <p className="text-xs font-bold text-on-surface">{item.label}</p>
                  <p className="text-[11px] text-on-surface-variant">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.val}
                  aria-label={item.label}
                  onClick={() => item.set(!item.val)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                    item.val ? 'bg-primary' : 'bg-surface-dim'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      item.val ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
