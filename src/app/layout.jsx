import './globals.css';
import { CartProvider } from '../context/CartContext';
import { AuthProvider } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import QuickViewModal from '../components/QuickViewModal';
import Toast from '../components/Toast';
import AosInit from '../components/AosInit';

export const metadata = {
  title: 'BookStore — A Full-Stack Bookstore Demo',
  description: 'A demo bookstore: 36 books, a shopping bag, JWT accounts, and a checkout that saves the order. No payments.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body suppressHydrationWarning>
        <AosInit />
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main style={{ flex: 1, width: '100%' }}>
              {children}
            </main>
            <Footer />
            <QuickViewModal />
            <Toast />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

