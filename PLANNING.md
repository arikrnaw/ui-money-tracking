# ui-money-tracking — Planning & Architecture

Frontend web app untuk **Personal & Family Finance Money Tracking** (terhubung ke `api-money-tracking`), menggunakan **React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Radix UI** dengan sistem desain **Vitra — Liquid Glass Admin** (selaras `saas-ui` / `ui-saas`).

## Tech Stack
- **React 19 + TypeScript + Vite 6** (port dev `5177`, preview `4177`)
- **Tailwind CSS v4 + Radix UI (shadcn-style)** dengan suite komponen **Vitra Liquid Glass** (`GlassCard`, `GlassDrawer`, `GlassCommandMenu`, `GlassConfirmDialog`, `TahoeBackdrop`, `WallpaperSwitcher`)
- **TanStack Query v5 + Axios** (JWT Bearer + auto-refresh queue + header `X-Household-Id` & `Accept-Language`)
- **Zustand** (`auth.store`, `ui.store`) + **Framer Motion** + **Recharts** + **Lucide React** + **Sonner**
- **Bilingual i18n**: Bahasa Indonesia (default) & English

## Fitur Tema Vitra + Finance UX
- **Mode Tema**: Light / Dark / System
- **Wallpaper HD**: macOS Tahoe (Day/Night), Alpine, Silk, Prism, Minimal + upload foto kustom
- **Kontrol Kaca**: Background Darkness slider, Glass Refraction (`subtle` / `balanced` / `frosted`), Table Density (`comfortable` / `compact`)
- **Accent Color**: 6 preset Vitra (default `Emerald` untuk nuansa keuangan)
- **Privacy Mode (👁️)**: Sembunyikan/tampilkan seluruh nominal uang (`Rp •••••••`) dari header
- **Global Quick Add & `Cmd+K`**: Catat pemasukan/pengeluaran/transfer instan dari halaman mana saja

## Modul Halaman
1. **Auth** (`/login`, `/register`)
2. **Dashboard Overview** (`/`) — Net Worth, Cashflow KPI, Grafik Income vs Expense, Donut Pengeluaran, Status Budget, Tagihan Mendatang, Transaksi Terbaru
3. **Transactions** (`/transactions`) — Ledger harian, filter lengkap, Quick Add/Edit Drawer (Income/Expense/Transfer), Export CSV
4. **Wallets** (`/wallets`) — Kartu saldo per dompet/bank/e-wallet/investasi, toggle Net Worth, Rekonsiliasi Saldo
5. **Budgets** (`/budgets`) — Progress bar bulanan per kategori (`safe` / `warning` / `exceeded`), salin budget bulan lalu
6. **Saving Goals** (`/goals`) — Target tabungan dengan progress & setor/tarik saldo
7. **Debts & Receivables** (`/debts`) — Tab Hutang & Piutang, indikator jatuh tempo, catat cicilan/pelunasan
8. **Recurring & Bills** (`/recurring`) — Jadwal tagihan & pemasukan rutin, tombol "Catat Sekarang"
9. **Analytics & Reports** (`/analytics`) — Tren arus kas 6–12 bulan, perbandingan kategori, pertumbuhan Net Worth, ekspor laporan
10. **Categories & Tags** (`/categories`) — Kelola kategori (ikon & warna) dan tag
11. **Household / Family** (`/household`) — Pengaturan buku kas, tanggal gajian/cutoff, kelola anggota keluarga & audit log
12. **Settings** (`/settings`) — Profil, ubah password, preferensi privasi, dan Vitra Appearance Studio
