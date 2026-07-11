import React from 'react';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import ProductDetailsClient from './ProductDetailsClient';

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

// Generate dynamic metadata based on product
export async function generateMetadata({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await db.getProductById(id);
  
  if (!product) {
    return {
      title: 'Product Not Found'
    };
  }

  return {
    title: product.name,
    description: product.description.substring(0, 160)
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  
  // Fetch product data on the server
  const product = await db.getProductById(id);

  if (!product) {
    notFound();
  }

  return (
    <div className="container" style={{ paddingTop: '20px' }}>
      <ProductDetailsClient product={product} />
    </div>
  );
}
