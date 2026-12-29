'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartContext';
import styles from './CheckoutClient.module.css';

// Pre-seeded Indian States and major Cities database
const initialIndianAddressData: Record<string, string[]> = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati"],
  "Delhi": ["New Delhi", "Delhi Cantonment", "Dwarka", "Rohini"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar"],
  "Karnataka": ["Bengaluru", "Mysuru", "Hubli", "Mangaluru", "Belagavi", "Dharwad"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik", "Aurangabad"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Salem", "Tiruchirappalli"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Ramagundam"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Noida", "Ghaziabad", "Agra", "Varanasi"],
  "West Bengal": ["Kolkata", "Howrah", "Darjeeling", "Siliguri", "Asansol"]
};

export default function CheckoutClient() {
  const router = useRouter();
  const { cart, subtotal, discount, total } = useCart();

  const shippingThreshold = 1000;
  const shippingFee = subtotal >= shippingThreshold || subtotal === 0 ? 0 : 99;
  const grandTotal = total + shippingFee;

  // Dynamic States & Cities map (allows adding entries fetched via Pincode API)
  const [addressData, setAddressData] = useState(initialIndianAddressData);

  // Customer & Shipping State
  const [shippingForm, setShippingForm] = useState({
    name: '',
    email: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    pincode: ''
  });

  // Selected Payment Method
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'wallet'>('card');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Pincode API loading
  const [pincodeLoading, setPincodeLoading] = useState(false);

  // Combobox Search states
  const [stateInput, setStateInput] = useState('');
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);

  // Ref nodes for closing dropdowns on outside clicks
  const stateContainerRef = useRef<HTMLDivElement>(null);
  const cityContainerRef = useRef<HTMLDivElement>(null);

  // Fetch logged in profile to prefill
  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setShippingForm(prev => ({
            ...prev,
            name: data.user.name || '',
            email: data.user.email || '',
            phone: data.user.phone || ''
          }));
          setIsAuthenticated(true);
        }
      } catch (e) {
        console.error('Failed to pre-fill profile', e);
      }
    }
    fetchUser();
  }, []);

  // Redirect if cart is empty
  useEffect(() => {
    if (cart.length === 0) {
      router.push('/cart');
    }
  }, [cart, router]);

  // Click outside to close dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (stateContainerRef.current && !stateContainerRef.current.contains(event.target as Node)) {
        setStateDropdownOpen(false);
      }
      if (cityContainerRef.current && !cityContainerRef.current.contains(event.target as Node)) {
        setCityDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShippingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setShippingForm({ ...shippingForm, [e.target.name]: e.target.value });
  };

  // Indian Pincode Auto-fill API trigger
  const lookupPincode = async (pin: string) => {
    setPincodeLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      if (!res.ok) throw new Error('API request failed');
      
      const data = await res.json();
      if (data && data[0] && data[0].Status === 'Success' && data[0].PostOffice) {
        const firstOffice = data[0].PostOffice[0];
        const stateName = firstOffice.State;
        const cityName = firstOffice.District; // District serves as the city fallback

        // 1. Check if the fetched state exists in our local list, if not, seed it
        setAddressData(prev => {
          if (!prev[stateName]) {
            return {
              ...prev,
              [stateName]: [cityName]
            };
          } else if (!prev[stateName].includes(cityName)) {
            return {
              ...prev,
              [stateName]: [...prev[stateName], cityName]
            };
          }
          return prev;
        });

        // 2. Auto-fill form values
        setShippingForm(prev => ({
          ...prev,
          state: stateName,
          city: cityName
        }));

        setStateInput(stateName);
        setCityInput(cityName);
      } else {
        setErrorMsg('Invalid pincode. No location details found.');
      }
    } catch (e) {
      console.error('Pincode lookup error', e);
      setErrorMsg('Failed to lookup pincode. Please select State & City manually.');
    } finally {
      setPincodeLoading(false);
    }
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim().replace(/\D/g, ''); // Numeric only
    setShippingForm(prev => ({ ...prev, pincode: val }));
    
    // Auto-lookup once pincode length reaches 6 digits
    if (val.length === 6) {
      lookupPincode(val);
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // State keys for auto-matching
    const stateKeys = Object.keys(addressData);

    // Auto-match state if they typed it exactly but didn't select from dropdown
    let finalState = shippingForm.state;
    if (!finalState && stateInput) {
      const match = stateKeys.find(s => s.toLowerCase() === stateInput.trim().toLowerCase());
      if (match) {
        finalState = match;
      }
    }

    // Auto-match city
    let finalCity = shippingForm.city;
    if (finalState && !finalCity && cityInput) {
      const cities = addressData[finalState] || [];
      const match = cities.find(c => c.toLowerCase() === cityInput.trim().toLowerCase());
      if (match) {
        finalCity = match;
      } else {
        // Allow custom city typed directly
        finalCity = cityInput.trim();
      }
    }

    // Strict validation checks
    const cleanedName = shippingForm.name.trim();
    const cleanedEmail = shippingForm.email.trim();
    const cleanedPhone = shippingForm.phone.trim().replace(/\D/g, '');
    const cleanedAddress = shippingForm.address_line.trim();
    const cleanedPincode = shippingForm.pincode.trim().replace(/\D/g, '');

    if (!cleanedName) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }

    if (!cleanedPhone || cleanedPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit Phone Number.');
      return;
    }

    if (!cleanedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setErrorMsg('Please enter a valid Email Address.');
      return;
    }

    if (!cleanedPincode || cleanedPincode.length !== 6) {
      setErrorMsg('Please enter a valid 6-digit Pincode.');
      return;
    }

    if (!cleanedAddress) {
      setErrorMsg('Please enter your delivery Address Line.');
      return;
    }

    if (!finalState) {
      setErrorMsg('Please select or type a valid State from the dropdown.');
      return;
    }

    if (!finalCity) {
      setErrorMsg('Please select or type a valid City in the chosen State.');
      return;
    }

    const validatedForm = {
      name: cleanedName,
      email: cleanedEmail,
      phone: cleanedPhone,
      address_line: cleanedAddress,
      city: finalCity,
      state: finalState,
      pincode: cleanedPincode
    };

    // Save strictly validated state to localStorage for payment gateway page
    localStorage.setItem('streevastras_shipping', JSON.stringify(validatedForm));
    localStorage.setItem('streevastras_payment_method', paymentMethod);
    localStorage.setItem('streevastras_order_total', grandTotal.toString());
    localStorage.setItem('streevastras_order_discount', discount.toString());

    router.push(`/checkout/pay?method=${paymentMethod}`);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Filter lists based on input text
  const stateKeys = Object.keys(addressData);
  const filteredStates = stateKeys.filter(s => 
    s.toLowerCase().includes(stateInput.toLowerCase())
  );

  const availableCities = shippingForm.state ? addressData[shippingForm.state] || [] : [];
  const filteredCities = availableCities.filter(c => 
    c.toLowerCase().includes(cityInput.toLowerCase())
  );

  return (
    <div className={styles.checkoutGrid}>
      <form onSubmit={handleProceedToPayment} className={styles.formSection}>
        {/* Shipping Form */}
        <div className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>1. Shipping Information</h2>
          {isAuthenticated && (
            <span className={styles.authBadge}>✓ Logged In Profile Active</span>
          )}

          <div className={styles.row}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Full Name</label>
              <input
                type="text"
                name="name"
                value={shippingForm.name}
                onChange={handleShippingChange}
                className="form-input"
                maxLength={100}
                required
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={shippingForm.phone}
                onChange={handleShippingChange}
                className="form-input"
                maxLength={15}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              name="email"
              value={shippingForm.email}
              onChange={handleShippingChange}
              className="form-input"
              maxLength={254}
              required
              disabled={isAuthenticated}
            />
          </div>

          <div className={styles.row}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Pincode</label>
              <div className={styles.inputSpinnerWrapper}>
                <input
                  type="text"
                  name="pincode"
                  value={shippingForm.pincode}
                  onChange={handlePincodeChange}
                  className="form-input"
                  maxLength={6}
                  placeholder="e.g. 560037"
                  required
                />
                {pincodeLoading && <span className={styles.inputLoader}>⏳</span>}
              </div>
            </div>
            
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">Address Line (Street, Flat No)</label>
              <input
                type="text"
                name="address_line"
                value={shippingForm.address_line}
                onChange={handleShippingChange}
                className="form-input"
                maxLength={250}
                required
              />
            </div>
          </div>

          <div className={styles.row}>
            {/* Searchable State Combobox */}
            <div className="form-group" style={{ flex: 1, position: 'relative' }} ref={stateContainerRef}>
              <label className="form-label">State</label>
              <input
                type="text"
                placeholder="Type or select State"
                value={stateInput}
                onChange={(e) => {
                  setStateInput(e.target.value);
                  setStateDropdownOpen(true);
                  // Reset selection if input is modified
                  setShippingForm(prev => ({ ...prev, state: '', city: '' }));
                  setCityInput('');
                }}
                onFocus={() => setStateDropdownOpen(true)}
                className="form-input"
                required
              />
              {stateDropdownOpen && (
                <div className={styles.comboboxDropdown}>
                  {filteredStates.length > 0 ? (
                    filteredStates.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setShippingForm(prev => ({ ...prev, state: st, city: '' }));
                          setStateInput(st);
                          setCityInput('');
                          setStateDropdownOpen(false);
                        }}
                        className={styles.dropdownOption}
                      >
                        {st}
                      </button>
                    ))
                  ) : (
                    <div className={styles.dropdownOptionNone}>No matching states</div>
                  )}
                </div>
              )}
            </div>

            {/* Searchable City Combobox */}
            <div className="form-group" style={{ flex: 1, position: 'relative' }} ref={cityContainerRef}>
              <label className="form-label">City</label>
              <input
                type="text"
                placeholder={shippingForm.state ? "Type or select City" : "Choose state first"}
                value={cityInput}
                onChange={(e) => {
                  setCityInput(e.target.value);
                  setCityDropdownOpen(true);
                  setShippingForm(prev => ({ ...prev, city: '' }));
                }}
                onFocus={() => {
                  if (shippingForm.state) setCityDropdownOpen(true);
                }}
                disabled={!shippingForm.state}
                className="form-input"
                required
              />
              {cityDropdownOpen && shippingForm.state && (
                <div className={styles.comboboxDropdown}>
                  {filteredCities.length > 0 ? (
                    filteredCities.map((ct) => (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => {
                          setShippingForm(prev => ({ ...prev, city: ct }));
                          setCityInput(ct);
                          setCityDropdownOpen(false);
                        }}
                        className={styles.dropdownOption}
                      >
                        {ct}
                      </button>
                    ))
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        // Let user add custom city
                        setShippingForm(prev => ({ ...prev, city: cityInput }));
                        setCityDropdownOpen(false);
                      }}
                      className={styles.dropdownOption}
                      style={{ fontStyle: 'italic', color: 'var(--primary)' }}
                    >
                      Use custom city: "{cityInput}"
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Payment Methods Selection */}
        <div className={styles.sectionCard} style={{ marginTop: '25px' }}>
          <h2 className={styles.sectionTitle}>2. Select Payment Method</h2>
          <p className={styles.paymentIntro}>
            Select your preferred method. You will be redirected to our simulated payment gateway page to securely complete the transaction.
          </p>

          <div className={styles.methodSelectorList}>
            <div 
              className={`${styles.methodCard} ${paymentMethod === 'card' ? styles.methodActive : ''}`}
              onClick={() => setPaymentMethod('card')}
            >
              <div className={styles.methodCheck}>
                <span className={styles.radioDot}></span>
              </div>
              <div className={styles.methodDetails}>
                <strong>💳 Card (Demo Preview)</strong>
                <span>Simulated option — no card details will be requested</span>
              </div>
            </div>

            <div 
              className={`${styles.methodCard} ${paymentMethod === 'upi' ? styles.methodActive : ''}`}
              onClick={() => setPaymentMethod('upi')}
            >
              <div className={styles.methodCheck}>
                <span className={styles.radioDot}></span>
              </div>
              <div className={styles.methodDetails}>
                <strong>📱 Instant Transfer (Demo Preview)</strong>
                <span>Simulated option — no real transfer will be made</span>
              </div>
            </div>

            <div 
              className={`${styles.methodCard} ${paymentMethod === 'wallet' ? styles.methodActive : ''}`}
              onClick={() => setPaymentMethod('wallet')}
            >
              <div className={styles.methodCheck}>
                <span className={styles.radioDot}></span>
              </div>
              <div className={styles.methodDetails}>
                <strong>💼 Mobile Wallet (Demo Preview)</strong>
                <span>Simulated option — no wallet login will be requested</span>
              </div>
            </div>
          </div>
        </div>

        {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

        <button 
          type="submit" 
          disabled={pincodeLoading}
          className={`btn btn-primary ${styles.submitBtn}`}
        >
          {pincodeLoading ? 'Checking Pincode API...' : 'Proceed to Payment Gateway →'}
        </button>
      </form>

      {/* Sidebar Summary */}
      <div className={styles.summarySection}>
        <div className={styles.summaryCard}>
          <h3>Order Details</h3>
          
          <div className={styles.itemsPreview}>
            {cart.map((item) => {
              const displayImage = item.product.images && item.product.images.length > 0 
                ? item.product.images[0].image_url 
                : '/images/placeholder-product.jpg';
              const price = item.product.offer_price !== null ? item.product.offer_price : item.product.price;
              
              return (
                <div key={item.id} className={styles.previewItem}>
                  <img src={displayImage} alt={item.product.name} className={styles.previewImg} />
                  <div className={styles.previewInfo}>
                    <p className={styles.previewName}>{item.product.name}</p>
                    <p className={styles.previewMeta}>
                      Size: {item.variant.size} | Qty: {item.quantity}
                    </p>
                  </div>
                  <span className={styles.previewPrice}>{formatCurrency(price * item.quantity)}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.divider}></div>

          <div className={styles.summaryRow}>
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>

          {discount > 0 && (
            <div className={`${styles.summaryRow} ${styles.discountRow}`}>
              <span>Combo Offer Discount</span>
              <span>-{formatCurrency(discount)}</span>
            </div>
          )}

          <div className={styles.summaryRow}>
            <span>Shipping</span>
            <span>{shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}</span>
          </div>

          <div className={`${styles.summaryRow} ${styles.totalRow}`}>
            <span>Amount Due</span>
            <span>{formatCurrency(grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
