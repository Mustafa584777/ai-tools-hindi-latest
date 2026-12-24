import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans, Noto_Sans_Devanagari } from 'next/font/google';
import CacheRegistrar from '@/components/CacheRegistrar';
import './globals.css'; // Global styles

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const notoHindi = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-hindi',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://aitoolhindi.online'),
  title: 'AI Tool Hindi (Aitoolhindi.online) – हिंदी AI ट्यूटोरियल्स और गाइड्स',
  description: 'Aitoolhindi.online पर सीखें ChatGPT, Gemini, AI Photo और Video बनाने के आसान हिंदी ट्यूटोरियल्स, सही प्रॉम्प्ट्स और टूल्स की प्रैक्टिकल जानकारी।',
  openGraph: {
    siteName: 'Aitoolhindi.online',
    locale: 'hi_IN',
    url: 'https://aitoolhindi.online/',
    title: 'AI Tool Hindi (Aitoolhindi.online) – हिंदी AI ट्यूटोरियल्स और गाइड्स',
    description: 'ChatGPT, Gemini, AI Photo और Video बनाने के आसान हिंदी ट्यूटोरियल्स और प्रॉम्प्ट गाइड्स।',
    type: 'website',
    images: [
      {
        url: 'https://aitoolhindi.online/logo.png',
        alt: 'Aitoolhindi.online Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Tool Hindi (Aitoolhindi.online) – हिंदी AI ट्यूटोरियल्स और गाइड्स',
    description: 'ChatGPT, Gemini, AI Photo और Video बनाने के आसान हिंदी ट्यूटोरियल्स और प्रॉम्प्ट गाइड्स।',
    images: ['https://aitoolhindi.online/logo.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1.0,
  maximumScale: 2.0,
  userScalable: true,
};

const SITE_SCHEMA_JSON = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://aitoolhindi.online/#organization',
      name: 'Aitoolhindi.online',
      alternateName: 'AI Tool Hindi',
      url: 'https://aitoolhindi.online/',
      logo: {
        '@type': 'ImageObject',
        url: 'https://aitoolhindi.online/logo.png',
      },
      email: 'support@aitoolhindi.online',
      founder: {
        '@type': 'Person',
        name: 'Anwar',
        url: 'https://aitoolhindi.online/about-us/',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://aitoolhindi.online/#website',
      url: 'https://aitoolhindi.online/',
      name: 'Aitoolhindi.online',
      alternateName: 'AI Tool Hindi',
      inLanguage: 'hi',
      publisher: {
        '@id': 'https://aitoolhindi.online/#organization',
      },
    },
  ],
}).replace(/</g, '\\u003c');

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('ath_theme')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: SITE_SCHEMA_JSON }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${plusJakarta.variable} ${notoHindi.variable} bg-white md:bg-[#FDF7EF] text-[#171D2F] antialiased min-h-screen flex flex-col`}
      >
        <CacheRegistrar />
        {children}
        {/* Google tag (gtag.js) deferred until after load */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-RRHCK8H04T"
          strategy="lazyOnload"
        />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-RRHCK8H04T');
          `}
        </Script>
        {/* Microsoft Clarity */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            try {
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];
                if(y&&y.parentNode){y.parentNode.insertBefore(t,y);}else{l.head.appendChild(t);}
              })(window, document, "clarity", "script", "zy0mz61fjr");
            } catch (e) {}
          `}
        </Script>
      </body>
    </html>
  );
}
