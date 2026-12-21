import { useUIStore } from '@/stores/ui.store'
import type { Locale } from '@/constants/wallpapers'

const DICT: Record<Locale, Record<string, string>> = {
  id: {
    'nav.groupOverview': 'Ringkasan & Arus Kas',
    'nav.groupPlanning': 'Perencanaan Keuangan',
    'nav.groupManage': 'Analitik & Pengaturan',
    'nav.dashboard': 'Dashboard',
    'nav.dashboardDesc': 'Net worth, arus kas bulanan, budget & tagihan mendatang',
    'nav.transactions': 'Transaksi',
    'nav.transactionsDesc': 'Catat pemasukan, pengeluaran, transfer & ekspor CSV',
    'nav.wallets': 'Dompet & Rekening',
    'nav.walletsDesc': 'Bank, e-wallet, tunai, investasi & rekonsiliasi saldo',
    'nav.budgets': 'Anggaran (Budget)',
    'nav.budgetsDesc': 'Batas pengeluaran bulanan per kategori',
    'nav.goals': 'Target Tabungan',
    'nav.goalsDesc': 'Dana darurat, liburan & target finansial keluarga',
    'nav.debts': 'Hutang & Piutang',
    'nav.debtsDesc': 'Pantau cicilan hutang, piutang & jatuh tempo',
    'nav.recurring': 'Tagihan Rutin',
    'nav.recurringDesc': 'Jadwal gajian, tagihan listrik, internet & langganan',
    'nav.assistant': 'Pengingat & Belanja',
    'nav.assistantDesc': 'Pengingat bebas (WA & Push) dan daftar belanja keluarga',
    'nav.analytics': 'Analitik & Laporan',
    'nav.analyticsDesc': 'Tren arus kas 6-12 bulan & distribusi pengeluaran',
    'nav.categories': 'Kategori & Tag',
    'nav.categoriesDesc': 'Kelola kategori pemasukan/pengeluaran dan label',
    'nav.household': 'Keluarga & Buku Kas',
    'nav.householdDesc': 'Kelola buku kas bersama, anggota & riwayat aktivitas',
    'nav.settings': 'Pengaturan',
    'nav.settingsDesc': 'Profil akun, keamanan & tampilan Chilo Liquid Glass',

    'common.search': 'Cari menu...',
    'common.searchQuick': 'Pencarian cepat',
    'common.searchMenuActions': 'Cari menu atau aksi...',
    'common.live': 'Tersinkron',
    'common.active': 'Aktif',
    'common.cancel': 'Batal',
    'common.confirm': 'Konfirmasi',
    'common.processing': 'Memproses...',
    'common.save': 'Simpan',
    'common.create': 'Tambah',
    'common.edit': 'Ubah',
    'common.delete': 'Hapus',
    'common.navigate': 'Navigasi',
    'common.open': 'Buka',
    'common.results': '{count} hasil',
    'common.quickAdd': 'Catat Transaksi',
    'common.tryAgain': 'Coba Lagi',
    'common.backToDashboard': 'Kembali ke Dashboard',
    'error.boundaryTitle': 'Terjadi kesalahan pada tampilan',
    'error.boundaryDesc': 'Komponen mengalami error tak terduga. Anda bisa memuat ulang atau kembali ke Dashboard.',

    'sidebar.expand': 'Perluas sidebar',
    'header.accountSettings': 'Pengaturan Akun',
    'header.signOut': 'Keluar',
    'header.sessionEnded': 'Sesi berakhir. Sampai jumpa kembali!',
    'header.privacyOn': 'Mode Privasi aktif (nominal disamarkan)',
    'header.privacyOff': 'Nominal keuangan ditampilkan',

    'cmd.navigation': 'Navigasi Halaman',
    'cmd.quickActions': 'Aksi Cepat',
    'cmd.placeholder': 'Ketik nama halaman atau aksi...',
    'cmd.quickTransaction': 'Catat Transaksi Baru',
    'cmd.togglePrivacy': 'Sembunyikan / Tampilkan Nominal',

    'confirm.typeToConfirmPrefix': 'Ketik',
    'confirm.typeToConfirmSuffix': 'untuk konfirmasi.',

    'theme.appearance': 'Tampilan',
    'theme.light': 'Terang',
    'theme.dark': 'Gelap',
    'theme.system': 'Sistem',
    'theme.switched': 'Tema diubah ke {theme}',
    'theme.switchAction': 'Ganti ke tema {theme}',

    'lang.label': 'Bahasa',
    'lang.id': 'Indonesia',
    'lang.en': 'English',
    'lang.switchTo': 'Ganti bahasa ke {lang}',

    'wallpaper.title': 'Wallpaper & Kaca Chilo',
    'wallpaper.subtitle': 'Kustomisasi latar belakang dan efek Liquid Glass',
    'wallpaper.uploadPhoto': 'Upload Foto Kustom',
    'wallpaper.invalidFile': 'Format gambar tidak valid atau terlalu besar (maks 4MB).',
    'wallpaper.customApplied': 'Wallpaper kustom diterapkan.',
    'wallpaper.setTo': 'Wallpaper diubah ke {name}',
    'wallpaper.lightDarkness': 'Kegelapan Latar (Light)',
    'wallpaper.darkDarkness': 'Kegelapan Latar (Dark)',
    'wallpaper.bright': 'Cerah',
    'wallpaper.glassClarity': 'Refraksi Kaca',
    'wallpaper.glassSetTo': 'Efek kaca diubah ke {mode}',
    'wallpaper.accentColor': 'Warna Aksen',
    'wallpaper.accentSetTo': 'Warna aksen diubah ke {accent}',
  },
  en: {
    'nav.groupOverview': 'Overview & Cashflow',
    'nav.groupPlanning': 'Financial Planning',
    'nav.groupManage': 'Insights & Settings',
    'nav.dashboard': 'Dashboard',
    'nav.dashboardDesc': 'Net worth, monthly cashflow, budgets & upcoming bills',
    'nav.transactions': 'Transactions',
    'nav.transactionsDesc': 'Record income, expenses, transfers & export CSV',
    'nav.wallets': 'Wallets & Accounts',
    'nav.walletsDesc': 'Banks, e-wallets, cash, investments & reconciliation',
    'nav.budgets': 'Budgets',
    'nav.budgetsDesc': 'Monthly spending limits by category',
    'nav.goals': 'Saving Goals',
    'nav.goalsDesc': 'Emergency fund, trips & family savings targets',
    'nav.debts': 'Debts & Receivables',
    'nav.debtsDesc': 'Track payables, receivables & installments',
    'nav.recurring': 'Recurring Bills',
    'nav.recurringDesc': 'Scheduled salary, utilities & subscriptions',
    'nav.assistant': 'Reminders & Shopping',
    'nav.assistantDesc': 'Custom WA/Push reminders and shared family shopping list',
    'nav.analytics': 'Analytics & Reports',
    'nav.analyticsDesc': '6-12 month cashflow trends & category breakdown',
    'nav.categories': 'Categories & Tags',
    'nav.categoriesDesc': 'Manage income/expense categories and tags',
    'nav.household': 'Family & Households',
    'nav.householdDesc': 'Shared books, family members & activity logs',
    'nav.settings': 'Settings',
    'nav.settingsDesc': 'Account profile, security & Chilo Liquid Glass studio',

    'common.search': 'Search menu...',
    'common.searchQuick': 'Quick search',
    'common.searchMenuActions': 'Search menu or actions...',
    'common.live': 'Synced',
    'common.active': 'Active',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.processing': 'Processing...',
    'common.save': 'Save',
    'common.create': 'Add',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.navigate': 'Navigate',
    'common.open': 'Open',
    'common.results': '{count} results',
    'common.quickAdd': 'Add Transaction',
    'common.tryAgain': 'Try Again',
    'common.backToDashboard': 'Back to Dashboard',
    'error.boundaryTitle': 'Something went wrong',
    'error.boundaryDesc': 'An unexpected rendering error occurred. You can retry or return to Dashboard.',

    'sidebar.expand': 'Expand sidebar',
    'header.accountSettings': 'Account Settings',
    'header.signOut': 'Sign Out',
    'header.sessionEnded': 'Signed out successfully.',
    'header.privacyOn': 'Privacy Mode enabled (amounts hidden)',
    'header.privacyOff': 'Amounts visible',

    'cmd.navigation': 'Navigation',
    'cmd.quickActions': 'Quick Actions',
    'cmd.placeholder': 'Type page or action...',
    'cmd.quickTransaction': 'Record New Transaction',
    'cmd.togglePrivacy': 'Toggle Privacy Mode (Hide/Show Amounts)',

    'confirm.typeToConfirmPrefix': 'Type',
    'confirm.typeToConfirmSuffix': 'to confirm.',

    'theme.appearance': 'Appearance',
    'theme.light': 'Light',
    'theme.dark': 'Dark',
    'theme.system': 'System',
    'theme.switched': 'Theme switched to {theme}',
    'theme.switchAction': 'Switch to {theme} theme',

    'lang.label': 'Language',
    'lang.id': 'Indonesia',
    'lang.en': 'English',
    'lang.switchTo': 'Switch language to {lang}',

    'wallpaper.title': 'Chilo Wallpaper & Glass',
    'wallpaper.subtitle': 'Customize backdrop and Liquid Glass refraction',
    'wallpaper.uploadPhoto': 'Upload Custom Photo',
    'wallpaper.invalidFile': 'Invalid image format or file too large (max 4MB).',
    'wallpaper.customApplied': 'Custom wallpaper applied.',
    'wallpaper.setTo': 'Wallpaper set to {name}',
    'wallpaper.lightDarkness': 'Backdrop Darkness (Light)',
    'wallpaper.darkDarkness': 'Backdrop Darkness (Dark)',
    'wallpaper.bright': 'Bright',
    'wallpaper.glassClarity': 'Glass Refraction',
    'wallpaper.glassSetTo': 'Glass refraction set to {mode}',
    'wallpaper.accentColor': 'Accent Color',
    'wallpaper.accentSetTo': 'Accent color set to {accent}',
  },
}

export function translate(locale: Locale, key: string, params?: Record<string, string | number>): string {
  let text = DICT[locale]?.[key] ?? DICT.id[key] ?? key
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
    })
  }
  return text
}

export function useI18n() {
  const locale = useUIStore((s) => s.locale)
  const setLocale = useUIStore((s) => s.setLocale)
  const toggleLocale = useUIStore((s) => s.toggleLocale)

  const t = (key: string, params?: Record<string, string | number>): string => translate(locale, key, params)

  return { locale, setLocale, toggleLocale, t }
}
