import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HomePage } from './components/HomePage';
import { FASTFileWorkspace } from './components/FASTFileWorkspace';
import { PropertyAnalyzerPage } from './components/PropertyAnalyzerPage';

export default function App() {
  const [view, setView] = useState<'home' | 'workspace' | 'analyzer'>('home');
  const [targetSection, setTargetSection] = useState<string | null>(null);
  const [analyzerInitialData, setAnalyzerInitialData] = useState<{file?: File, result?: any, address?: string} | null>(null);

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
    setAnalyzerInitialData(null);
    setView('workspace');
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
            onNavigateToFaster={handleNavigateToFaster}
            onNavigateToAnalyzer={() => handleNavigateToAnalyzer()}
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
            onNavigateToFaster={handleNavigateToFaster}
            onNavigateHomeSection={navigateToHome}
            initialFile={analyzerInitialData?.file}
            initialResult={analyzerInitialData?.result}
            initialAddress={analyzerInitialData?.address}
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
            onNavigateToAnalyzer={handleNavigateToAnalyzer}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
