import { useState } from 'react';
import Navbar from '../Navbar';
import PublicMainContent from '../PublicMainContent';
import Footer from '../Footer';

const Home = ({ onSignIn, onSignUp }) => {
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
    if (onSignIn) {
      onSignIn();
    } else {
      console.log('Sign in clicked');
      // Example: window.location.href = '/signin';
    }
  };

  const handleSignUp = () => {
    if (onSignUp) {
      onSignUp();
    } else {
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
      <PublicMainContent handleStartDemo={handleStartDemo} />
    </div>
  );
};

export default Home;
