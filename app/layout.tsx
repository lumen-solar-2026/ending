import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Noto_Sans_KR } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const notoKr = Noto_Sans_KR({ subsets: ['latin'], variable: '--font-noto-kr' })

export const metadata: Metadata = {
  title: 'FOCUS ON YOU | Ending Credits',
  description: '함께한 모든 순간을 돌아보는 FOCUS ON YOU 엔딩 크레딧.',
}
export const viewport: Viewport = { themeColor: '#211c24' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko" className="bg-background"><body className={`${geist.variable} ${geistMono.variable} ${notoKr.variable} font-sans antialiased`}>{children}</body></html>
}
