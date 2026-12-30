import type { Metadata } from 'next';
import { BodyMode } from '@/components/UI/BodyMode';
import { SimpleProviders } from '@/components/UI/SimpleProviders';
import './simple.css';

export const metadata: Metadata = {
  title: 'Anish Portfolio',
  description: 'Anish Portfolio - React | Next.js | Tailwind CSS',
};

export default function SimpleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="simple-root">
      <BodyMode mode="simple" />
      <SimpleProviders>{children}</SimpleProviders>
    </div>
  );
}
