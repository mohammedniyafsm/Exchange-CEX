import React from 'react'

export interface CoinMeta {
  symbol: string
  name: string
  pair: string
  color: string
  bgTint: string
}

export const CRYPTO_COINS: CoinMeta[] = [
  { symbol: 'BTC', name: 'Bitcoin', pair: 'BTC-USDC', color: '#F7931A', bgTint: 'rgba(247,147,26,0.12)' },
  { symbol: 'ETH', name: 'Ethereum', pair: 'ETH-USDC', color: '#627EEA', bgTint: 'rgba(98,126,234,0.12)' },
  { symbol: 'SOL', name: 'Solana', pair: 'SOL-USDC', color: '#14F195', bgTint: 'rgba(20,241,149,0.14)' },
  { symbol: 'BNB', name: 'BNB', pair: 'BNB-USDC', color: '#F3BA2F', bgTint: 'rgba(243,186,47,0.14)' },
  { symbol: 'USDC', name: 'USD Coin', pair: 'BTC-USDC', color: '#2775CA', bgTint: 'rgba(39,117,202,0.12)' },
  { symbol: 'USDT', name: 'Tether', pair: 'ETH-USDC', color: '#26A17B', bgTint: 'rgba(38,161,123,0.12)' },
  { symbol: 'AVAX', name: 'Avalanche', pair: 'SOL-USDC', color: '#E84142', bgTint: 'rgba(232,65,66,0.12)' },
  { symbol: 'ARB', name: 'Arbitrum', pair: 'ETH-USDC', color: '#28A0F0', bgTint: 'rgba(40,160,240,0.12)' },
  { symbol: 'OP', name: 'Optimism', pair: 'ETH-USDC', color: '#FF0420', bgTint: 'rgba(255,4,32,0.12)' },
  { symbol: 'LINK', name: 'Chainlink', pair: 'BTC-USDC', color: '#375BD2', bgTint: 'rgba(55,91,210,0.12)' },
  { symbol: 'MATIC', name: 'Polygon', pair: 'ETH-USDC', color: '#8247E5', bgTint: 'rgba(130,71,229,0.12)' },
  { symbol: 'UNI', name: 'Uniswap', pair: 'ETH-USDC', color: '#FF007A', bgTint: 'rgba(255,0,122,0.12)' },
  { symbol: 'AAVE', name: 'Aave', pair: 'ETH-USDC', color: '#B6509E', bgTint: 'rgba(182,80,158,0.12)' },
  { symbol: 'SUI', name: 'Sui', pair: 'SOL-USDC', color: '#4DA2FF', bgTint: 'rgba(77,162,255,0.12)' },
  { symbol: 'TON', name: 'Toncoin', pair: 'BTC-USDC', color: '#0098EA', bgTint: 'rgba(0,152,234,0.12)' }
]

const GENERATED_TOKEN_IMAGES: Record<string, string> = {
  BTC: '/tokens/btc.jpg',
  ETH: '/tokens/eth.jpg',
  SOL: '/tokens/sol.jpg',
  USDC: '/tokens/usdc.jpg',
  BNB: '/tokens/bnb.jpg',
  AVAX: '/tokens/avax.jpg',
  ARB: '/tokens/arb.jpg',
  OP: '/tokens/op.jpg',
  LINK: '/tokens/link.jpg',
  UNI: '/tokens/uni.jpg',
  AAVE: '/tokens/aave.jpg',
  TON: '/tokens/ton.jpg'
}

export function CoinGlyph({ symbol, className = 'h-5 w-5' }: { symbol: string; className?: string }) {
  const localSrc = GENERATED_TOKEN_IMAGES[symbol]
  if (localSrc) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0b0d10] ${className}`}
      >
        <img
          src={localSrc}
          alt={symbol}
          className="h-full w-full scale-[1.42] object-cover"
        />
      </span>
    )
  }

  switch (symbol) {
    case 'BTC':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#F7931A" />
          <path
            d="M14.7 10.6c.2-1.3-.8-2-2.2-2.5l.4-1.8-1.1-.3-.4 1.7-.9-.2.4-1.7-1.1-.3-.4 1.8-.7-.2-1.5-.4-.3 1.2s.8.2.8.2c.4.1.5.4.5.6l-.5 2.1-.8 3.2c-.1.2-.2.4-.6.3l-.8-.2-.5 1.3 1.4.4.8.2-.4 1.8 1.1.3.4-1.8.9.2-.4 1.8 1.1.3.4-1.8c1.9.4 3.3.2 3.9-1.5.5-1.4 0-2.2-1-2.7.7-.2 1.2-.6 1.4-1.6zm-2.4 3.4c-.3 1.4-2.6.6-3.4.4l.6-2.4c.8.2 3.2.6 2.8 2zm.3-3.4c-.3 1.2-2.2.6-2.9.4l.5-2.2c.7.2 2.7.5 2.4 1.8z"
            fill="#fff"
          />
        </svg>
      )
    case 'ETH':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#627EEA" />
          <path d="M12 5.5v4.8l4.1 1.8L12 5.5z" fill="#fff" fillOpacity="0.7" />
          <path d="M12 5.5L7.9 12.1 12 10.3V5.5z" fill="#fff" />
          <path d="M12 15.2v3.3l4.1-5.7-4.1 2.4z" fill="#fff" fillOpacity="0.7" />
          <path d="M12 18.5v-3.3l-4.1-2.4 4.1 5.7z" fill="#fff" />
          <path d="M12 14.4l4.1-2.3L12 10.3v4.1z" fill="#fff" fillOpacity="0.45" />
          <path d="M7.9 12.1l4.1 2.3v-4.1l-4.1 1.8z" fill="#fff" fillOpacity="0.8" />
        </svg>
      )
    case 'SOL':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#0B111A" />
          <path d="M7.5 14.8l1.2-1.3h7.8l-1.2 1.3H7.5z" fill="#14F195" />
          <path d="M7.5 9.2l1.2-1.3h7.8l-1.2 1.3H7.5z" fill="#00C2FF" />
          <path d="M16.5 12l-1.2-1.3H7.5l1.2 1.3h7.8z" fill="#9945FF" />
        </svg>
      )
    case 'BNB':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#F3BA2F" />
          <path
            d="M9.4 10.9L12 8.3l2.6 2.6 1.5-1.5L12 5.3 7.9 9.4l1.5 1.5zm-4.1 1.1l1.5-1.5 1.5 1.5-1.5 1.5L5.3 12zm4.1 1.1L12 15.7l2.6-2.6 1.5 1.5L12 18.7l-4.1-4.1 1.5-1.5zm6.3-1.1l1.5-1.5 1.5 1.5-1.5 1.5-1.5-1.5zM12 10.5l1.5 1.5-1.5 1.5-1.5-1.5 1.5-1.5z"
            fill="#fff"
          />
        </svg>
      )
    case 'USDC':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#2775CA" />
          <path
            d="M12 6.5v1.3m0 8.4v1.3M9.8 14.4c0 .9.9 1.5 2.2 1.5s2.1-.6 2.1-1.5c0-.8-.6-1.2-2.1-1.5-1.5-.3-2.1-.7-2.1-1.5 0-.9.8-1.5 2.1-1.5s2 .6 2 1.4"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'USDT':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#26A17B" />
          <path
            d="M7.5 8h9v1.8h-3.4v1.5c2 .1 3.5.5 3.5 1s-1.5.9-3.5 1V17h-2.2v-3.7c-2-.1-3.5-.5-3.5-1s1.5-.9 3.5-1V9.8H7.5V8z"
            fill="#fff"
          />
        </svg>
      )
    case 'AVAX':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#E84142" />
          <path d="M12 6.8l-4.6 8.4h2.5l2.1-3.9 2.1 3.9h2.5L12 6.8z" fill="#fff" />
          <path d="M14.2 15.2l1.4-2.5 1.4 2.5h-2.8z" fill="#fff" fillOpacity="0.85" />
        </svg>
      )
    case 'LINK':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#375BD2" />
          <path
            d="M12 6.5l4.8 2.8v5.4L12 17.5l-4.8-2.8V9.3L12 6.5z"
            stroke="#fff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'ARB':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#213147" />
          <path d="M12 6.5l4.6 2.6v5.8L12 17.5l-4.6-2.6V9.1L12 6.5z" stroke="#28A0F0" strokeWidth="1.6" />
          <path d="M10.2 14.5l1.8-4.5 1.8 4.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'OP':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#FF0420" />
          <circle cx="9.6" cy="12" r="2.1" stroke="#fff" strokeWidth="1.6" />
          <path d="M13.5 14.2V9.8h1.7c.9 0 1.4.5 1.4 1.3s-.5 1.3-1.4 1.3h-1.7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'MATIC':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#8247E5" />
          <path
            d="M14.8 10.3l-1.8 1-1.8-1V8.2l1.8-1 1.8 1v2.1zm-5.6 3.4l-1.8 1-1.8-1v-2.1l1.8-1 1.8 1v2.1zm5.6 2.1l-1.8 1-1.8-1v-2.1l1.8-1 1.8 1v2.1z"
            fill="#fff"
          />
        </svg>
      )
    case 'UNI':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#FF007A" />
          <path d="M8.5 15.5c1.2-3 2.5-5.5 6-7-.5 2.5-.2 4.8 1 6.8" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="14.5" cy="11.5" r="1" fill="#fff" />
        </svg>
      )
    case 'AAVE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#B6509E" />
          <path d="M8.5 16l3.5-8.5L15.5 16M9.8 13.2h4.4" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'SUI':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#4DA2FF" />
          <path d="M12 6.8c2.2 2.7 3.8 4.8 3.8 6.9a3.8 3.8 0 11-7.6 0c0-2.1 1.6-4.2 3.8-6.9z" fill="#fff" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" fill="#0098EA" />
          <path d="M8 9.5h8l-4 7-4-7z" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      )
  }
}
