# Save2Serve – AI-powered Food Expiry Tracker

Save2Serve is a web application that helps users track food expiry dates and reduce food waste using intelligent automation. It allows users to scan expiry labels using OCR, automatically store expiry data in a Supabase database, and receive notifications and recipe suggestions before the food expires. Users can also choose to share or donate near-expiry food with neighbors.

## 🧩 Key Features

- **OCR-Based Expiry Scanner**: Upload or capture an image of a food label to automatically extract product name and expiry date using Tesseract.js
- **Expiry Tracking & Alerts**: Firebase Cloud Functions check expiry dates daily and send alerts 2–3 days before expiry
- **Smart Recipe Suggestions**: When an item nears expiry, the app suggests recipes that use that ingredient using the Spoonacular API
- **Food Sharing Feature**: Option to share or donate food with neighbors through a simple "Available to Share" toggle
- **User Dashboard**: Displays all stored food items with expiry dates and statuses (Fresh / Expiring Soon / Expired)
- **Authentication**: Users sign up or log in with email/password using Firebase Auth

## ⚙️ Tech Stack

- **Frontend**: Next.js, React, TypeScript, TailwindCSS
- **Backend**: Supabase (Database, Auth, Storage, Functions)
- **Hosting**: Vercel (Frontend) + Supabase (Backend APIs)
- **APIs**:
  - Tesseract.js (for OCR)
  - Spoonacular API (for recipe suggestions)
  - Google Cloud Vision API (optional server-side OCR)

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Firebase account
- Spoonacular API key (for recipe suggestions)

### Installation

1. Clone the repository
   ```bash
   git clone https://github.com/yourusername/food-expiry-app.git
   cd food-expiry-app
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Set up environment variables
   Create a `.env.local` file in the root directory with the following variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   NEXT_PUBLIC_SPOONACULAR_API_KEY=your_spoonacular_api_key
   ```

4. Set up Supabase Edge Functions (optional)
   ```bash
   supabase functions deploy check-expiring-items
   ```

5. Run the development server
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## 📱 Features & Usage

### User Authentication
- Sign up with email and password
- Sign in with existing credentials

### Adding Food Items
1. Click "Add Food Item" button
2. Use camera or upload an image of the food label
3. OCR will attempt to extract product name and expiry date
4. Edit or confirm the extracted information
5. Add additional details like category and quantity
6. Toggle "Available to Share" if you want to share the item

### Managing Your Pantry
- View all your food items in the dashboard
- Filter items by status (All, Expiring Soon, Expired, Available to Share)
- Delete items or toggle sharing status

### Recipe Suggestions
- The app automatically suggests recipes for items that are expiring soon
- Click on a recipe to view the full details and cooking instructions

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgements

- [Next.js](https://nextjs.org/)
- [Firebase](https://firebase.google.com/)
- [Tesseract.js](https://tesseract.projectnaptha.com/)
- [Spoonacular API](https://spoonacular.com/food-api)
- [TailwindCSS](https://tailwindcss.com/)
