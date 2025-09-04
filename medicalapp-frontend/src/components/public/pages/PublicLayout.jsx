import { useState } from 'react';
import Navbar from '../Navbar';
import Footer from '../Footer';

const PublicLayout = ({ children, onSignIn, onSignUp }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  const handleStartDemo = async () => {
    setIsLoading(true);
    setLoadingText('Setting up your account...');
    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoadingText('Creating dashboard...');
    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoadingText('Finalizing setup...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    alert('🎉 Welcome to MediCore! Your free trial is ready.');
    setIsLoading(false);
    setLoadingText('');
  };

  const handleSignIn = () => {
    // You can replace this with your actual sign in logic
    if (onSignIn) {
      onSignIn();
    } else {
      // Fallback - you can redirect to sign in page or show modal
      console.log('Sign in clicked');
      // Example: window.location.href = '/signin';
    }
  };

  const handleSignUp = () => {
    // You can replace this with your actual sign up logic
    if (onSignUp) {
      onSignUp();
    } else {
      // Fallback - you can redirect to sign up page or show modal
      console.log('Sign up clicked');
      // Example: window.location.href = '/signup';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-green-50 to-emerald-50 flex flex-col">
      <Navbar
        handleStartDemo={handleStartDemo}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
      />
      <main className="flex-1 pt-16">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default PublicLayout;
