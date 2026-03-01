import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HomePage } from './components/HomePage';
import { FASTFileWorkspace } from './components/FASTFileWorkspace';
import { PropertyAnalyzerPage } from './components/PropertyAnalyzerPage';

export default function App() {
  const [view, setView] = useState<'home' | 'workspace' | 'analyzer'>('home');
  const [targetSection, setTargetSection] = useState<string | null>(null);

  const navigateToHome = (sectionId?: string) => {
    setView('home');
    if (sectionId) {
      setTargetSection(sectionId);
      setTimeout(() => setTargetSection(null), 100);
    }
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
            onNavigateToFaster={() => setView('workspace')}
            onNavigateToAnalyzer={() => setView('analyzer')}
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
            onBack={() => navigateToHome()}
            onNavigateToFaster={() => setView('workspace')}
            onNavigateHomeSection={navigateToHome}
          />
        </motion.div>
      ) : (
        <motion.div
          key="workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <FASTFileWorkspace
            onBackToHome={() => navigateToHome()}
            onNavigateHomeSection={navigateToHome}
            onNavigateToAnalyzer={() => setView('analyzer')}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
