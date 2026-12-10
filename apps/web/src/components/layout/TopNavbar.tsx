import { Bell, Search, Settings, ShieldCheck, UserCircle2 } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { CryptoLatticeLogo } from '../ui/CryptoLatticeLogo'

const navItems = [
  { label: 'Markets', to: '/markets' },
  { label: 'Trade', to: '/trade' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'Orders', to: '/orders' },
  { label: 'Wallets', to: '/wallet' }
]

export function TopNavbar() {
  const location = useLocation()

  return (
    <header className="h-14 border-b border-white/[0.08] bg-[#08090b]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4 px-5">
        <Link to="/prototypes/homepage" className="transition-opacity hover:opacity-90">
          <CryptoLatticeLogo theme="dark" markClassName="h-7 w-7" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#18181b] text-[#ededed] ring-1 ring-white/[0.08]'
                    : 'text-[#85858b] hover:bg-[#111113] hover:text-[#ededed]'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#85858b] transition-colors hover:text-[#ededed]"
            aria-label="Search"
          >
            <Search size={14} />
          </button>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#85858b] transition-colors hover:text-[#ededed]"
            aria-label="Notifications"
          >
            <Bell size={14} />
          </button>
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-[#111113] px-2.5 py-1 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4cc38a]" />
            <span className="text-[11px] font-medium text-[#ededed]">Live</span>
          </div>
          <Link
            to="/settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#85858b] transition-colors hover:text-[#ededed]"
            aria-label="Settings"
          >
            <Settings size={14} />
          </Link>
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111113] px-2.5 py-1.5">
            <UserCircle2 size={15} className="text-[#ededed]" />
            <span className="hidden text-xs font-medium text-[#ededed] sm:inline">Account</span>
          </div>
          <span className="hidden items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111113] px-2.5 py-1.5 text-[11px] text-[#85858b] sm:inline-flex">
            <ShieldCheck size={13} />
            <span>WAL</span>
          </span>
        </div>
      </div>
    </header>
  )
}
