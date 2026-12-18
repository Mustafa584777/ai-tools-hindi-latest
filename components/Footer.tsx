import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#1A2138] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3.5 md:col-span-1">
          <div className="flex items-center gap-2.5 text-white font-bold text-lg tracking-tight">
            <div className="w-8 h-8 relative rounded-lg overflow-hidden bg-white/10 shrink-0">
              <Image
                src="/logo.png"
                alt="Aitoolhindi.online Logo"
                fill
                sizes="32px"
                loading="lazy"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <span>Aitoolhindi.online</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-300/90">
            सरल हिंदी में प्रैक्टिकल AI ट्यूटोरियल्स, प्रॉम्प्ट गाइड्स और टूल्स की सही जानकारी।
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-white font-semibold text-sm">Quick Links</h4>
          <ul className="space-y-2 text-sm text-slate-300/90">
            <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
            <li><Link href="/free-tools" rel="nofollow" className="hover:text-white transition-colors text-[#F59E0B] font-semibold">Free AI Tools</Link></li>
            <li><Link href="/tools" rel="nofollow" className="hover:text-white transition-colors">AI Tools Directory</Link></li>
            <li><Link href="/about-us" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link href="/contact-us" className="hover:text-white transition-colors">Contact Us</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-white font-semibold text-sm">Policies &amp; Legal</h4>
          <ul className="space-y-2 text-sm text-slate-300/90">
            <li><Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms-conditions" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link href="/disclaimer" className="hover:text-white transition-colors">Disclaimer</Link></li>
            <li><Link href="/correction-policy" className="hover:text-white transition-colors">Correction Policy</Link></li>
            <li><Link href="/fact-checking-policy" className="hover:text-white transition-colors">Fact-Checking Policy</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-white font-semibold text-sm">Ethics &amp; Compliance</h4>
          <ul className="space-y-2 text-sm text-slate-300/90">
            <li><Link href="/dmca-policy" className="hover:text-white transition-colors">DMCA Policy</Link></li>
            <li><Link href="/dnpa-code-of-ethics" className="hover:text-white transition-colors">DNPA Code of Ethics</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 border-t border-white/10 text-center text-xs text-slate-400">
        &copy; {new Date().getFullYear()} Aitoolhindi.online. All rights reserved.
      </div>
    </footer>
  );
}
