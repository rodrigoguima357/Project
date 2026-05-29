# KALIRR — PRD

## Problem Statement
KALIRR is a modern price-comparison app focused on nearby supermarkets. Baby blue color palette, clean and minimal UI inspired by modern delivery apps. PT-BR interface. Helps users save money by comparing prices of products across nearby markets in real time.

## User Persona
- Brazilian consumer who shops weekly at supermarkets
- Wants to economize and avoid running between stores
- Mobile-first usage

## Core Requirements (static)
- Email/Password authentication with forgot-password flow
- Geolocation to find nearby markets
- Real-time price comparison across markets
- Smart product search
- Favorites (products + markets)
- Custom shopping lists with checklist for purchased items
- PDF export of shopping list (checklist format)
- Search and list history
- Clean, minimalist baby-blue design

## Architecture
- Backend: FastAPI + Motor (MongoDB) + JWT (httpOnly cookies) + bcrypt
- Frontend: React 19, react-router-dom v7, TailwindCSS, lucide-react icons, sonner toasts, jsPDF for PDF export, framer-motion installed
- DB collections: users, markets, products, prices, favorites, shopping_lists, search_history, password_reset_tokens, login_attempts

## Implemented (2026-02-11)
- Auth: register/login/logout/me/forgot-password/reset-password (with brute-force lockout)
- Seeded data: 6 markets (SP coordinates), 22 products across 8 categories, 132 price records with realistic variance
- Markets list with haversine-based distance sorting
- Product search with category filter and debounce
- Price comparison page with cheapest highlight + add-to-list flow
- Favorites (products + markets) + "Create list from favorites" feature
- Shopping lists CRUD + checklist toggling + jsPDF checklist export
- Search and list history
- Landing page + Login/Register/Forgot/Reset pages
- Mobile bottom nav + desktop top nav

## Backlog / Next
- P1: Real OAuth (Google) integration
- P1: Real email integration (Resend) for password reset
- P1: Admin panel to add markets/products
- P2: Real-time price scraping or API integration
- P2: PWA install + offline support
- P2: Price history charts (per product per market)
