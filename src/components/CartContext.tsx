'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, ProductVariant } from '../lib/types';

export interface CartItem {
  id: string; // combination of product.id + variant.id
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  discount: number;
  comboDiscount: number;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('streevastras_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart', e);
      }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('streevastras_cart', JSON.stringify(cart));
    }
  }, [cart, mounted]);

  const addToCart = (product: Product, variant: ProductVariant, quantity = 1) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.variant.id === variant.id);
      if (existingIndex > -1) {
        const newCart = [...prev];
        const newQty = newCart[existingIndex].quantity + quantity;
        // Limit to available stock
        newCart[existingIndex].quantity = Math.min(newQty, variant.stock_quantity);
        return newCart;
      }
      return [...prev, { id: `${product.id}-${variant.id}`, product, variant, quantity }];
    });
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  const updateQuantity = (cartItemId: string, quantity: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === cartItemId) {
          const clampedQty = Math.max(1, Math.min(quantity, item.variant.stock_quantity));
          return { ...item, quantity: clampedQty };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // Calculations
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Subtotal uses the item's individual offer_price if available, else original price
  const subtotal = cart.reduce((sum, item) => {
    const price = item.product.offer_price !== null ? item.product.offer_price : item.product.price;
    return sum + price * item.quantity;
  }, 0);

  // Calculate Combo Offer: Buy Any 2 Kurta Sets @ ₹1500
  // Eligible items: products in the 'Kurta Sets' category
  const calculateComboDiscount = (): number => {
    // Collect all eligible items, expanding quantities into single items
    const eligibleUnits: { price: number }[] = [];
    
    cart.forEach((item) => {
      if (item.product.category === 'Kurta Sets') {
        const itemPrice = item.product.offer_price !== null ? item.product.offer_price : item.product.price;
        for (let i = 0; i < item.quantity; i++) {
          eligibleUnits.push({ price: itemPrice });
        }
      }
    });

    if (eligibleUnits.length < 2) return 0;

    // Sort eligible items by price descending so we pair the most expensive items first (benefiting customer)
    eligibleUnits.sort((a, b) => b.price - a.price);

    let savings = 0;
    const pairsCount = Math.floor(eligibleUnits.length / 2);

    for (let i = 0; i < pairsCount; i++) {
      const item1 = eligibleUnits[i * 2];
      const item2 = eligibleUnits[i * 2 + 1];
      const normalPrice = item1.price + item2.price;
      const comboPrice = 1500;
      if (normalPrice > comboPrice) {
        savings += (normalPrice - comboPrice);
      }
    }

    return savings;
  };

  const comboDiscount = calculateComboDiscount();
  // Flat discounts could be added later (e.g. promo codes)
  const discount = comboDiscount;
  const total = Math.max(0, subtotal - discount);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        subtotal,
        discount,
        comboDiscount,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
