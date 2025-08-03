import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getDatabase, ref, push, set, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-database.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyA6CEhjbVFnXtwvK7ziT1-6THVe1D49iBw",
    authDomain: "vanilla-beans-orders.firebaseapp.com",
    databaseURL: "https://vanilla-beans-orders-default-rtdb.firebaseio.com/",
    projectId: "vanilla-beans-orders",
    storageBucket: "vanilla-beans-orders.firebasestorage.app",
    messagingSenderId: "995404169984",
    appId: "1:995404169984:web:e9714e100622a4a51169e5",
    measurementId: "G-PEWYGZ738H"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app); // FIXED: Changed from 'db' to 'database' to match usage
const auth = getAuth(app);

document.addEventListener("DOMContentLoaded", async () => {
    let cart = [];
    let isAuthenticated = false;

    // Initialize authentication with better error handling
    try {
        console.log("🔐 Attempting anonymous authentication...");
        await signInAnonymously(auth);
        isAuthenticated = true;
        console.log("✅ Anonymous authentication successful");
    } catch (error) {
        console.error("❌ Authentication failed:", error);
        
        // Provide specific error guidance
        if (error.code === 'auth/configuration-not-found') {
            console.error("🚨 Firebase Authentication is not configured properly.");
            console.error("📋 Please enable Anonymous authentication in Firebase Console:");
            console.error("   1. Go to Firebase Console > Authentication");
            console.error("   2. Click 'Sign-in method' tab");
            console.error("   3. Enable 'Anonymous' provider");
            
            // Show user-friendly message but continue with localStorage
            alert("⚠️ Online ordering temporarily unavailable.\nYour order will be saved locally and processed when service is restored.");
        }
        
        // Continue without authentication - will use localStorage fallback
        isAuthenticated = false;
    }

    function getCartData() {
        try {
            const sessionData = sessionStorage.getItem("cartData");
            if (sessionData) {
                cart = JSON.parse(sessionData);
                sessionStorage.removeItem("cartData");
                return cart;
            }
        } catch (error) {
            console.error("Session storage not available:", error);
        }
        
        const urlParams = new URLSearchParams(window.location.search);
        const cartParam = urlParams.get('cart');
        if (cartParam) {
            try {
                cart = JSON.parse(decodeURIComponent(cartParam));
                return cart;
            } catch (error) {
                console.error("Error parsing the cart data from URL:", error);
            }
        }

        return [];
    }

    function displayCartData() {
        cart = getCartData();

        if (!cart || cart.length === 0) {
            alert("No items found in the cart. Redirecting to menu...");
            window.location.href = 'index.html';
            return;
        }

        const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
        
        const cartContainer = document.getElementById("cart-summary");
        if (cartContainer) {
            cartContainer.innerHTML = `
                <h3 class="text-2xl font-bold mb-4 text-center font-sanserif">Your Order Summary</h3>
                <div class="space-y-3">
                    ${cart.map(item => `
                        <div class="flex justify-between items-center p-3 bg-gray-50 rounded">
                            <div class="flex items-center space-x-3">
                                <img src="${item.image}" alt="${item.name}" class="w-12 h-12 object-cover rounded">
                                <div>
                                    <p class="font-medium">${item.name}</p>
                                    <p class="text-sm text-gray-600">Rs. ${item.price.toLocaleString()} each</p>
                                </div>
                            </div>
                            <div class="text-right">
                                <p class="font-medium">x${item.quantity}</p>
                                <p class="text-sm">Rs. ${(item.price * item.quantity).toLocaleString()}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="border-t pt-4 mt-4">
                    <div class="flex justify-between items-center text-lg font-bold">
                        <span>Total (${totalItems} items):</span>
                        <span>Rs. ${cartTotal.toLocaleString()}</span>
                    </div>
                </div>
            `;
        }

        console.log("Cart loaded:", cart);
        console.log("Total amount:", cartTotal);
    }

    async function saveOrderToRealtime(customerInfo) {
        try {
            console.log("🔄 Attempting to save order to Realtime Database...");
            const orderId = 'VB-' + Date.now().toString();
            const orderData = {
                orderId: orderId,
                items: cart.map(item => ({
                    productId: item.id,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    subtotal: Number(item.price * item.quantity)
                })),
                totalItems: cart.reduce((sum, item) => sum + item.quantity, 0),
                totalAmount: cart.reduce((total, item) => total + (item.price * item.quantity), 0),
                customer: {
                    name: customerInfo.name,
                    phone: customerInfo.phone,
                    email: customerInfo.email,
                    address: customerInfo.address,
                    notes: customerInfo.notes || ''
                },
                status: 'pending',
                orderDate: serverTimestamp(),
                createdAt: new Date().toISOString(),
                source: 'website',
                authenticated: isAuthenticated
            };
            
            console.log("Order data prepared:", orderData);
            
            // FIXED: Using 'database' consistently throughout
            const ordersRef = ref(database, "orders");
            const newOrderRef = push(ordersRef);

            await set(newOrderRef, orderData);
            console.log("✅ Order saved with ID:", newOrderRef.key);
            
            return {
                success: true,
                orderId: orderId,
                firestoreId: newOrderRef.key
            };

        } catch (error) {
            console.error("❌ Realtime Database save failed:", {
                code: error.code,
                message: error.message,
                stack: error.stack
            });
            
            // Try localStorage fallback
            return await saveToLocalStorage(customerInfo);
        }
    }

    async function saveToLocalStorage(customerInfo) {
        try {
            console.log("💾 Saving to localStorage fallback...");

            const orderData = {
                orderId: 'VB-LOCAL-' + Date.now(),
                items: cart,
                customer: customerInfo,
                timestamp: new Date().toISOString(),
                status: "pending-sync"
            };
            
            const existingOrders = JSON.parse(localStorage.getItem('pendingOrders') || '[]');
            existingOrders.push(orderData);
            localStorage.setItem('pendingOrders', JSON.stringify(existingOrders));
            
            console.log("✅ Order saved to localStorage");
            
            return {
                success: true,
                orderId: orderData.orderId,
                offline: true
            };

        } catch (error) {
            console.error("❌ LocalStorage save failed:", error);
            return {
                success: false,
                error: "All save methods failed: " + error.message
            };
        }
    }

    function showLoading(button) {
        const originalText = button.textContent;
        button.textContent = '⏳ Processing...';
        button.disabled = true;
        button.style.opacity = '0.6';
        return originalText;
    }

    function hideLoading(button, originalText) {
        button.textContent = originalText;
        button.disabled = false;
        button.style.opacity = '1';
    }

    // Test Realtime Database connection
    async function testRealtimeConnection() {
        console.log("🔍 Testing Realtime Database connection...");
        try {
            // FIXED: Using 'database' instead of 'db'
            const testRef = ref(database, 'test/' + Date.now());
            await set(testRef, {
                message: 'Connection test',
                timestamp: serverTimestamp()
            });
            console.log("✅ Realtime Database connection successful");
        } catch (error) {
            console.error("❌ Realtime Database connection test failed:", error);
        }
    }

    // Initialize the page
    displayCartData();
    window.cart = cart;

    // Run connection test only if authentication was successful
    if (isAuthenticated) {
        setTimeout(testRealtimeConnection, 1000);
    } else {
        console.log("⚠️ Skipping database connection test - authentication failed");
        console.log("📱 Orders will be saved to localStorage until connection is restored");
    }

    // Handle order form submission
    const orderForm = document.getElementById("orderForm");
    if (orderForm) {
        orderForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const submitButton = e.target.querySelector('button[type="submit"]');
            const originalButtonText = showLoading(submitButton);

            try {
                const formData = new FormData(e.target);
                const customerInfo = {
                    name: formData.get("name")?.trim(),
                    phone: formData.get("phone")?.trim(),
                    email: formData.get("email")?.trim(),
                    address: formData.get("address")?.trim(),
                    notes: formData.get("notes")?.trim()
                };

                // Validate required fields
                if (!customerInfo.name || !customerInfo.phone || !customerInfo.address) {
                    alert('❌ Please fill in all required fields:\n• Name\n• Phone\n• Address');
                    hideLoading(submitButton, originalButtonText);
                    return;
                }

                // Basic phone validation
                const phoneRegex = /^[0-9+\-\s()]+$/;
                if (!phoneRegex.test(customerInfo.phone)) {
                    alert('❌ Please enter a valid phone number.');
                    hideLoading(submitButton, originalButtonText);
                    return;
                }

                // Email validation (if provided)
                if (customerInfo.email) {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(customerInfo.email)) {
                        alert('❌ Please enter a valid email address.');
                        hideLoading(submitButton, originalButtonText);
                        return;
                    }
                }

                console.log("🚀 Submitting order...");
                const result = await saveOrderToRealtime(customerInfo);

                if (result.success) {
                    let message;
                    if (result.offline) {
                        message = `📱 Order saved offline!\n\nOrder ID: ${result.orderId}\n\n⚠️ Your order will be processed when internet connection is restored.`;
                    } else {
                        message = `🎉 Order placed successfully!\n\nOrder ID: ${result.orderId}\n\nThank you for your order! You'll receive confirmation shortly.`;
                    }
                    
                    alert(message);
                    
                    // Clear cart and redirect
                    cart = [];
                    sessionStorage.removeItem("cartData");
                    orderForm.reset();

                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 2000);
                } else {
                    alert(`❌ Failed to place order:\n\n${result.error}\n\nPlease try again or contact support.`);
                }
            } catch (error) {
                console.error("❌ Order submission error:", error);
                alert("❌ An unexpected error occurred. Please try again or contact support.");
            } finally {
                hideLoading(submitButton, originalButtonText);
            }
        });
    }

    // Hamburger menu functionality
    const hamburgerBtn = document.querySelector('.hamburger-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    const body = document.body;

    if (hamburgerBtn && mobileMenu) {
        // Toggle mobile menu
        hamburgerBtn.addEventListener('click', function() {
            hamburgerBtn.classList.toggle('hamburger-open');
            mobileMenu.classList.toggle('open');
            body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
        });

        // Close menu when clicking overlay
        mobileMenu.addEventListener('click', function(e) {
            if (e.target === mobileMenu) {
                closeMobileMenu();
            }
        });

        // Close menu when clicking menu links
        document.querySelectorAll('.mobile-menu a, .mobile-menu button').forEach(link => {
            link.addEventListener('click', function() {
                closeMobileMenu();
            });
        });

        // Function to close mobile menu
        function closeMobileMenu() {
            hamburgerBtn.classList.remove('hamburger-open');
            mobileMenu.classList.remove('open');
            body.style.overflow = '';
        }

        // Close menu on window resize if switching to desktop
        window.addEventListener('resize', function() {
            if (window.innerWidth >= 768) {
                closeMobileMenu();
            }
        });
    }

    // Sync mobile cart count with desktop cart count
    function updateMobileCartCount() {
        const desktopCount = document.getElementById('cart-count');
        const mobileCount = document.getElementById('mobile-cart-count');
        if (desktopCount && mobileCount) {
            mobileCount.textContent = desktopCount.textContent;
        }
    }

    // Watch for changes in cart count and update mobile version
    const observer = new MutationObserver(updateMobileCartCount);
    const cartCountEl = document.getElementById('cart-count');
    if (cartCountEl) {
        observer.observe(cartCountEl, { childList: true, subtree: true });
    }

    // Initial sync
    updateMobileCartCount();
});