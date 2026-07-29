import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Slide Builder',
  description: 'Excel-driven PowerPoint slide builder'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-slate-900">
        <div className="min-h-screen p-6">{children}</div>
      </body>
    </html>
  );
}
