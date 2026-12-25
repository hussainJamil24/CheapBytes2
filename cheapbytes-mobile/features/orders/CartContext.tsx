import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import type { CartItem, FoodBag, FulfilmentType } from '@/types/database';
import { calculateCheckoutTotals, type CheckoutTotals } from '@/utils/commerce';
import { DEFAULT_ECO_COURIER_FEE_EUR, DEFAULT_PLATFORM_COMMISSION_PCT } from '@/constants/theme';

const CART_STORAGE_KEY = 'cheapbytes_cart_v1';

interface CartContextValue {
  items: CartItem[];
  businessId: string | null;
  fulfilmentType: FulfilmentType;
  promoCode: string;
  promoDiscountEur: number;
  totals: CheckoutTotals;
  itemCount: number;
  addItem: (bag: FoodBag, qty?: number) => void;
  updateQty: (bagId: string, delta: number) => void;
  removeItem: (bagId: string) => void;
  clearCart: () => void;
  setFulfilmentType: (type: FulfilmentType) => void;
  setPromoCode: (code: string, discountEur?: number) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [fulfilmentType, setFulfilmentType] = useState<FulfilmentType>('pickup');
  const [promoCode, setPromoCodeState] = useState('');
  const [promoDiscountEur, setPromoDiscountEur] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) setItems(parsed);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  const businessId = items[0]?.bag.business_id ?? null;

  const addItem = useCallback(
    (bag: FoodBag, qty = 1) => {
      if (bag.stock_qty <= 0 || !bag.is_active) {
        Alert.alert('Sold Out', 'This surplus bag is no longer available.');
        return;
      }
      setItems((prev) => {
        if (prev.length > 0 && prev[0].bag.business_id !== bag.business_id) {
          Alert.alert(
            'One Bakery per Pickup',
            'Your cart has bags from another store. Replace your cart with this item?',
            [
              { text: 'Keep Current', style: 'cancel' },
              {
                text: 'Replace Cart',
                style: 'destructive',
                onPress: () => setItems([{ bag, qty: Math.min(qty, bag.stock_qty) }]),
              },
            ],
          );
          return prev;
        }
        const existing = prev.find((i) => i.bag.id === bag.id);
        if (existing) {
          return prev.map((i) =>
            i.bag.id === bag.id
              ? { ...i, qty: Math.min(bag.stock_qty, i.qty + qty) }
              : i,
          );
        }
        return [...prev, { bag, qty: Math.min(bag.stock_qty, qty) }];
      });
    },
    [],
  );

  const updateQty = useCallback((bagId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => {
          if (i.bag.id !== bagId) return i;
          return { ...i, qty: Math.min(i.bag.stock_qty, i.qty + delta) };
        })
        .filter((i) => i.qty > 0),
    );
  }, []);

  const removeItem = useCallback((bagId: string) => {
    setItems((prev) => prev.filter((i) => i.bag.id !== bagId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setPromoCodeState('');
    setPromoDiscountEur(0);
  }, []);

  const setPromoCode = useCallback((code: string, discountEur = 0) => {
    setPromoCodeState(code);
    setPromoDiscountEur(discountEur);
  }, []);

  const totals = useMemo(
    () =>
      calculateCheckoutTotals(
        items.map((i) => ({
          salePrice: Number(i.bag.sale_price_eur),
          retailPrice: Number(i.bag.retail_price_eur),
          qty: i.qty,
          foodWeightKg: Number(i.bag.food_weight_kg),
          co2OffsetKg: Number(i.bag.co2_offset_kg),
        })),
        {
          fulfilmentType,
          ecoCourierFeeEur: DEFAULT_ECO_COURIER_FEE_EUR,
          commissionRatePct: DEFAULT_PLATFORM_COMMISSION_PCT,
          promoDiscountEur,
        },
      ),
    [fulfilmentType, items, promoDiscountEur],
  );

  const itemCount = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        businessId,
        fulfilmentType,
        promoCode,
        promoDiscountEur,
        totals,
        itemCount,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        setFulfilmentType,
        setPromoCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
