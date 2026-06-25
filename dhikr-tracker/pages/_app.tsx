import type { AppProps } from 'next/app'
import { Toaster } from 'react-hot-toast'
import '../styles/globals.css'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1C2A38',
            color: '#F5EDD6',
            border: '1px solid rgba(201, 168, 76, 0.3)',
            fontFamily: 'Inter, sans-serif',
          },
          success: {
            iconTheme: { primary: '#C9A84C', secondary: '#0F1923' },
          },
          error: {
            iconTheme: { primary: '#C0392B', secondary: '#fff' },
          },
        }}
      />
    </>
  )
}
