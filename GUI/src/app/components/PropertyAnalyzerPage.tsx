const eagleLogo = '/logo.png';
import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload, FileText, AlertTriangle, CheckCircle2,
  XCircle, AlertCircle, ChevronDown, MessageCircle, Send,
  X, Loader2, Zap, DollarSign, Search,
  CreditCard, PiggyBank, MapPin, RefreshCw,
  ChevronRight, ShieldAlert, ShieldCheck, Info,
} from 'lucide-react';

const API = 'http://localhost:8000';

interface UserContext {
  address: string;
  monthly_budget: string;
  credit_score: string;
  savings: string;
}

interface FlaggedComment {
  id: string;
  domain: string;
  text: string;
  reasoning: string;
  next_steps: string;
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
  flagged_comments: FlaggedComment[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface PropertyAnalyzerPageProps {
  onBack: () => void;
  onNavigateToFaster?: () => void;
  onNavigateHomeSection?: (sectionId: string) => void;
  onNavigateToAboutUs?: () => void;
  onNavigateToAuth?: () => void;
  onLogout?: () => void;
  userEmail?: string | null;
  initialFile?: File;
  initialResult?: AnalysisResult;
  initialAddress?: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function scoreColor(s: number) {
  if (s >= 0.75) return '#22c55e';
  if (s >= 0.50) return '#f59e0b';
  return '#ef4444';
}

function scoreLabel(s: number) {
  if (s >= 0.75) return 'Low Risk';
  if (s >= 0.50) return 'Moderate Risk';
  return 'High Risk';
}

function scoreBg(s: number) {
  if (s >= 0.75) return 'bg-green-50 border-green-200';
  if (s >= 0.50) return 'bg-amber-50 border-amber-200';
  return 'bg-red-50 border-red-200';
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ScoreGauge({ score }: { score: number }) {
  const r = 64;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score);
  const color = scoreColor(score);
  const pct = Math.round(score * 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-44 h-44">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle cx="80" cy="80" r={r} fill="none" stroke="#e5e7eb" strokeWidth="14" />
          <circle
            cx="80" cy="80" r={r} fill="none"
            stroke={color} strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${circ} ${circ}`}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.5s' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black" style={{ color }}>{pct}</span>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">/ 100</span>
        </div>
      </div>
      <div
        className="mt-3 px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wider"
        style={{ backgroundColor: color + '20', color }}
      >
        {scoreLabel(score)}
      </div>
    </div>
  );
}

function DomainBar({ label, score }: { label: string; score: number }) {
  const pct = Math.round(score * 100);
  const color = scoreColor(score);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">{label}</span>
        <span className="text-xs font-bold" style={{ color }}>{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function RiskCard({ comment, index }: { comment: FlaggedComment; index: number }) {
  const [open, setOpen] = useState(false);

  const domainColor: Record<string, string> = {
    'Uninsured Affidavit': 'bg-purple-100 text-purple-700',
    'Grant Deed': 'bg-blue-100 text-blue-700',
    'Quitclaim Deed': 'bg-indigo-100 text-indigo-700',
    'Structural': 'bg-orange-100 text-orange-700',
    'Financial': 'bg-yellow-100 text-yellow-700',
    'HOA': 'bg-cyan-100 text-cyan-700',
    'Environmental': 'bg-green-100 text-green-700',
    'Safety/Fraud': 'bg-red-100 text-red-700',
  };

  const badge = domainColor[comment.domain] ?? 'bg-gray-100 text-gray-700';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm"
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 transition-colors"
      >
        <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest ${badge}`}>
              {comment.domain}
            </span>
            <span className="text-[10px] text-gray-400 font-mono">{comment.id}</span>
          </div>
          <p className="text-sm font-semibold text-gray-800 mt-1 truncate">{comment.text}</p>
        </div>
        <ChevronDown
          size={16}
          className={`text-gray-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Why it matters</p>
                <p className="text-sm text-gray-700 leading-relaxed">{comment.reasoning}</p>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">Recommended Action</p>
                <p className="text-sm text-blue-800 font-medium leading-relaxed">{comment.next_steps}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function PropertyAnalyzerPage({ 
  onBack, 
  onNavigateToFaster, 
  onNavigateHomeSection, 
  onNavigateToAboutUs, 
  onNavigateToAuth,
  onLogout,
  userEmail,
  initialFile, 
  initialResult, 
  initialAddress 
}: PropertyAnalyzerPageProps) {
  const [step, setStep] = useState<'upload' | 'analyzing' | 'results'>('upload');
  const isFirstAm = userEmail && (userEmail.endsWith('@firstam.com') || userEmail.endsWith('@firstamerican.com'));
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [userContext, setUserContext] = useState<UserContext>({
    address: '',
    monthly_budget: '',
    credit_score: '',
    savings: '',
  });
  const [jobId, setJobId] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hi! I'm your property risk advisor. Ask me anything about this document's analysis." }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (initialFile && initialResult) {
      setPdfFile(initialFile);
      setPdfUrl(URL.createObjectURL(initialFile));
      setResult(initialResult);
      setUserContext(prev => ({ ...prev, address: initialAddress || '' }));
      setStep('results');
    }
  }, [initialFile, initialResult, initialAddress]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [pdfUrl]);

  // ── File handling ──────────────────────────────────────────────────────────

  const processFile = useCallback(async (file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file.');
      return;
    }
    setPdfFile(file);
    const url = URL.createObjectURL(file);
    setPdfUrl(url);
    setExtractError(null);
    setExtracting(true);

    try {
      const form = new FormData();
      form.append('document', file);
      const res = await fetch(`${API}/extract`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Extract failed: ${res.statusText}`);
      const data = await res.json();
      setUserContext({
        address: data.address ?? '',
        monthly_budget: data.monthly_budget != null ? String(data.monthly_budget) : '',
        credit_score: data.credit_score != null ? String(data.credit_score) : '',
        savings: data.savings != null ? String(data.savings) : '',
      });
    } catch (e: unknown) {
      setExtractError(e instanceof Error ? e.message : 'Could not extract fields from document.');
    } finally {
      setExtracting(false);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // ── Analyze ────────────────────────────────────────────────────────────────

  const startAnalysis = async () => {
    if (!pdfFile || !userContext.address.trim()) return;
    setAnalysisError(null);
    setStep('analyzing');

    try {
      const ctx = {
        address: userContext.address,
        monthly_budget: userContext.monthly_budget ? Number(userContext.monthly_budget) : null,
        credit_score: userContext.credit_score ? Number(userContext.credit_score) : null,
        savings: userContext.savings ? Number(userContext.savings) : null,
      };

      const form = new FormData();
      form.append('document', pdfFile);
      form.append('user_context', JSON.stringify(ctx));

      const res = await fetch(`${API}/analyze`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Analysis failed: ${res.statusText}`);
      const { job_id } = await res.json();
      setJobId(job_id);

      pollRef.current = setInterval(async () => {
        const statusRes = await fetch(`${API}/status/${job_id}`);
        const statusData = await statusRes.json();

        if (statusData.status === 'complete') {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setResult(statusData as AnalysisResult);
          setStep('results');
        } else if (statusData.status === 'error') {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setAnalysisError(statusData.message ?? 'Analysis failed.');
          setStep('upload');
        }
      }, 2000);
    } catch (e: unknown) {
      setAnalysisError(e instanceof Error ? e.message : 'Analysis request failed.');
      setStep('upload');
    }
  };

  // ── Chat ───────────────────────────────────────────────────────────────────

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !jobId || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setChatLoading(true);

    const history = chatMessages
      .filter(m => m.role !== 'assistant' || chatMessages.indexOf(m) > 0)
      .map(m => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId, message: userMsg, history }),
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
    } catch {
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const resetAll = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    if (pollRef.current) clearInterval(pollRef.current);
    setPdfFile(null);
    setPdfUrl(null);
    setUserContext({ address: '', monthly_budget: '', credit_score: '', savings: '' });
    setJobId(null);
    setResult(null);
    setAnalysisError(null);
    setChatMessages([{ role: 'assistant', content: "Hi! I'm your property risk advisor. Ask me anything about this document's analysis." }]);
    setChatOpen(false);
    setStep('upload');
  };

  // ─── Nav ───────────────────────────────────────────────────────────────────

  const Nav = () => (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm text-gray-900">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left">
          <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
          <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
        </button>
        <div className="hidden md:flex items-center gap-8">
          <button onClick={onBack} className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors">Home</button>
          <button 
            onClick={onNavigateToFaster}
            disabled={!isFirstAm}
            className={`font-semibold text-sm flex items-center gap-2 transition-colors ${isFirstAm ? 'text-gray-600 hover:text-[#004B87]' : 'text-gray-300 cursor-not-allowed'}`}
          >
            <Zap size={16} fill={!isFirstAm ? "#D1D5DB" : "currentColor"} /> Faster
          </button>
          <button className="text-[#0066CC] font-bold flex items-center gap-2 transition-colors relative">
            <Search size={16} /> Analyzer
            <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0066CC]"></div>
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
  );

  // ─── Step: Upload ──────────────────────────────────────────────────────────

  if (step === 'upload') {
    return (
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
        <Nav />

        <div className="max-w-5xl mx-auto px-6 py-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl font-bold text-[#004B87] mb-3">Property Risk Analyzer</h1>
            <p className="text-lg text-gray-500 max-w-xl mx-auto">
              Upload a property document to receive an AI-powered risk assessment, title analysis, and personalized recommendations.
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-8 items-start">
            {/* Left: Drop zone + PDF preview */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileInput}
              />

              {!pdfFile ? (
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-16 flex flex-col items-center justify-center cursor-pointer transition-all
                    ${dragOver ? 'border-[#004B87] bg-blue-50' : 'border-gray-200 bg-white hover:border-[#004B87] hover:bg-blue-50'}`}
                >
                  <div className="w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
                    <Upload size={36} className="text-[#004B87]" />
                  </div>
                  <p className="text-lg font-bold text-[#004B87] mb-2">Drop your PDF here</p>
                  <p className="text-sm text-gray-400">or click to browse files</p>
                  <p className="text-xs text-gray-300 mt-4 uppercase tracking-wider">Property documents, title reports, inspection reports</p>
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden border-2 border-gray-200 bg-white shadow-sm">
                  <div className="bg-gray-800 text-white px-4 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-widest">
                    <div className="flex items-center gap-2">
                      <FileText size={14} className="text-blue-400" />
                      <span className="truncate max-w-xs">{pdfFile.name}</span>
                    </div>
                    <button onClick={resetAll} className="opacity-60 hover:opacity-100 transition-opacity">
                      <X size={16} />
                    </button>
                  </div>
                  <iframe src={pdfUrl!} className="w-full h-80 border-none" title="Document Preview" />
                </div>
              )}

              {extractError && (
                <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  <span>{extractError} — you can fill in the fields manually below.</span>
                </div>
              )}
            </motion.div>

            {/* Right: User context form */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#004B87] mb-1">Your Profile</h2>
                {extracting ? (
                  <div className="flex items-center gap-2 text-sm text-blue-600">
                    <Loader2 size={14} className="animate-spin" />
                    Extracting fields from document…
                  </div>
                ) : pdfFile ? (
                  <p className="text-sm text-green-600 font-medium flex items-center gap-1">
                    <CheckCircle2 size={14} /> Fields extracted — review and confirm
                  </p>
                ) : (
                  <p className="text-sm text-gray-400">Upload a PDF to auto-fill, or enter manually.</p>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                    <MapPin size={10} className="inline mr-1" />Property Address *
                  </label>
                  <input
                    type="text"
                    value={userContext.address}
                    onChange={e => setUserContext(p => ({ ...p, address: e.target.value }))}
                    placeholder="123 Main St, Irvine, CA 92618"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                      <DollarSign size={10} className="inline mr-1" />Monthly Budget
                    </label>
                    <input
                      type="number"
                      value={userContext.monthly_budget}
                      onChange={e => setUserContext(p => ({ ...p, monthly_budget: e.target.value }))}
                      placeholder="3500"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] transition"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                      <CreditCard size={10} className="inline mr-1" />Credit Score
                    </label>
                    <input
                      type="number"
                      value={userContext.credit_score}
                      onChange={e => setUserContext(p => ({ ...p, credit_score: e.target.value }))}
                      placeholder="720"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                    <PiggyBank size={10} className="inline mr-1" />Savings / Down Payment
                  </label>
                  <input
                    type="number"
                    value={userContext.savings}
                    onChange={e => setUserContext(p => ({ ...p, savings: e.target.value }))}
                    placeholder="80000"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] transition"
                  />
                </div>
              </div>

              {analysisError && (
                <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <XCircle size={14} className="flex-shrink-0" />
                  <span>{analysisError}</span>
                </div>
              )}

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={startAnalysis}
                disabled={!pdfFile || !userContext.address.trim() || extracting}
                className="w-full bg-[#004B87] hover:bg-[#003666] disabled:opacity-40 disabled:cursor-not-allowed text-white py-4 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 transition-all"
              >
                <Zap size={18} fill="currentColor" />
                Analyze Document
              </motion.button>

              <p className="text-[10px] text-gray-300 text-center uppercase tracking-widest">
                Analysis typically takes 10–20 seconds
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Step: Analyzing ───────────────────────────────────────────────────────

  if (step === 'analyzing') {
    return (
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
        <Nav />
        <div className="flex flex-col items-center justify-center min-h-[80vh] gap-10 px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-8 max-w-md text-center"
          >
            {/* Animated rings */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="absolute rounded-full border-2 border-[#004B87]/30"
                  style={{ width: 56 + i * 28, height: 56 + i * 28 }}
                  animate={{ scale: [1, 1.1, 1], opacity: [0.6, 0.2, 0.6] }}
                  transition={{ duration: 2, delay: i * 0.4, repeat: Infinity }}
                />
              ))}
              <div className="w-14 h-14 bg-[#004B87] rounded-2xl flex items-center justify-center">
                <Zap size={28} className="text-white" fill="white" />
              </div>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-[#004B87] mb-3">Analyzing Document</h2>
              <p className="text-gray-500 text-base leading-relaxed">
                Our AI is reviewing title records, structural data, financial factors, and environmental risks for:
              </p>
              <p className="text-sm font-bold text-[#004B87] mt-3 px-4 py-2 bg-blue-50 rounded-xl border border-blue-100">
                {userContext.address}
              </p>
            </div>

            {/* Steps ticker */}
            <div className="w-full space-y-2">
              {[
                'Extracting document text',
                'Querying knowledge base',
                'Scoring title, structural, financial & environmental',
                'Generating remediation recommendations',
              ].map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.5 }}
                  className="flex items-center gap-3 text-sm text-gray-600"
                >
                  <Loader2 size={14} className="animate-spin text-[#004B87] flex-shrink-0" />
                  <span>{s}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // ─── Step: Results ─────────────────────────────────────────────────────────

  const res = result!;
  const hasRisks = res.flagged_comments.length > 0;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <Nav />

      {/* Safety banner */}
      <AnimatePresence>
        {res.is_fake_listing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="bg-red-600 text-white px-6 py-4"
          >
            <div className="max-w-7xl mx-auto flex items-center gap-3">
              <ShieldAlert size={24} className="flex-shrink-0 animate-pulse" />
              <div>
                <p className="font-bold uppercase tracking-wide text-sm">Fraud Warning Detected</p>
                <p className="text-red-100 text-sm mt-0.5">{res.safety_warning}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[#004B87]">Analysis Report</h1>
            <p className="text-sm text-gray-400 flex items-center gap-1.5 mt-1">
              <MapPin size={13} />{userContext.address}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setChatOpen(o => !o)}
              className="flex items-center gap-2 px-4 py-2 bg-[#004B87] text-white rounded-xl text-sm font-bold hover:bg-[#003666] transition-all shadow-md"
            >
              <MessageCircle size={16} />
              Ask AI Advisor
            </button>
            <button
              onClick={resetAll}
              className="flex items-center gap-2 px-4 py-2 border-2 border-gray-200 text-gray-600 rounded-xl text-sm font-bold hover:border-[#004B87] hover:text-[#004B87] transition-all"
            >
              <RefreshCw size={14} />
              New Analysis
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── LEFT COLUMN ── */}
          <div className="space-y-6">
            {/* Score card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border-2 p-6 ${scoreBg(res.score)} flex flex-col items-center gap-4`}
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Overall AI Score</p>
              <ScoreGauge score={res.score} />
              {res.flagged_comments.length === 0 ? (
                <div className="flex items-center gap-2 text-green-700 text-sm font-semibold">
                  <ShieldCheck size={16} /> No issues flagged
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: scoreColor(res.score) }}>
                  <AlertCircle size={16} />
                  {res.flagged_comments.length} issue{res.flagged_comments.length !== 1 ? 's' : ''} flagged
                </div>
              )}
            </motion.div>

            {/* Score breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4 shadow-sm"
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Score Breakdown</p>
              <DomainBar label="Title" score={res.score_breakdown.title} />
              <DomainBar label="Structural" score={res.score_breakdown.structural} />
              <DomainBar label="Financial" score={res.score_breakdown.financial} />
              <DomainBar label="Environmental" score={res.score_breakdown.environmental} />
            </motion.div>

            {/* Domain weights legend */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Weight Formula</p>
              <div className="space-y-2 text-xs text-gray-500 font-medium">
                <div className="flex justify-between"><span>Title</span><span className="font-bold text-gray-700">40%</span></div>
                <div className="flex justify-between"><span>Structural</span><span className="font-bold text-gray-700">30%</span></div>
                <div className="flex justify-between"><span>Financial</span><span className="font-bold text-gray-700">20%</span></div>
                <div className="flex justify-between"><span>Environmental</span><span className="font-bold text-gray-700">10%</span></div>
              </div>
            </motion.div>
          </div>

          {/* ── CENTER COLUMN ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-3">
                <Info size={16} className="text-[#004B87]" />
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">AI Summary</p>
              </div>
              <p className="text-gray-700 leading-relaxed">{res.summary}</p>
            </motion.div>

            {/* Risks */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-amber-500" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Identified Risks
                  </p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${hasRisks ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                  {res.flagged_comments.length} found
                </span>
              </div>

              {hasRisks ? (
                <div className="space-y-3">
                  {res.flagged_comments.map((c, i) => (
                    <RiskCard key={c.id} comment={c} index={i} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center py-8 text-center">
                  <ShieldCheck size={40} className="text-green-400 mb-3" />
                  <p className="text-sm font-semibold text-green-700">No risks identified</p>
                  <p className="text-xs text-gray-400 mt-1">This document passed all knowledge base checks.</p>
                </div>
              )}
            </motion.div>

            {/* Remediation */}
            {hasRisks && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="rounded-2xl border border-blue-200 bg-blue-50 p-6 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-4">
                  <ChevronRight size={16} className="text-[#004B87]" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#004B87]">
                    Remediation Action Plan
                  </p>
                </div>
                <ol className="space-y-3">
                  {res.flagged_comments.map((c, i) => (
                    <li key={c.id} className="flex gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004B87] text-white text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#004B87] uppercase tracking-wide mb-0.5">{c.domain}</p>
                        <p className="text-sm text-blue-800 leading-relaxed">{c.next_steps}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* ── Chat Panel ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className="fixed top-20 right-0 bottom-0 w-96 bg-white border-l border-gray-200 shadow-2xl flex flex-col z-50"
          >
            <div className="bg-[#004B87] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle size={18} />
                <h3 className="font-bold text-sm tracking-wide uppercase">AI Property Advisor</h3>
              </div>
              <button onClick={() => setChatOpen(false)} className="opacity-60 hover:opacity-100 transition-opacity">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm
                      ${msg.role === 'user'
                        ? 'bg-[#004B87] text-white'
                        : 'bg-white text-gray-800 border border-gray-100'
                      }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl shadow-sm flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin text-[#004B87]" />
                    <span className="text-sm text-gray-400">Thinking…</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={sendChat} className="p-4 bg-white border-t border-gray-100 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Ask about this property…"
                className="flex-1 px-4 py-2.5 bg-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#004B87] transition"
                disabled={chatLoading}
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="bg-[#004B87] hover:bg-[#003666] disabled:opacity-40 text-white p-2.5 rounded-xl transition-all"
              >
                <Send size={17} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating chat toggle (when panel is closed) */}
      {!chatOpen && (
        <motion.button
          onClick={() => setChatOpen(true)}
          whileHover={{ scale: 1.1 }}
          className="fixed bottom-6 right-6 w-16 h-16 bg-[#004B87] text-white rounded-full shadow-2xl flex items-center justify-center z-50 border-4 border-white"
        >
          <MessageCircle size={24} />
        </motion.button>
      )}
    </div>
  );
}
