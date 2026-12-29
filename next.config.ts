import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  trailingSlash: true, // Enforce trailing slashes (/) for 100% WordPress URL compatibility & SEO ranking preservation
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image patterns.
  images: {
    unoptimized: true,
    minimumCacheTTL: 604800, // 7 days image cache
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'aitoolhindi.online',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'aitoolhindi.online',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.aitoolhindi.online',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: '*.aitoolhindi.online',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  outputFileTracingExcludes: {
    '*': [
      './public/wp-content/**',
      './public/assets/**',
      './public/initial-articles-backup.json',
      './public/posts.json',
      './public/posts-by-slug/**',
      './data/articles-backup.json',
      './data/posts.json',
      './node_modules/@firebase/firestore/dist/index.node.mjs',
      './node_modules/@grpc/**',
      './node_modules/firebase-tools/**',
      './node_modules/@google/genai/**',
    ],
  },
  experimental: {
    staleTimes: {
      dynamic: 604800, // 7 days client router cache for visited pages
      static: 604800,
    },
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/wp-content/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/admin-panel/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/((?!api|admin|sw\\.js|_next/static|_next/image|_next/webpack-hmr|__nextjs|wp-content|tool-logos|assets|favicon\\.ico).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/page/:num/',
        destination: '/',
        permanent: true,
      },
      {
        source: '/page/:num',
        destination: '/',
        permanent: true,
      },
      {
        source: '/feed/',
        destination: '/',
        permanent: true,
      },
      {
        source: '/feed',
        destination: '/',
        permanent: true,
      },
      {
        source: '/ai-se-drone-video-kaise-banaye-high-end-drone-footage-generate--e0-a4-95-e0-a4-b0-e0-a5-87-e0-a4-82-free--e0-a4-ae-e0-a5-87-e0-a4-82/',
        destination: '/ai-se-drone-video-kaise-banaye-free-me/',
        permanent: true,
      },
      {
        source: '/ai-se-drone-video-kaise-banaye-high-end-drone-footage-generate--e0-a4-95-e0-a4-b0-e0-a5-87-e0-a4-82-free--e0-a4-ae-e0-a5-87-e0-a4-82',
        destination: '/ai-se-drone-video-kaise-banaye-free-me/',
        permanent: true,
      },
      {
        source: '/ai-se-prompt-kaise-banaye-basics--e0-a4-b8-e0-a5-87-advanced--e0-a4-a4-e0-a4-95-e0-a5-a4--e0-a4-85-e0-a4-9a-e0-a5-8d-e0-a4-9b-e0-a5-87-prompts--e0-a4-b8-e0-a5-87-images-videos-code--e0-a4-b8/',
        destination: '/ai-se-prompt-kaise-banaye/',
        permanent: true,
      },
      {
        source: '/ai-se-prompt-kaise-banaye-basics--e0-a4-b8-e0-a5-87-advanced--e0-a4-a4-e0-a4-95-e0-a5-a4--e0-a4-85-e0-a4-9a-e0-a5-8d-e0-a4-9b-e0-a5-87-prompts--e0-a4-b8-e0-a5-87-images-videos-code--e0-a4-b8',
        destination: '/ai-se-prompt-kaise-banaye/',
        permanent: true,
      },
      {
        source: '/happy-new-year-2027-ai-photo-editing-prompts/',
        destination: '/prompts/happy-new-year-2027-ai-photo-editing-prompts/',
        permanent: true,
      },
      {
        source: '/happy-new-year-2027-ai-photo-editing-prompts',
        destination: '/prompts/happy-new-year-2027-ai-photo-editing-prompts/',
        permanent: true,
      },
    ];
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
