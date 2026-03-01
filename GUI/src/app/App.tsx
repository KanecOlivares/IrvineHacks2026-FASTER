import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HomePage } from './components/HomePage';
import { FASTFileWorkspace } from './components/FASTFileWorkspace';
import { PropertyAnalyzerPage } from './components/PropertyAnalyzerPage';
import { AboutUsPage } from './components/AboutUsPage';
import { AuthPage } from './components/AuthPage';

export default function App() {
  const [view, setView] = useState<'home' | 'workspace' | 'analyzer' | 'about' | 'auth'>('home');
  const [targetSection, setTargetSection] = useState<string | null>(null);
  const [analyzerInitialData, setAnalyzerInitialData] = useState<{file?: File, result?: any, address?: string} | null>(null);
  
  // Auth state
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('faster_logged_in_user');
    if (storedUser) {
      setUserEmail(storedUser);
    }
  }, []);

  const handleLoginSuccess = (email: string) => {
    setUserEmail(email);
    localStorage.setItem('faster_logged_in_user', email);
    setView('home');
  };

  const handleLogout = () => {
    setUserEmail(null);
    localStorage.removeItem('faster_logged_in_user');
    setView('home');
  };

  const navigateToHome = (sectionId?: string) => {
    setView('home');
    setAnalyzerInitialData(null);
    if (sectionId) {
      setTargetSection(sectionId);
      setTimeout(() => setTargetSection(null), 100);
    }
  };

  const handleNavigateToAnalyzer = (file?: File, result?: any, address?: string) => {
    if (file) {
      setAnalyzerInitialData({ file, result, address });
    } else {
      setAnalyzerInitialData(null);
    }
    setView('analyzer');
  };

  const handleNavigateToFaster = () => {
    // Basic check for firstamerican access
    const isFirstAm = userEmail && (userEmail.endsWith('@firstam.com') || userEmail.endsWith('@firstamerican.com'));
    if (isFirstAm) {
      setAnalyzerInitialData(null);
      setView('workspace');
    }
  };

  const handleNavigateToAboutUs = () => {
    setAnalyzerInitialData(null);
    setView('about');
  };

  const handleNavigateToAuth = () => {
    setView('auth');
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'home' ? (
        <motion.div
          key="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <HomePage
            userEmail={userEmail}
            onLogout={handleLogout}
            onNavigateToFaster={handleNavigateToFaster}
            onNavigateToAnalyzer={() => handleNavigateToAnalyzer()}
            onNavigateToAboutUs={handleNavigateToAboutUs}
            onNavigateToAuth={handleNavigateToAuth}
            scrollToSection={targetSection}
          />
        </motion.div>
      ) : view === 'analyzer' ? (
        <motion.div
          key="analyzer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <PropertyAnalyzerPage
            userEmail={userEmail}
            onLogout={handleLogout}
            onBack={() => navigateToHome()}
            onNavigateToFaster={handleNavigateToFaster}
            onNavigateHomeSection={navigateToHome}
            onNavigateToAboutUs={handleNavigateToAboutUs}
            onNavigateToAuth={handleNavigateToAuth}
            initialFile={analyzerInitialData?.file}
            initialResult={analyzerInitialData?.result}
            initialAddress={analyzerInitialData?.address}
          />
        </motion.div>
      ) : view === 'workspace' ? (
        <motion.div
          key="workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <FASTFileWorkspace
            userEmail={userEmail}
            onLogout={handleLogout}
            onBackToHome={() => navigateToHome()}
            onNavigateHomeSection={navigateToHome}
            onNavigateToAnalyzer={handleNavigateToAnalyzer}
            onNavigateToAboutUs={handleNavigateToAboutUs}
            onNavigateToAuth={handleNavigateToAuth}
          />
        </motion.div>
      ) : view === 'about' ? (
        <motion.div
          key="about"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <AboutUsPage
            userEmail={userEmail}
            onLogout={handleLogout}
            onBack={() => navigateToHome()}
            onNavigateToFaster={handleNavigateToFaster}
            onNavigateToAnalyzer={() => handleNavigateToAnalyzer()}
            onNavigateHomeSection={navigateToHome}
            onNavigateToAuth={handleNavigateToAuth}
          />
        </motion.div>
      ) : (
        <motion.div
          key="auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <AuthPage
            onBack={() => navigateToHome()}
            onLoginSuccess={handleLoginSuccess}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
