import { Inter } from 'next/font/google';
import '../app/globals.css';  // Using absolute path from src directory
import '../app/scrollbar-hide.css';  // Custom scrollbar hide utility
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'AgriHub',
  description: 'Agriculture Management Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Razorpay Payment Gateway */}
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
      </head>
      <body className={inter.className}>
        <Providers>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}


