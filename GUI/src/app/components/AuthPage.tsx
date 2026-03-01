import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Mail, Lock, User, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';

const eagleLogo = '/logo.png';

interface AuthPageProps {
  onBack: () => void;
  onLoginSuccess: (email: string) => void;
}

export function AuthPage({ onBack, onLoginSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const users = JSON.parse(localStorage.getItem('faster_users') || '[]');

    if (isLogin) {
      const user = users.find((u: any) => u.email === email && u.password === password);
      if (user) {
        onLoginSuccess(email);
      } else {
        setError('Invalid email or password.');
      }
    } else {
      if (users.find((u: any) => u.email === email)) {
        setError('User already exists.');
        return;
      }
      const newUsers = [...users, { email, password }];
      localStorage.setItem('faster_users', JSON.stringify(newUsers));
      setSuccess('Account created! You can now log in.');
      setIsLogin(true);
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      {/* Navigation */}
      <nav className="h-20 flex items-center px-6 justify-between bg-white border-b border-gray-100">
        <button 
          onClick={onBack}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left"
        >
          <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
          <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
        </button>
        
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#004B87] font-semibold hover:text-blue-600 transition-colors text-sm"
        >
          <ChevronLeft size={18} /> Back to Home
        </button>
      </nav>

      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100"
        >
          <div className="bg-[#004B87] p-8 text-white text-center relative overflow-hidden">
            <div className="relative z-10">
              <ShieldCheck size={48} className="mx-auto mb-4 text-blue-200 opacity-50" />
              <h2 className="text-3xl font-bold tracking-tight mb-2">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="text-blue-100/70 text-sm">
                {isLogin 
                  ? 'Access your secure title insurance workspace.' 
                  : 'Join the next generation of escrow technology.'}
              </p>
            </div>
            {/* Decorative background circle */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          </div>

          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  <AlertCircle size={14} /> {error}
                </motion.div>
              )}
              {success && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-green-50 border border-green-100 text-green-600 p-3 rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  <ShieldCheck size={14} /> {success}
                </motion.div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-[#004B87] outline-none transition-all"
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-[#004B87] outline-none transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-[#004B87] hover:bg-[#003666] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-blue-900/20 transition-all mt-4"
              >
                {isLogin ? 'Log In' : 'Sign Up'} <ArrowRight size={18} />
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-500 mb-4">
                {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
                <button 
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-[#004B87] font-bold hover:underline"
                >
                  {isLogin ? 'Sign Up' : 'Log In'}
                </button>
              </p>
              
              <div className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50">
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2 text-center">Demo Credentials</p>
                <div className="flex flex-col gap-1 text-xs text-blue-600 font-medium">
                  <p>Email: <span className="font-bold">demo@firstam.com</span></p>
                  <p>Password: <span className="font-bold">irvinehacks2026</span></p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <footer className="py-8 text-center text-gray-400 text-xs uppercase tracking-[0.2em]">
        © {new Date().getFullYear()} First American Faster — Secure Portal
      </footer>
    </div>
  );
}
