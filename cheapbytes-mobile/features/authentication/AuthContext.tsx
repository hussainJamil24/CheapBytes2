import * as Linking from 'expo-linking';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { CustomerProfile, MerchantProfile, Profile } from '@/types/database';
import type { AppLanguage } from '@/utils/i18n';

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  customerProfile: CustomerProfile | null;
  merchantProfile: MerchantProfile | null;
  language: AppLanguage;
  isLoading: boolean;
  isConfigured: boolean;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUpCustomer: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    city: string;
    password: string;
  }) => Promise<void>;
  signUpMerchant: (payload: {
    ownerName: string;
    businessName: string;
    branchName: string;
    email: string;
    phone: string;
    vatNumber: string;
    city: string;
    address: string;
    password: string;
  }) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'city' | 'avatar_url'>>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [merchantProfile, setMerchantProfile] = useState<MerchantProfile | null>(null);
  const [language, setLangState] = useState<AppLanguage>('en');
  const [isLoading, setIsLoading] = useState(true);

  const loadProfiles = useCallback(async (userId: string): Promise<Profile | null> => {
    if (!isSupabaseConfigured) return null;
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const typed = (prof as Profile) ?? null;
    setProfile(typed);
    if (typed?.preferred_language) {
      setLangState(typed.preferred_language);
    }

    if (typed?.role === 'customer') {
      const { data: cp } = await supabase
        .from('customer_profiles')
        .select('*')
        .eq('profile_id', userId)
        .maybeSingle();
      setCustomerProfile((cp as CustomerProfile) ?? null);
      setMerchantProfile(null);
    } else if (typed?.role === 'merchant') {
      const { data: mp } = await supabase
        .from('merchant_profiles')
        .select('*')
        .eq('profile_id', userId)
        .maybeSingle();
      setMerchantProfile((mp as MerchantProfile) ?? null);
      setCustomerProfile(null);
    } else {
      setCustomerProfile(null);
      setMerchantProfile(null);
    }
    return typed;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        await loadProfiles(data.session.user.id);
      }
      if (mounted) setIsLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        await loadProfiles(nextSession.user.id);
      } else {
        setProfile(null);
        setCustomerProfile(null);
        setMerchantProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfiles]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<Profile> => {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured. Add your project URL and anon key to .env.');
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) throw new Error(error?.message || 'Unable to sign in.');
      const loaded = await loadProfiles(data.user.id);
      if (!loaded) throw new Error('Account profile not found. Please contact support.');
      if (loaded.is_suspended) {
        await supabase.auth.signOut();
        throw new Error('This account has been suspended by CheapBytes Cyprus administration.');
      }
      return loaded;
    },
    [loadProfiles],
  );

  const signUpCustomer = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone?: string;
      city: string;
      password: string;
    }) => {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured. Add your project URL and anon key to .env.');
      }
      const { error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.fullName,
            phone: payload.phone ?? '',
            city: payload.city,
            role: 'customer',
          },
        },
      });
      if (error) throw new Error(error.message);
    },
    [],
  );

  const signUpMerchant = useCallback(
    async (payload: {
      ownerName: string;
      businessName: string;
      branchName: string;
      email: string;
      phone: string;
      vatNumber: string;
      city: string;
      address: string;
      password: string;
    }) => {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured. Add your project URL and anon key to .env.');
      }
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.ownerName,
            phone: payload.phone,
            city: payload.city,
            vat_number: payload.vatNumber.toUpperCase(),
            role: 'merchant',
          },
        },
      });
      if (error) throw new Error(error.message);

      // If email confirmation is disabled and a session is immediately active, create the business record
      if (data.session && data.user) {
        const { data: mp } = await supabase
          .from('merchant_profiles')
          .select('id')
          .eq('profile_id', data.user.id)
          .maybeSingle();

        if (mp) {
          const slug = `${payload.businessName}-${payload.city}-${Date.now()}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
          await supabase.from('food_businesses').insert({
            merchant_id: mp.id,
            slug,
            name: payload.businessName,
            branch_name: payload.branchName,
            city: payload.city,
            district: payload.city,
            address: payload.address,
            latitude: payload.city === 'Limassol' ? 34.6786 : payload.city === 'Larnaca' ? 34.9144 : payload.city === 'Paphos' ? 34.7564 : 35.1725,
            longitude: payload.city === 'Limassol' ? 33.0413 : payload.city === 'Larnaca' ? 33.6352 : payload.city === 'Paphos' ? 32.4112 : 33.3623,
            phone: payload.phone,
            vat_number: payload.vatNumber.toUpperCase(),
            kyc_status: 'pending',
            is_operational: false,
          });
        }
      }
    },
    [],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const redirectTo = Linking.createURL('reset-password');

  console.log('Password recovery redirect:', redirectTo);

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) throw new Error(error.message);
}, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'city' | 'avatar_url'>>) => {
      if (!profile || !isSupabaseConfigured) {
        throw new Error('Sign in with a configured Supabase project to update your profile.');
      }
      const { error } = await supabase.from('profiles').update(patch).eq('id', profile.id);
      if (error) throw new Error(error.message);
      await loadProfiles(profile.id);
    },
    [loadProfiles, profile],
  );

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setLangState(lang);
      if (profile && isSupabaseConfigured) {
        await supabase.from('profiles').update({ preferred_language: lang }).eq('id', profile.id);
      }
    },
    [profile],
  );

  const refreshProfile = useCallback(async () => {
    if (session?.user) await loadProfiles(session.user.id);
  }, [loadProfiles, session?.user]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setCustomerProfile(null);
    setMerchantProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        customerProfile,
        merchantProfile,
        language,
        isLoading,
        isConfigured: isSupabaseConfigured,
        setLanguage,
        refreshProfile,
        signIn,
        signUpCustomer,
        signUpMerchant,
        requestPasswordReset,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
