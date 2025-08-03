
 window.addEventListener("load", function () {
    document.getElementById("preloader").style.display = "none";
    // document.getElementById("main-content").classList.remove("hidden");
  });

document.addEventListener("DOMContentLoaded", () =>{

  let cart = [];
  const products={
    p1: { name: "Nutella Cake", price: 2250, image: "./Images/nutella.webp" },
    p2: { name: "Fruit Cake", price: 1650, image: "./Images/raw.jpg" },
    p3: { name: "Red Velvet Cake", price: 1850, image: "./Images/redvelvet.webp" },
    p4: { name: "All Chocolate DreamCake", price: 2050, image: "./Images/dreamcake.jpg" },
    p5: { name: "Heaven Cake", price: 2250, image: "./Images/heaven.webp" },
    p6: { name: "BelgianChocolate Cake", price: 2500, image: "./Images/belgianMalt.webp" },
    p7: { name: "Lotus Three Milk Cake", price: 2150, image: "./Images/lotus three milk.webp" },
    p8: { name: "Three Milk Cake", price: 2000, image: "./Images/threemilk.webp" },
    p9: { name: "Nutella Brownies", price: 1250, image: "Images/nutellabrownies.jpg" },
    p10: { name: "Dark Chocolate Brownies", price: 1050, image: "./Images/darkbrownies.jpg" },
    p11: { name: "Cadbury Brownies x4", price: 1000, image: "Images/cadbury.webp" },
    p12: { name: "Mars Brownies x4", price: 1300, image: "Images/mars.webp" },
    p13: { name: "Strawberry Sundae", price: 350, image: "Images/sundaes.jpg" },
    p14: { name: "Mango Sundae", price: 300, image: "./Images/mangodelite.jpg" },
    p15: { name: "French Macrons", price: 400, image: "Images/macrons.jpg" },
    p16: { name: "Molten Lava", price: 300, image: "Images/moltenlava.avif" },
    p17: { name: "Chocolate brownie bites", price: 850, image: "./Images/brownbites.jpg" },
    p18: { name: "Fudge Brownie bites", price: 1850, image: "./Images/fudge.jpg" }
  };


  function updateCartUI(){
    const cartCount = cart.reduce((total,item) => total+item.quantity,0);
    const cartTotal = cart.reduce((total,item) => total+(item.price*item.quantity),0);

    const cartCountEl = document.getElementById("cart-count");
      if(cartCountEl){
        cartCountEl.textContent = cartCount;
      }

      const orderBtn = document.getElementById("order-btn");
      if(orderBtn){
        orderBtn.textContent= cartCount > 0? `Order Now (${cartCount} items)`:'Order';
        orderBtn.disabled = cartCount === 0;

      }
      console.log(`Cart Updated: ${cartCount} items, Total: Rs. ${cartTotal}`);

  };
    
  // Add to cart functionality 
  document.querySelectorAll(".add-to-cart-btn").forEach((btn)=>{
    btn.addEventListener("click",(e)=>{
      e.preventDefault();
      const productId = e.target.dataset.id;
      const productDetails = products[productId];

      if (!productDetails) {
        console.log(`Product with ID ${productId} not found`);
        alert("Sorry, this product is not available.")
        return;
      }
      let existingItem = cart.find(item => item.id === productId);
      if(existingItem){
        existingItem.quantity += 1;
        alert(`${productDetails.name} quantity updated! (${existingItem.quantity}) in cart)`);

      }else{
        cart.push({
          id:productId,
          name:productDetails.name,
          price:productDetails.price,
          image: productDetails.image,
          quantity:1
        });
        alert(`${productDetails.name} has been added to cart!`);
      }

      updateCartUI();

      
      const button = e.target;
    const originalText = button.textContent;
    const originalBackgroundColor = button.style.backgroundColor || '';

    // Apply changes
    button.textContent = "Added!";
    button.style.setProperty('background-color', '#22c55e', 'important');

    // Reset after 1 second
    setTimeout(()=>{
      button.textContent = originalText;
      if (originalBackgroundColor) {
        button.style.backgroundColor = originalBackgroundColor;
      } else {
        button.style.removeProperty('background-color');
      }
    }, 1000);
    });
  });

  // function to go to order page with the cart data
  function goToOrderPage(){
    if(cart.length === 0){
      alert("Your cart is empty! Please add some items first.");
      return;
    }
    try {
        sessionStorage.setItem("cartData",JSON.stringify(cart));
        window.location.href = 'order.html';

    } catch (error) {
        console.error("session storage is not available, using url method");
        goToOrderPageViaURL();

    }

  };

  function goToOrderPageViaURL(){
    const cartData = encodeURIComponent(JSON.stringify(cart));
    window.location.href = `order.html?cart=${cartData}`;
  };
  





  function showCartSummary(){
    if(cart.length === 0){
      alert("Your cart is empty!");
      return;
    }

//     const cartTotal = cart.reduce((total,item)=> total+(item.price*item.quantity),0);
//  const cartSummary = cart.map(item => 
//       `${item.name} x${item.quantity} = Rs. ${(item.price * item.quantity).toLocaleString()}`
//     ).join('\n');

//     const confirmOrder = confirm( `Cart Summary:\n\n${cartSummary}\n\nTotal: Rs. ${cartTotal.toLocaleString()}\n\nProceed to order page?`
//     );
  
      goToOrderPage();
    

  }

  window.goToOrderPage = goToOrderPage;
  window.showCartSummary = showCartSummary;
  window.cart = cart;

  updateCartUI();
  //  // Handle "Order" button clicks in navigation
  // document.querySelectorAll('li:contains("Order")').forEach(item => {
  //   item.addEventListener('click', showCartSummary);
  // })
  })


// Hamburger menu functionality
document.addEventListener('DOMContentLoaded', function() {
  const hamburgerBtn = document.querySelector('.hamburger-btn');
  const mobileMenu = document.querySelector('.mobile-menu');
  const body = document.body;

  // Toggle mobile menu
  hamburgerBtn.addEventListener('click', function() {
    hamburgerBtn.classList.toggle('hamburger-open');
    mobileMenu.classList.toggle('open');
    body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });

  // Close menu when clicking overlay (dark background)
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
    if (window.innerWidth >= 768) { // md breakpoint in Tailwind
      closeMobileMenu();
    }
  });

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