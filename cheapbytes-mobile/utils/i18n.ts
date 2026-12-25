export type AppLanguage = 'en' | 'el';

const STRINGS = {
  en: {
    explore: 'Explore',
    map: 'Map',
    orders: 'Orders',
    community: 'Community',
    cart: 'Cart',
    profile: 'Profile',
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    scan: 'Scan QR',
    reports: 'Reports',
    settings: 'Settings',
    overview: 'Overview',
    merchants: 'Merchants',
    bags: 'Bags',
    discounts: 'Discounts',
    finance: 'Finance',
    customers: 'Customers',
    save: 'Save',
    cancel: 'Cancel',
    loading: 'Loading...',
    retry: 'Retry',
  },
  el: {
    explore: 'Εξερεύνηση',
    map: 'Χάρτης',
    orders: 'Παραγγελίες',
    community: 'Κοινότητα',
    cart: 'Καλάθι',
    profile: 'Προφίλ',
    dashboard: 'Πίνακας',
    inventory: 'Αποθέματα',
    scan: 'Σάρωση QR',
    reports: 'Αναφορές',
    settings: 'Ρυθμίσεις',
    overview: 'Σύνοψη',
    merchants: 'Συνεργάτες',
    bags: 'Τσάντες',
    discounts: 'Εκπτώσεις',
    finance: 'Οικονομικά',
    customers: 'Πελάτες',
    save: 'Αποθήκευση',
    cancel: 'Ακύρωση',
    loading: 'Φόρτωση...',
    retry: 'Επανάληψη',
  },
} as const;

export function t(lang: AppLanguage, key: keyof typeof STRINGS.en): string {
  return STRINGS[lang][key] ?? STRINGS.en[key];
}
