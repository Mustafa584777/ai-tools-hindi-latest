import type { Metadata } from 'next';
import Promo3DExplainerClient from '@/components/Promo3DExplainerClient';

export const metadata: Metadata = {
  title: '3D Explainer Animation (5s) | Aitoolhindi.online',
  description: 'Interactive 5-second 3D motion-graphics explainer showcasing aitoolhindi.online.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function Promo3DPage() {
  return <Promo3DExplainerClient />;
}
