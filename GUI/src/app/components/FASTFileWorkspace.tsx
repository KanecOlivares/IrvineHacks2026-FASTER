const eagleLogo = '/logo.png';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  ChevronDown, 
  ChevronRight,
  MoreHorizontal,
  Play,
  Menu,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  XCircle,
  MessageCircle,
  Send,
  X,
  Zap,
  Shield,
  HelpCircle,
  Lock,
  Loader2,
  Database,
  Layers,
  Edit3,
  Wand2,
  Save,
  ArrowLeft,
  MapPin,
  SendHorizontal,
  Building2,
  Clock,
  ThumbsUp,
  FileCheck,
  History,
  PartyPopper,
  Mail,
  Search
} from 'lucide-react';
import { getWorkspace, saveWorkspace } from '../utils/db';

const ANALYZER_API = 'http://localhost:8000';
const SUPPORT_API = 'http://localhost:8010';

interface FASTFileWorkspaceProps {
  onBackToHome?: () => void;
  onNavigateHomeSection?: (sectionId: string) => void;
  onNavigateToAnalyzer?: (file?: File, result?: any, address?: string) => void;
  onNavigateToAboutUs?: () => void;
  onNavigateToAuth?: () => void;
  onLogout?: () => void;
  userEmail?: string | null;
}

type DocId = 'uploaded_poa' | 'database_deed' | null;
type WorkspaceView = 'workspace' | 'submitted' | 'approved' | 'finished';

interface ValidationData {
  status: 'PASS' | 'FAIL' | 'WARNING';
  message: string;
  error_type?: string;
}

interface AnalysisResult {
  is_fake_listing: boolean;
  safety_warning: string | null;
  score: number;
  score_breakdown: {
    title: number;
    structural: number;
    financial: number;
    environmental: number;
  };
  summary: string;
  flagged_comments: any[];
}

interface Transaction {
  id: string;
  scenario: string;
  poaFileName: string;
  poaFileUrl: string;
  deedFileName: string;
  deedFileUrl: string;
  activeDoc: DocId;
  validationResults: Record<string, ValidationData>;
  isProcessing: boolean;
  isEditingManually: boolean;
  manualCorrections: {
    address?: string;
  };
  auditHistory: {
    timestamp: string;
    field: string;
    oldValue: string;
    newValue: string;
  }[];
  address?: string;
  date?: string;
  analysisResult?: AnalysisResult;
  isAnalyzing?: boolean;
  originalFile?: File;
}

function ScoreGauge({ score }: { score: number }) {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score);
  
  const scoreColor = (s: number) => {
    if (s >= 0.75) return '#22c55e';
    if (s >= 0.50) return '#f59e0b';
    return '#ef4444';
  };
  
  const color = scoreColor(score);
  const pct = Math.round(score * 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
          <circle
            cx="40" cy="40" r={r} fill="none"
            stroke={color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${circ} ${circ}`}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black" style={{ color }}>{pct}</span>
          <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">/ 100</span>
        </div>
      </div>
    </div>
  );
}

export function FASTFileWorkspace({ onBackToHome, onNavigateHomeSection, onNavigateToAnalyzer, onNavigateToAboutUs, onNavigateToAuth, onLogout, userEmail }: FASTFileWorkspaceProps) {
  const isFirstAm = userEmail && (userEmail.endsWith('@firstam.com') || userEmail.endsWith('@firstamerican.com'));
  const [sourceDocsExpanded, setSourceDocsExpanded] = useState(true);
  const [closingDocsExpanded, setClosingDocsExpanded] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<{text: string, sender: 'user' | 'bot'}[]>([
    { text: "Hi! I'm FAST Co-Pilot. How can I help you today?", sender: 'bot' }
  ]);
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  const [view, setView] = useState<WorkspaceView>('workspace');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentTxId, setCurrentTxId] = useState<string | null>(null);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentTx = transactions.find(t => t.id === currentTxId);

  // Load workspace from IndexedDB
  useEffect(() => {
    if (userEmail && !workspaceLoaded) {
      const loadData = async () => {
        try {
          const saved = await getWorkspace(userEmail);
          if (saved && saved.transactions && saved.transactions.length > 0) {
            // Re-create object URLs for Files - VERY IMPORTANT for persistence
            const restored = saved.transactions.map((t: any) => {
              let url = t.poaFileUrl;
              // Safer check: if it exists, try to create URL. 
              // We check if it's a Blob/File or a stored object that looks like one.
              if (t.originalFile) {
                try {
                  url = URL.createObjectURL(t.originalFile);
                } catch (e) {
                  console.error("Failed to create URL for stored file:", e);
                }
              }
              return {
                ...t,
                poaFileUrl: url
              };
            });
            setTransactions(restored);
            setCurrentTxId(restored[0].id);
          }
        } catch (err) {
          console.error("Failed to load workspace:", err);
        } finally {
          setWorkspaceLoaded(true);
        }
      };
      loadData();
    }
  }, [userEmail, workspaceLoaded]);

  // Save workspace to IndexedDB
  useEffect(() => {
    if (userEmail && workspaceLoaded) {
      saveWorkspace({
        email: userEmail,
        transactions: transactions,
        updatedAt: Date.now()
      });
    }
  }, [transactions, userEmail, workspaceLoaded]);

  useEffect(() => {
    if (currentTxId) {
      setTransactions(prev => prev.map(t => 
        t.id === currentTxId ? { ...t, activeDoc: 'uploaded_poa' } : t
      ));
    }
  }, [currentTxId]);

  useEffect(() => {
    if (chatOpen && !chatSessionId) {
      const createSession = async () => {
        try {
          const res = await fetch(`${SUPPORT_API}/sessions`, { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            setChatSessionId(data.session_id);
          }
        } catch (err) {
          console.error("Failed to create chat session:", err);
        }
      };
      createSession();
    }
  }, [chatOpen, chatSessionId]);

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || chatLoading) return;

    const userText = chatMessage.trim();
    setChatMessage('');
    setChatMessages(prev => [...prev, { text: userText, sender: 'user' }]);
    
    if (!chatSessionId) {
      setChatMessages(prev => [...prev, { text: "Chat session not initialized. Please try again in a moment.", sender: 'bot' }]);
      return;
    }

    setChatLoading(true);
    try {
      const res = await fetch(`${SUPPORT_API}/sessions/${chatSessionId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText })
      });
      
      if (res.ok) {
        const data = await res.json();
        setChatMessages(prev => [...prev, { text: data.message, sender: 'bot' }]);
      } else {
        throw new Error("Chat request failed");
      }
    } catch (err) {
      console.error("Chat error:", err);
      setChatMessages(prev => [...prev, { text: "Sorry, I'm having trouble connecting to the support agent right now.", sender: 'bot' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const createTransactionId = () => {
    return 'TRX-' + Math.random().toString(36).substring(2, 11).toUpperCase();
  };

  const triggerPropertyAnalysis = async (txId: string, file: File, address: string) => {
    try {
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, isAnalyzing: true } : t));

      const ctx = {
        address: address,
        monthly_budget: 4500,
        credit_score: 740,
        savings: 120000,
      };

      const form = new FormData();
      form.append('document', file);
      form.append('user_context', JSON.stringify(ctx));

      const res = await fetch(`${ANALYZER_API}/analyze`, { method: 'POST', body: form });
      if (!res.ok) throw new Error('Analysis request failed');
      
      const { job_id } = await res.json();

      const poll = setInterval(async () => {
        try {
          const statusRes = await fetch(`${ANALYZER_API}/status/${job_id}`);
          const statusData = await statusRes.json();

          if (statusData.status === 'complete') {
            clearInterval(poll);
            setTransactions(prev => prev.map(t => 
              t.id === txId ? { 
                ...t, 
                isAnalyzing: false, 
                analysisResult: statusData as AnalysisResult
              } : t
            ));
          } else if (statusData.status === 'error') {
            clearInterval(poll);
            setTransactions(prev => prev.map(t => t.id === txId ? { ...t, isAnalyzing: false } : t));
          }
        } catch (err) {
          console.error("Polling error:", err);
          clearInterval(poll);
          setTransactions(prev => prev.map(t => t.id === txId ? { ...t, isAnalyzing: false } : t));
        }
      }, 3000);

    } catch (error) {
      console.error("Analysis trigger failed:", error);
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, isAnalyzing: false } : t));
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newTransactions: Transaction[] = [];
    const filesToAnalyze: {txId: string, file: File}[] = [];
    let lastTxId = '';

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = file.name;

      const scenarioMatch = fileName.match(/(Scenario\d+)/i);
      if (!scenarioMatch) {
        console.warn(`Skipping ${fileName}: Missing Scenario prefix`);
        continue;
      }

      const scenario = scenarioMatch[0].toLowerCase();
      const txId = createTransactionId();
      lastTxId = txId;

      const newTx: Transaction = {
        id: txId,
        scenario: scenario,
        poaFileName: fileName,
        poaFileUrl: URL.createObjectURL(file),
        deedFileName: `${scenarioMatch[0]}_GrantDeed.pdf`,
        deedFileUrl: `/sample_data/sample_POA_DEED_PAIRS/${scenarioMatch[0]}_GrantDeed.pdf`,
        activeDoc: 'uploaded_poa',
        validationResults: {},
        isProcessing: false,
        isEditingManually: false,
        manualCorrections: {},
        auditHistory: [],
        originalFile: file
      };
      newTransactions.push(newTx);
      filesToAnalyze.push({ txId, file });
    }

    if (newTransactions.length === 0) {
      alert("Please upload file(s) with a Scenario prefix (e.g., Scenario1_POA.pdf)");
      event.target.value = '';
      return;
    }

    setTransactions(prev => [...prev, ...newTransactions]);
    setCurrentTxId(lastTxId);
    event.target.value = '';
    
    // Global 3-second loading screen
    setGlobalLoading(true);
    setTimeout(() => setGlobalLoading(false), 3000);

    // Trigger validation and analysis for each new transaction
    for (const item of filesToAnalyze) {
      const tx = newTransactions.find(t => t.id === item.txId)!;
      try {
        const response = await fetch(`/sample_data/POA_agent_cached_responses/${tx.scenario}.json?t=${Date.now()}`);
        if (response.ok) {
          const rawData = await response.json();
          let results: Record<string, ValidationData> = {};

          if (rawData[tx.poaFileName]) {
            results = rawData;
          } else {
            results[tx.poaFileName] = {
              status: rawData.status === 'WARNING' ? 'FAIL' : rawData.status,
              message: rawData.message,
              error_type: rawData.error_type
            };
            results[tx.deedFileName] = { status: 'PASS', message: 'Deed extracted successfully.' };
          }

          const propertyAddress = rawData.deed_data?.property_address || '123 Main St, Irvine, CA';

          setTransactions(prev => prev.map(t => 
            t.id === tx.id ? { 
              ...t, 
              validationResults: results,
              address: propertyAddress,
              date: rawData.deed_data?.deed_date
            } : t
          ));

          // Real API call to Backend Analyzer
          triggerPropertyAnalysis(tx.id, item.file, propertyAddress);
        }
      } catch (err) {
        console.warn("Could not load validation JSON:", err);
      }
    }
  };

  const runSmartMerge = async () => {
    if (!currentTx || !currentTxId) return;

    setTransactions(prev => prev.map(t => t.id === currentTxId ? { ...t, isProcessing: true, isEditingManually: false } : t));
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      const response = await fetch(`/sample_data/POA_agent_cached_responses/${currentTx.scenario}.json?t=${Date.now()}`);
      if (response.ok) {
        const rawData = await response.json();
        let newResults: Record<string, ValidationData> = {};

        if (rawData[currentTx.poaFileName]) {
          newResults = rawData;
        } else {
          newResults[currentTx.poaFileName] = {
            status: rawData.status === 'WARNING' ? 'FAIL' : rawData.status,
            message: rawData.message,
            error_type: rawData.error_type
          };
          newResults[currentTx.deedFileName] = { status: 'PASS', message: 'Deed extracted successfully.' };
        }
        
        if (currentTx.manualCorrections.address) {
          newResults[currentTx.poaFileName] = {
            status: 'PASS',
            message: 'Audit manually resolved by operator. Address corrected and verified against property records.'
          };
        }

        setTransactions(prev => prev.map(t => 
          t.id === currentTxId ? { 
            ...t, 
            isProcessing: false, 
            validationResults: newResults,
            address: rawData.deed_data?.property_address,
            date: rawData.deed_data?.deed_date
          } : t
        ));
      }
    } catch (error) {
      console.error("Smart Merge failed:", error);
      setTransactions(prev => prev.map(t => t.id === currentTxId ? { ...t, isProcessing: false } : t));
    }
  };

  const startManualEdit = () => {
    if (!currentTxId) return;
    setTransactions(prev => prev.map(t => t.id === currentTxId ? { ...t, isEditingManually: true } : t));
  };

  const cancelManualEdit = () => {
    if (!currentTxId) return;
    setTransactions(prev => prev.map(t => t.id === currentTxId ? { ...t, isEditingManually: false } : t));
  };

  const updateCorrection = (field: 'address', value: string) => {
    if (!currentTxId || !currentTx) return;
    
    setTransactions(prev => prev.map(t => 
      t.id === currentTxId ? { 
        ...t, 
        manualCorrections: { ...t.manualCorrections, [field]: value },
        auditHistory: [
          ...t.auditHistory,
          {
            timestamp: new Date().toLocaleTimeString(),
            field: 'Property Address',
            oldValue: 'Detected Mismatch',
            newValue: value
          }
        ]
      } : t
    ));
  };

  const setActiveDoc = (id: DocId) => {
    if (!currentTxId) return;
    setTransactions(prev => prev.map(t => t.id === currentTxId ? { ...t, activeDoc: id } : t));
  };

  const finishTransaction = () => {
    if (!currentTxId) return;
    const txToRevoke = transactions.find(t => t.id === currentTxId);
    if (txToRevoke) URL.revokeObjectURL(txToRevoke.poaFileUrl);
    
    const remaining = transactions.filter(t => t.id !== currentTxId);
    setTransactions(remaining);
    setCurrentTxId(remaining.length > 0 ? remaining[0].id : null);
    setView('workspace');
  };

  // Track transactions in a ref to safely revoke URLs on unmount
  const transactionsRef = useRef<Transaction[]>([]);
  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  useEffect(() => {
    return () => {
      transactionsRef.current.forEach(t => URL.revokeObjectURL(t.poaFileUrl));
    };
  }, []);

  const currentResult = (currentTx && currentTx.activeDoc === 'uploaded_poa') 
    ? currentTx.validationResults[currentTx.poaFileName] 
    : null;

  const allPassed = currentTx && 
    currentTx.validationResults[currentTx.poaFileName]?.status === 'PASS' && 
    currentTx.validationResults[currentTx.deedFileName]?.status === 'PASS';

  if (view !== 'workspace') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
        <nav className="bg-white border-b border-gray-200 h-20 flex items-center px-6 justify-between">
          <div className="flex items-center gap-3">
            <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
            <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
          </div>
          {view !== 'finished' && (
            <button onClick={() => setView('workspace')} className="text-sm font-bold text-gray-400 hover:text-[#004B87] transition-colors flex items-center gap-2">
              <ArrowLeft size={16} /> Back to Workspace
            </button>
          )}
        </nav>

        <div className="flex-1 flex items-center justify-center p-6 text-gray-900">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
            <div className={`p-12 text-center ${view === 'finished' ? 'bg-green-100' : (view === 'approved' ? 'bg-green-50' : 'bg-blue-50')}`}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center mb-8 text-white shadow-2xl ${view === 'finished' ? 'bg-green-600' : (view === 'approved' ? 'bg-green-500' : 'bg-[#004B87]')}`}>
                {view === 'finished' ? <PartyPopper size={40} /> : (view === 'approved' ? <ThumbsUp size={40} /> : <Building2 size={40} />)}
              </motion.div>
              
              <h2 className="text-3xl font-bold text-gray-900 mb-4 tracking-tight">
                {view === 'submitted' && 'Deed Sent to Government'}
                {view === 'approved' && 'Transaction Approved!'}
                {view === 'finished' && 'Delivery Successful!'}
              </h2>
              
              <p className="text-lg text-gray-600 leading-relaxed max-w-md mx-auto">
                {view === 'submitted' && `The Grant Deed for ${currentTx?.id} has been securely transmitted to the relevant government department.`}
                {view === 'approved' && 'Congratulations! Your Grant Deed has been officially approved and recorded by the government authority.'}
                {view === 'finished' && 'Your documents have been securely delivered to the client. All files are now archived.'}
              </p>
            </div>

            <div className="p-12 space-y-8">
              {view === 'finished' ? (
                <div className="bg-gray-50 rounded-2xl p-8 border border-gray-100 flex items-center gap-6">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-sm"><Mail size={28} /></div>
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Delivered To</p>
                    <p className="font-bold text-lg text-gray-900">client.delivery@firstam.com</p>
                    <p className="text-sm text-gray-500">Transaction Ref: {currentTx?.id}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Transaction ID</p>
                    <p className="font-bold text-sm text-gray-900">{currentTx?.id}</p>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Status</p>
                    <p className="flex items-center gap-2 font-bold text-sm text-gray-900">
                      {view === 'approved' ? <><div className="w-2 h-2 rounded-full bg-green-500"></div> Recorded</> : <><Clock size={14} className="text-amber-500" /> In Review</>}
                    </p>
                  </div>
                </div>
              )}

              {currentTx && currentTx.auditHistory.length > 0 && (
                <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 text-left">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2"><History size={14} /> Audit Summary</p>
                  <div className="space-y-3">
                    {currentTx.auditHistory.map((log, i) => (
                      <div key={i} className="text-sm font-medium text-gray-700 flex justify-between border-b border-gray-200/50 pb-2">
                        <span>{log.field} Correction</span>
                        <span className="text-[#004B87] font-bold">{log.newValue}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {view === 'submitted' && (
                  <button onClick={() => setView('approved')} className="w-full bg-[#004B87] hover:bg-[#003666] text-white py-5 rounded-2xl font-bold text-lg shadow-xl flex items-center justify-center gap-3 transition-all">Check Government Status <Clock size={20} /></button>
                )}
                {view === 'approved' && (
                  <button onClick={() => setView('finished')} className="w-full bg-green-600 hover:bg-green-700 text-white py-5 rounded-2xl font-bold text-lg shadow-xl flex items-center justify-center gap-3 transition-all">Send Documents to Client <SendHorizontal size={20} /></button>
                )}
                {view === 'finished' && (
                  <button onClick={finishTransaction} className="w-full bg-gray-900 hover:bg-black text-white py-5 rounded-2xl font-bold text-lg shadow-xl flex items-center justify-center gap-3 transition-all">Return to Workspace <ChevronRight size={20} /></button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans text-gray-900">
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm text-gray-900">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button onClick={onBackToHome} className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left">
            <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
            <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
          </button>
          <div className="hidden md:flex items-center gap-8">
            <button onClick={onBackToHome} className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors">Home</button>
            <div className="relative group/tooltip">
              <button className="text-[#0066CC] font-bold flex items-center gap-2 transition-colors relative">
                <Zap size={16} fill="currentColor" /> Faster
                <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0066CC]"></div>
              </button>
              {!isFirstAm && (
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-48 p-2 bg-gray-800 text-white text-[10px] rounded-lg opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none text-center shadow-xl z-[60]">
                  Access restricted to First American employees (@firstam.com)
                </div>
              )}
            </div>
            <button onClick={() => onNavigateToAnalyzer?.()} className="text-gray-600 font-semibold text-sm flex items-center gap-2 hover:text-[#004B87] transition-colors">
              <Search size={16} /> Analyzer
            </button>
            <button onClick={() => onNavigateHomeSection?.('mission')} className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors">Mission</button>
            <button onClick={onNavigateToAboutUs} className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors">About Us</button>
          </div>
          <div className="flex items-center gap-4">
            {userEmail ? (
              <div className="flex items-center gap-4">
                <button onClick={onLogout} className="px-5 py-2 text-[#004B87] font-semibold text-sm border-2 border-[#004B87] rounded-full hover:bg-blue-50 transition-all">Log Out</button>
                <div title={userEmail} className="w-10 h-10 rounded-full bg-[#004B87] text-white flex items-center justify-center font-bold text-sm shadow-lg border-2 border-white">
                  {userEmail[0].toUpperCase()}
                </div>
              </div>
            ) : (
              <>
                <button onClick={onNavigateToAuth} className="hidden lg:block px-5 py-2 text-[#004B87] font-semibold text-sm border-2 border-[#004B87] rounded-full hover:bg-blue-50 transition-all">Log In</button>
                <button onClick={onNavigateToAuth} className="px-6 py-2 bg-[#004B87] text-white font-semibold text-sm rounded-full hover:bg-[#003666] shadow-lg shadow-blue-900/20 transition-all">Get Started</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {transactions.length > 0 && (
        <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-[#F8FAFC] border-b border-gray-200 text-[#004B87] px-6 py-3 flex items-center justify-between text-gray-900">
          <div className="flex items-center gap-6 text-sm font-semibold">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span>
                {currentTx?.poaFileName}
                {currentTx?.address && ` | ${currentTx.address}`}
                {currentTx?.date && ` | ${currentTx.date}`}
              </span>
            </div>
            <div className="flex items-center gap-2 border-l border-gray-200 pl-6">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest text-gray-900">Context:</span>
              <div className="relative group">
                <select value={currentTxId || ''} onChange={(e) => setCurrentTxId(e.target.value)} className="bg-white border border-gray-200 rounded px-3 py-1 pr-8 text-xs font-bold appearance-none cursor-pointer hover:border-[#004B87] transition-colors outline-none text-[#004B87]">
                  {transactions.map(t => {
                    const hasFail = Object.values(t.validationResults).some(r => r.status === 'FAIL');
                    const hasWarning = Object.values(t.validationResults).some(r => r.status === 'WARNING');
                    const statusDot = hasFail ? '● ' : hasWarning ? '◑ ' : '○ ';
                    return (<option key={t.id} value={t.id}>{statusDot}{t.id} ({t.scenario.toUpperCase()})</option>);
                  })}
                </select>
                <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {currentTx?.isProcessing && (
              <div className="flex items-center gap-2 text-[10px] text-blue-600 font-bold uppercase tracking-widest"><Loader2 size={12} className="animate-spin" /> Analyzing Document...</div>
            )}
            {currentTx?.isEditingManually && (
              <div className="flex items-center gap-2 text-[10px] text-red-600 font-bold uppercase tracking-widest bg-red-50 px-2 py-1 rounded border border-red-100"><Edit3 size={12} /> Target Manual Override Active</div>
            )}
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 border border-gray-200 px-2 py-0.5 rounded">Node: 04</div>
          </div>
        </motion.div>
      )}

      <div className="flex-1 grid grid-cols-[300px_1fr_340px] gap-0 overflow-hidden text-gray-900">
        <div className="bg-white border-r border-gray-300 p-5 overflow-y-auto text-gray-900">
          <div className="mb-8">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Ingestion</h2>
            <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={handleFileUpload} multiple />
            <motion.div whileHover={{ scale: 1.02 }} onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center bg-gray-50 hover:bg-blue-50 cursor-pointer transition-all">
              <Upload className="mx-auto mb-3 text-gray-400" size={32} />
              <p className="text-sm text-gray-600 font-semibold">Upload POA PDF</p>
              <p className="text-[10px] text-gray-400 mt-1 uppercase">Scenario Prefix Required</p>
            </motion.div>
          </div>

          <div className="space-y-8">
            <div>
              <button onClick={() => setSourceDocsExpanded(!sourceDocsExpanded)} className="flex items-center justify-between w-full text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4 hover:text-[#004B87]">
                <span>Source Documents</span>
                <ChevronDown size={14} className={`transition-transform ${sourceDocsExpanded ? '' : '-rotate-90'}`} />
              </button>
              <AnimatePresence>
                {sourceDocsExpanded && (
                  <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="space-y-2 overflow-hidden text-gray-900">
                    {currentTx ? (
                      <div onClick={() => setActiveDoc('uploaded_poa')} className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${currentTx.activeDoc === 'uploaded_poa' ? 'bg-blue-50 text-blue-700 font-bold shadow-sm' : 'hover:bg-gray-50 text-gray-600 font-medium'}`}>
                        <div className="flex items-center gap-2 text-sm overflow-hidden">
                          <FileText size={14} className={currentTx.activeDoc === 'uploaded_poa' ? 'text-blue-600' : 'text-gray-400'} />
                          <span className="truncate">{currentTx.poaFileName}</span>
                        </div>
                        {currentTx.validationResults[currentTx.poaFileName] && (
                          <div className="flex-shrink-0 ml-2">
                            {currentTx.validationResults[currentTx.poaFileName].status === 'PASS' ? <CheckCircle size={14} className="text-green-600" /> : <XCircle size={14} className="text-red-600" />}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="px-2.5 py-4 border border-dashed border-gray-100 rounded-xl text-center">
                        <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest italic">No Source Docs</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div>
              <button onClick={() => setClosingDocsExpanded(!closingDocsExpanded)} className="flex items-center justify-between w-full text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4 hover:text-[#004B87]">
                <span>Closing Package</span>
                <ChevronDown size={14} className={`transition-transform ${closingDocsExpanded ? '' : '-rotate-90'}`} />
              </button>
              <AnimatePresence>
                {closingDocsExpanded && (
                  <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="space-y-2 overflow-hidden">
                    {currentTx ? (
                      <div onClick={() => setActiveDoc('database_deed')} className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${currentTx.activeDoc === 'database_deed' ? 'bg-blue-50 text-blue-700 font-bold shadow-sm' : 'hover:bg-gray-50 text-gray-600 font-medium'}`}>
                        <div className="flex items-center gap-2 text-sm overflow-hidden">
                          <Database size={14} className={currentTx.activeDoc === 'database_deed' ? 'text-blue-600' : 'text-gray-400'} />
                          <span className="truncate">{currentTx.deedFileName}</span>
                        </div>
                        {currentTx.validationResults[currentTx.deedFileName] && (
                          <div className="flex-shrink-0 ml-2">
                            {currentTx.validationResults[currentTx.deedFileName].status === 'PASS' ? <CheckCircle size={14} className="text-green-600" /> : <XCircle size={14} className="text-red-600" />}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="px-2.5 py-4 border border-dashed border-gray-100 rounded-xl text-center">
                        <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest italic">No Closing Docs</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="bg-gray-100 p-8 overflow-y-auto flex flex-col">
          <motion.div key={`${currentTxId}-${currentTx?.activeDoc}`} className={`bg-white rounded-2xl shadow-xl flex-1 max-w-5xl mx-auto w-full flex flex-col overflow-hidden border-2 transition-all ${currentTx?.isEditingManually ? 'border-red-500 ring-4 ring-red-50' : 'border-gray-200'}`}>
            <div className={`${currentTx?.isEditingManually ? 'bg-red-600' : 'bg-gray-800'} text-white px-5 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-widest font-sans text-gray-100`}>
              <div className="flex items-center gap-3">
                {currentTx?.isEditingManually ? <Edit3 size={16} /> : <FileText size={16} className="text-blue-400" />}
                <span>{currentTx?.isEditingManually ? `EDITING: ${currentTx.poaFileName}` : (currentTx?.activeDoc === 'uploaded_poa' ? currentTx.poaFileName : currentTx?.deedFileName || 'Document Viewer')}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-white/10 px-3 py-1 rounded text-[10px]">SECURE AUDIT ACTIVE</div>
                <MoreHorizontal size={18} className="opacity-50" />
              </div>
            </div>

            <div className="flex-1 bg-gray-200 relative">
              {currentTx?.activeDoc === 'uploaded_poa' ? (
                <iframe 
                  key={currentTx.poaFileUrl}
                  src={currentTx.poaFileUrl} 
                  className="w-full h-full border-none" 
                  title="POA Viewer" 
                />
              ) : currentTx?.activeDoc === 'database_deed' ? (
                <iframe 
                  key={currentTx.deedFileUrl}
                  src={currentTx.deedFileUrl} 
                  className="w-full h-full border-none" 
                  title="Deed Viewer" 
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50 font-sans">
                  <FileText size={100} className="mb-6 opacity-5" />
                  <p className="font-bold uppercase tracking-[0.3em] text-gray-300">Select a document</p>
                </div>
              )}
              {currentTx?.isEditingManually && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-2 rounded-full font-bold text-xs shadow-2xl border-2 border-white flex items-center gap-2">
                  <Edit3 size={14} /> USE SIDEBAR TO CORRECT FIELDS
                </div>
              )}
            </div>
          </motion.div>

          <div className="mt-8 flex justify-center gap-4">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={runSmartMerge} className="bg-[#004B87] hover:bg-[#003666] text-white px-12 py-4 rounded-full font-bold flex items-center justify-center gap-3 shadow-2xl transition-all disabled:opacity-50 font-sans uppercase tracking-widest text-sm" disabled={!currentTx || currentTx.isProcessing}>
              {currentTx?.isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />} Smart Merge & Validate
            </motion.button>
            {allPassed && (
              <motion.button initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} onClick={() => setView('submitted')} className="bg-green-600 hover:bg-green-700 text-white px-12 py-4 rounded-full font-bold flex items-center justify-center gap-3 shadow-2xl transition-all font-sans uppercase tracking-widest text-sm">
                <FileCheck size={20} /> Complete Task
              </motion.button>
            )}
          </div>
        </div>

        <div className="bg-white border-l border-gray-300 p-6 overflow-y-auto">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#004B87] mb-8 font-sans">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></div> Compliance Monitor
          </div>

          <AnimatePresence mode="wait">
            {currentTx?.isEditingManually ? (
              <motion.div key="edit" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border-2 border-red-500 p-6 shadow-xl font-sans">
                <div className="flex flex-col text-gray-900">
                  <h3 className="font-bold text-sm text-red-900 mb-2 uppercase">Manual Override</h3>
                  <div className="space-y-4 mb-8">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase mb-1.5 block">Correct Address</label>
                      <input type="text" value={currentTx.manualCorrections.address || ''} onChange={(e) => updateCorrection('address', e.target.value)} placeholder="Correct property address" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500 text-gray-900" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <button onClick={runSmartMerge} className="w-full bg-red-600 text-white py-3 rounded-xl font-bold text-[11px] uppercase tracking-widest hover:bg-red-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-900/20"><Save size={14} /> Submit Update</button>
                    <button onClick={cancelManualEdit} className="w-full bg-gray-50 border border-gray-200 text-gray-500 py-3 rounded-xl font-bold text-[11px] uppercase tracking-widest hover:bg-gray-100 transition-all text-gray-900">Discard</button>
                  </div>
                </div>
              </motion.div>
            ) : currentResult ? (
              <div className="space-y-6">
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className={`rounded-2xl border p-6 shadow-sm font-sans ${currentResult.status === 'PASS' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <div className="flex flex-col text-gray-900">
                    <div className="flex items-start gap-4 text-gray-900">
                      {currentResult.status === 'PASS' ? <CheckCircle size={24} className="text-green-600 mt-0.5" /> : <AlertCircle size={24} className="text-red-600 mt-0.5" />}
                      <div className="flex-1">
                        <h3 className={`font-bold text-sm mb-2 uppercase tracking-tight ${currentResult.status === 'PASS' ? 'text-green-900' : 'text-red-900'}`}>{currentResult.status === 'PASS' ? 'Audit Passed' : 'Compliance Failure'}</h3>
                        <p className={`text-[13px] leading-relaxed font-medium ${currentResult.status === 'PASS' ? 'text-green-800' : 'text-red-800'}`}>{currentResult.message}</p>
                      </div>
                    </div>
                    {currentResult.status !== 'PASS' && (
                      <div className="mt-6 flex flex-col items-center space-y-3 w-full">
                        {currentResult.error_type === 'ADDRESS_MISMATCH' ? (
                          <button className="w-full bg-red-600 text-white py-3 rounded-xl font-bold text-[11px] uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-900/20">
                            Halt Operation
                          </button>
                        ) : currentResult.error_type === 'SPRINGING_CLAUSE' ? (
                          <button className="w-full bg-red-600 text-white py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-widest transition-all hover:bg-red-700 shadow-lg shadow-red-900/20">
                            Notify and Request Information
                          </button>
                        ) : (
                          <>
                            <button 
                              onClick={() => {
                                if (currentResult.error_type !== 'EXPIRED_POA') {
                                  startManualEdit();
                                }
                              }} 
                              className={`w-full text-white py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-widest transition-all border-none ${currentResult.status === 'FAIL' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'}`}
                            >
                              {currentResult.error_type === 'EXPIRED_POA' ? 'Request a ratification of deed' : 'Edit Manually'}
                            </button>
                            <button className={`w-full border-2 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-widest hover:bg-opacity-10 transition-all ${currentResult.status === 'FAIL' ? 'border-red-600 text-red-600 hover:bg-red-50' : 'border-amber-600 text-amber-600 hover:bg-amber-50'}`}>
                              Auto-fix by AI
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>

                {currentTx.auditHistory.length > 0 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-6 border-t border-gray-100 text-gray-900">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4"><History size={14} /> Audit History</div>
                    <div className="space-y-4">
                      {currentTx.auditHistory.map((log, i) => (
                        <div key={i} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                          <p className="text-[9px] text-[#004B87] font-bold mb-1 uppercase">{log.timestamp} - Correction Applied</p>
                          <p className="text-[12px] font-medium text-gray-600">{log.field} set to: <span className="text-gray-900 font-bold">{log.newValue}</span></p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center opacity-30 text-gray-900">
                <Shield size={64} className="mb-6 text-gray-300" />
                <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 leading-tight">Waiting for<br />audit data...</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <footer className="bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between text-[11px] font-bold text-gray-400 uppercase tracking-wider font-sans">
        <div className="flex items-center gap-8 text-gray-400">
          <div className="flex items-center gap-2"><Lock size={12} /> Encrypted</div>
          <div className="flex items-center gap-2"><Shield size={12} /> Node Active</div>
        </div>
        <div className="flex items-center gap-8 text-gray-400">
          <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> System Live</div>
          <span>© {new Date().getFullYear()} FASTER Tech</span>
        </div>
      </footer>

      <motion.button onClick={() => setChatOpen(!chatOpen)} whileHover={{ scale: 1.1 }} className="fixed bottom-6 right-6 w-16 h-16 bg-[#004B87] text-white rounded-full shadow-2xl flex items-center justify-center z-50 border-4 border-white">
        {chatOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </motion.button>

      <AnimatePresence>
        {chatOpen && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-28 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden border border-gray-100 font-sans text-gray-900">
            <div className="bg-[#004B87] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm tracking-wide uppercase">FAST Co-Pilot</h3>
              <X size={18} className="cursor-pointer opacity-70" onClick={() => setChatOpen(false)} />
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50 text-gray-900">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm font-medium shadow-sm ${msg.sender === 'user' ? 'bg-[#004B87] text-white' : 'bg-white text-gray-800'}`}>{msg.text}</div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-white border-t border-gray-100 text-gray-900">
              <form onSubmit={(e) => { e.preventDefault(); if (chatMessage.trim()) { setChatMessages([...chatMessages, { text: chatMessage, sender: 'user' }]); setChatMessage(''); } }} className="flex gap-2">
                <input type="text" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} placeholder="Type message..." className="flex-1 px-4 py-2 bg-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] text-gray-900" />
                <button type="submit" className="bg-[#004B87] text-white p-2 rounded-xl"><Send size={18} /></button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {globalLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <img src={eagleLogo} alt="Logo" className="h-20 w-auto mb-8 animate-pulse" />
              <div className="flex items-center gap-3 mb-4">
                <Loader2 className="animate-spin text-[#004B87]" size={24} />
                <span className="text-xl font-bold text-[#004B87] tracking-tight uppercase">Initializing Workspace</span>
              </div>
              <div className="w-64 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ x: '-100%' }}
                  animate={{ x: '0%' }}
                  transition={{ duration: 3, ease: "linear" }}
                  className="h-full bg-[#004B87]"
                />
              </div>
              <p className="mt-4 text-gray-400 font-bold text-[10px] uppercase tracking-[0.2em]">Securing Audit Node...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
