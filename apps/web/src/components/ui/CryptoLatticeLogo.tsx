import clsx from 'clsx'

interface LogoProps {
  className?: string
  markClassName?: string
  showWordmark?: boolean
  theme?: 'dark' | 'light'
}

export function CryptoLatticeMark({
  className = 'h-8 w-8'
}: {
  className?: string
  theme?: 'dark' | 'light'
}) {
  return (
    <span
      className={clsx(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl',
        className
      )}
    >
      <img
        src="/cryptolattice-logo.jpg"
        alt="CryptoLattice"
        className="h-full w-full scale-[1.55] object-cover"
      />
    </span>
  )
}

export function CryptoLatticeLogo({
  className,
  markClassName = 'h-8 w-8',
  showWordmark = true,
  theme = 'dark'
}: LogoProps) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5 whitespace-nowrap', className)}>
      <CryptoLatticeMark className={markClassName} theme={theme} />
      {showWordmark && (
        <span
          className={clsx(
            'text-[15px] font-semibold tracking-[-0.02em]',
            theme === 'dark' ? 'text-[#ededed]' : 'text-[#171717]'
          )}
        >
          CryptoLattice
        </span>
      )}
    </span>
  )
}
