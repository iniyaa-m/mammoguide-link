import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function Layout({ darkMode, toggleDarkMode }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background dark:bg-dark flex flex-col">
      <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      <main className="flex-1 pt-16">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
