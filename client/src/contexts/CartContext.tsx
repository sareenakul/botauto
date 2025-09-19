import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  brand: string;
  partNumber: string;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

interface CartProviderProps {
  children: ReactNode;
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const { user, token } = useAuth();

  // Fetch cart when user logs in
  useEffect(() => {
    if (user && token) {
      fetchCart();
    } else {
      setItems([]);
      setTotalItems(0);
      setTotalAmount(0);
    }
  }, [user, token]);

  const fetchCart = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/cart');
      const { items: cartItems, totalItems: total, totalAmount: amount } = response.data;
      
      setItems(cartItems);
      setTotalItems(total);
      setTotalAmount(amount);
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId: number, quantity: number = 1) => {
    if (!token) {
      throw new Error('Please log in to add items to cart');
    }

    try {
      await axios.post('http://localhost:5000/api/cart/add', {
        productId,
        quantity,
      });
      
      // Refresh cart
      await fetchCart();
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to add item to cart');
    }
  };

  const updateQuantity = async (productId: number, quantity: number) => {
    if (!token) {
      throw new Error('Please log in to update cart');
    }

    try {
      await axios.put('http://localhost:5000/api/cart/update', {
        productId,
        quantity,
      });
      
      // Refresh cart
      await fetchCart();
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update cart');
    }
  };

  const removeFromCart = async (productId: number) => {
    if (!token) {
      throw new Error('Please log in to remove items from cart');
    }

    try {
      await axios.delete(`http://localhost:5000/api/cart/remove/${productId}`);
      
      // Refresh cart
      await fetchCart();
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to remove item from cart');
    }
  };

  const clearCart = async () => {
    if (!token) {
      throw new Error('Please log in to clear cart');
    }

    try {
      await axios.delete('http://localhost:5000/api/cart/clear');
      
      setItems([]);
      setTotalItems(0);
      setTotalAmount(0);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to clear cart');
    }
  };

  const value = {
    items,
    totalItems,
    totalAmount,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    loading,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
