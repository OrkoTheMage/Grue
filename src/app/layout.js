import '../styles/globals.css'

export const metadata = {
  title: 'Grue',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject
          attributes like data-gr-ext-installed onto <body> before React hydrates,
          which would otherwise trigger a false hydration mismatch warning. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
