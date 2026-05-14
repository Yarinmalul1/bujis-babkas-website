# Bujis Babkas Website

A sophisticated commercial landing page for **Bujis Babkas**, a premium bakery specializing in handcrafted babka cakes. This responsive web application features an automated order system with dynamic pricing, customer management capabilities, and a secure admin dashboard.

## 🍰 Features

### Customer-Facing
- **Interactive Landing Page** – Showcase products, bakery story, and testimonials with modern UI/UX design
- **Automated Order Form** – Intuitive form for customers to place orders with real-time validation
- **Dynamic Pricing System** – Automatic price calculation based on cake size, quantity, customization options, and promotional discounts
- **Order Confirmation & History** – Customers can view their order details and track their purchase history
- **Responsive Design** – Fully optimized for desktop, tablet, and mobile devices

### Admin Dashboard
- **Secure Admin Panel** – Password-protected access to manage business operations
- **Order Management** – View, confirm, and track all incoming orders with status updates
- **Pricing Configuration** – Modify base prices, customization options, and discount rules
- **Customer Database** – Browse customer information and order history
- **Analytics Overview** – Monitor order volume, revenue trends, and popular cake variations

## 🛠️ Tech Stack

- **HTML5** – Semantic markup with accessibility best practices
- **CSS3** – Custom CSS variables for theming, responsive grid and flexbox layouts, smooth animations
- **Vanilla JavaScript** – Pure JavaScript (no dependencies) for performance and simplicity
- **Local Storage API** – Client-side data persistence for orders, customer info, and user sessions
- **Responsive Design Patterns** – Mobile-first approach with media queries

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- No external dependencies or build tools required

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/bujis-babkas-website.git
   cd bujis-babkas-website
   ```

2. Open in your browser:
   ```bash
   # Simply open index.html in your preferred browser
   open index.html
   ```

### Project Structure
```
bujis-babkas-website/
├── index.html          # Main application (HTML, CSS, and JavaScript)
└── README.md           # Project documentation
```

## 📋 Usage

### For Customers
1. Browse the landing page to view available babka cakes
2. Click "Order Now" to open the order form
3. Select cake size, quantity, and customization options
4. Review the dynamically calculated price
5. Complete the form and submit
6. View order confirmation with estimated delivery date

### For Admin Users
1. Navigate to the admin dashboard (`#admin` route or admin button)
2. Enter admin credentials to unlock the dashboard
3. Manage orders, update pricing, and view customer information
4. All data persists in browser Local Storage

## 💾 Data Persistence

The application uses **Local Storage** for all data management:
- Order information is stored securely in the browser
- Admin session tokens ensure dashboard security
- Order history is retained for customer reference
- No server-side backend required (can be connected to external API)

## 🔐 Security Considerations

- Admin dashboard is protected by authentication
- Sensitive operations use Local Storage with session validation
- Input validation on all form fields
- CORS-friendly architecture ready for backend integration

## 🎨 Customization

The design uses CSS custom variables for easy theming:
```css
:root {
  --primary-color: /* bakery brand color */
  --accent-color: /* highlight color */
  --font-family: /* typography */
  /* ... more variables */
}
```

Modify these variables in the stylesheet to match your brand identity.

## 📱 Browser Support

- Chrome/Chromium (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 📄 License

This project is proprietary and confidential. All rights reserved © Bujis Babkas.

## 📞 Support & Contact

For inquiries about customization, features, or deployment, please contact the development team.

---

**Built with ❤️ for Bujis Babkas**
