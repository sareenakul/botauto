import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  TruckIcon, 
  WrenchScrewdriverIcon, 
  ShieldCheckIcon, 
  TruckIcon as DeliveryIcon,
  StarIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';

interface Product {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  brand: string;
  partNumber: string;
}

const Home: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  const fetchFeaturedProducts = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/products?limit=6');
      setFeaturedProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: TruckIcon,
      title: 'Heavy Duty Parts',
      description: 'Premium quality parts designed for commercial vehicles and heavy-duty applications.'
    },
    {
      icon: WrenchScrewdriverIcon,
      title: 'Expert Installation',
      description: 'Professional installation services by certified technicians with years of experience.'
    },
    {
      icon: ShieldCheckIcon,
      title: 'Quality Guarantee',
      description: 'All parts come with comprehensive warranties and quality guarantees.'
    },
    {
      icon: DeliveryIcon,
      title: 'Fast Shipping',
      description: 'Quick delivery nationwide with tracking and insurance on all shipments.'
    }
  ];

  const categories = [
    { id: 1, name: 'Engine Parts', image: '/images/engine.jpg', count: '150+ Parts' },
    { id: 2, name: 'Brake System', image: '/images/brake.jpg', count: '80+ Parts' },
    { id: 3, name: 'Suspension', image: '/images/suspension.jpg', count: '120+ Parts' },
    { id: 4, name: 'Transmission', image: '/images/transmission.jpg', count: '60+ Parts' },
    { id: 5, name: 'Electrical', image: '/images/electrical.jpg', count: '90+ Parts' },
    { id: 6, name: 'Exhaust System', image: '/images/exhaust.jpg', count: '40+ Parts' }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl md:text-6xl font-bold mb-6">
                Heavy Duty Truck Parts
                <span className="block text-primary-200">You Can Trust</span>
              </h1>
              <p className="text-xl text-primary-100 mb-8">
                Premium quality parts for commercial vehicles. Fast shipping, 
                expert support, and unbeatable prices on all heavy-duty truck components.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/products" className="btn-primary bg-white text-primary-600 hover:bg-gray-100 text-lg px-8 py-3">
                  Shop Now
                </Link>
                <Link to="/products?category=1" className="btn-outline border-white text-white hover:bg-white hover:text-primary-600 text-lg px-8 py-3">
                  Engine Parts
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8">
                <TruckIcon className="h-32 w-32 mx-auto text-white/80" />
                <div className="text-center mt-6">
                  <p className="text-2xl font-bold">10,000+</p>
                  <p className="text-primary-200">Parts in Stock</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose TruckParts Pro?</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              We're committed to providing the highest quality parts and service for your commercial vehicle needs.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="bg-primary-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <feature.icon className="h-8 w-8 text-primary-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Shop by Category</h2>
            <p className="text-lg text-gray-600">
              Find the exact parts you need for your heavy-duty truck
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/products?category=${category.id}`}
                className="group relative bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                <div className="aspect-w-16 aspect-h-9 bg-gray-200">
                  <div className="flex items-center justify-center h-48 bg-gradient-to-br from-primary-100 to-primary-200">
                    <TruckIcon className="h-16 w-16 text-primary-600" />
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                    {category.name}
                  </h3>
                  <p className="text-gray-600 mt-2">{category.count}</p>
                  <div className="flex items-center mt-4 text-primary-600 group-hover:text-primary-700">
                    <span className="text-sm font-medium">Shop Now</span>
                    <ArrowRightIcon className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Featured Products</h2>
            <p className="text-lg text-gray-600">
              Check out our most popular heavy-duty truck parts
            </p>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, index) => (
                <div key={index} className="bg-gray-200 rounded-lg h-64 animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map((product) => (
                <div key={product.id} className="card group hover:shadow-lg transition-shadow duration-300">
                  <div className="aspect-w-16 aspect-h-9 bg-gray-200 rounded-t-lg">
                    <div className="flex items-center justify-center h-48 bg-gradient-to-br from-gray-100 to-gray-200">
                      <TruckIcon className="h-16 w-16 text-gray-400" />
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-500">{product.brand}</span>
                      <span className="text-sm text-gray-500">{product.partNumber}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-primary-600">
                        ${product.price.toFixed(2)}
                      </span>
                      <Link
                        to={`/products/${product.id}`}
                        className="btn-primary text-sm"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="text-center mt-12">
            <Link to="/products" className="btn-primary text-lg px-8 py-3">
              View All Products
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">What Our Customers Say</h2>
            <p className="text-lg text-gray-600">
              Trusted by thousands of truck owners and fleet managers
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                name: "Mike Johnson",
                role: "Fleet Manager",
                content: "Excellent quality parts and fast shipping. Saved us thousands in downtime costs.",
                rating: 5
              },
              {
                name: "Sarah Chen",
                role: "Truck Owner",
                content: "Great customer service and the parts fit perfectly. Will definitely order again.",
                rating: 5
              },
              {
                name: "David Rodriguez",
                role: "Mechanic",
                content: "Professional service and competitive prices. My go-to source for truck parts.",
                rating: 5
              }
            ].map((testimonial, index) => (
              <div key={index} className="bg-white rounded-lg p-6 shadow-md">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <StarIcon key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">"{testimonial.content}"</p>
                <div>
                  <p className="font-semibold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
