import '@/styles/globals.css'

import { ThemeProvider } from '@/components/theme/theme-provider'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Toaster } from '@/components/ui/toaster'
import { cn } from '@/lib/utils'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'

export const metadata = {
  title: 'Receipts',
  description:
    'Take a photo of a receipt and see what is left of your monthly budget.',
  icons: [{ rel: 'icon', url: '/favicon.ico' }],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-sans antialiased',
          `${GeistSans.variable} ${GeistMono.variable}`
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ThemeToggle shortcutOnly />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
