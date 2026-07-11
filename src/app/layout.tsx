import type { Metadata } from 'next';
import { CartProvider } from '@/components/CartContext';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Streevastras | Elegance in Every Thread',
    template: '%s | Streevastras'
  },
  description: "Shop premium women's ethnic wear. High-quality Kurta Sets, gorgeous Sarees, and silk Dupattas crafted for comfort and festive elegance.",
  keywords: ['Streevastras', 'Kurta Sets', 'Sarees', 'Dupattas', 'Ethnic Wear', 'Womens Fashion', 'Indian Clothing'],
  openGraph: {
    title: 'Streevastras | Elegance in Every Thread',
    description: "Shop premium women's ethnic wear. High-quality Kurta Sets, gorgeous Sarees, and silk Dupattas.",
    type: 'website',
    locale: 'en_IN',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
