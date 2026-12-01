import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import FeaturesBar from './FeaturesBar';
import Footer from './Footer';
import FloatingActionButton from '../ui/FloatingActionButton';
import FloatingMLButton from '../ui/FloatingMLButton';

export default function Layout() {
  return (
    <div className="app-shell flex flex-col min-h-screen w-full overflow-x-hidden">
      <Navbar />
      <FeaturesBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 sm:bottom-7 sm:right-7">
        <FloatingMLButton />
        <FloatingActionButton />
      </div>
    </div>
  );
}
