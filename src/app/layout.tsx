import type { Metadata } from 'next';
import { Outfit, Playfair_Display } from 'next/font/google';
import { CartProvider } from '@/components/CartContext';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Streevastras | Elegance in Every Thread',
    template: '%s | Streevastras',
  },
  description:
    "Shop premium women's ethnic wear. High-quality Kurta Sets, gorgeous Sarees, and silk Dupattas crafted for comfort and festive elegance.",
  keywords: [
    'Streevastras',
    'Kurta Sets',
    'Sarees',
    'Dupattas',
    'Ethnic Wear',
    'Womens Fashion',
    'Indian Clothing',
  ],
  openGraph: {
    title: 'Streevastras | Elegance in Every Thread',
    description:
      "Shop premium women's ethnic wear. High-quality Kurta Sets, gorgeous Sarees, and silk Dupattas.",
    type: 'website',
    locale: 'en_IN',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${outfit.variable} ${playfair.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
