import { motion } from 'motion/react';
import { useEffect } from 'react';
import { 
  ChevronRight, 
  Shield, 
  Building2, 
  FileCheck, 
  Search, 
  Globe, 
  Users,
  Zap,
  CheckCircle2,
  Rocket,
  Brain,
  MessageSquare,
  FileSearch,
  MousePointer2,
  Clock,
  ArrowRight
} from 'lucide-react';
import understandingTitleImg from '../../assets/Title-Ins-Crop-656x418.jpg';
const eagleLogo = '/logo.png';

interface HomePageProps {
  onNavigateToFaster: () => void;
  onNavigateToAnalyzer?: () => void;
  onNavigateToAboutUs?: () => void;
  onNavigateToAuth?: () => void;
  onLogout?: () => void;
  userEmail?: string | null;
  scrollToSection?: string | null;
}

export function HomePage({ onNavigateToFaster, onNavigateToAnalyzer, onNavigateToAboutUs, onNavigateToAuth, onLogout, userEmail, scrollToSection }: HomePageProps) {
  const isFirstAm = userEmail && (userEmail.endsWith('@firstam.com') || userEmail.endsWith('@firstamerican.com'));

  useEffect(() => {
    if (scrollToSection) {
      const element = document.getElementById(scrollToSection);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [scrollToSection]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button 
            onClick={scrollToTop}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left"
          >
            <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
            <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTer</span>
          </button>
          
          <div className="hidden md:flex items-center gap-8">
            <button
              onClick={scrollToTop}
              className="text-[#0066CC] font-semibold text-sm flex items-center gap-2 transition-colors relative"
            >
              Home
              <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0066CC]"></div>
            </button>
            <div className="relative group/tooltip">
              <button
                onClick={onNavigateToFaster}
                disabled={!isFirstAm}
                className={`font-semibold text-sm flex items-center gap-2 transition-colors ${isFirstAm ? 'text-gray-600 hover:text-[#004B87]' : 'text-gray-300 cursor-not-allowed'}`}
              >
                <Zap size={16} fill={!isFirstAm ? "#D1D5DB" : "currentColor"} />
                Faster
              </button>
              {!isFirstAm && (
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-48 p-2 bg-gray-800 text-white text-[10px] rounded-lg opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none text-center shadow-xl z-[60]">
                  Access restricted to First American employees (@firstam.com)
                </div>
              )}
            </div>
            <button
              onClick={onNavigateToAnalyzer}
              className="text-gray-600 font-semibold text-sm flex items-center gap-2 hover:text-[#004B87] transition-colors"
            >
              <Search size={16} />
              Analyzer
            </button>
            <button
              onClick={() => document.getElementById('mission')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              Mission
            </button>
            <button
              onClick={onNavigateToAboutUs}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              About Us
            </button>
          </div>

          <div className="flex items-center gap-4">
            {userEmail ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={onLogout}
                  className="px-5 py-2 text-[#004B87] font-semibold text-sm border-2 border-[#004B87] rounded-full hover:bg-blue-50 transition-all"
                >
                  Log Out
                </button>
                <div 
                  title={userEmail}
                  className="w-10 h-10 rounded-full bg-[#004B87] text-white flex items-center justify-center font-bold text-sm shadow-lg border-2 border-white"
                >
                  {userEmail[0].toUpperCase()}
                </div>
              </div>
            ) : (
              <>
                <button 
                  onClick={onNavigateToAuth}
                  className="hidden lg:block px-5 py-2 text-[#004B87] font-semibold text-sm border-2 border-[#004B87] rounded-full hover:bg-blue-50 transition-all"
                >
                  Log In
                </button>
                <button 
                  onClick={onNavigateToAuth}
                  className="px-6 py-2 bg-[#004B87] text-white font-semibold text-sm rounded-full hover:bg-[#003666] shadow-lg shadow-blue-900/20 transition-all"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden bg-gradient-to-b from-blue-50 to-white">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-[#004B87] text-sm font-bold mb-6 uppercase tracking-wider">
              <Zap size={14} fill="currentColor" />
              Powered by Faster Technology
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold text-[#004B87] leading-[1.1] mb-8">
              The Future of <br />
              <span className="text-blue-600 font-serif italic">Title & Escrow</span>
            </h1>
            <p className="text-xl text-gray-600 mb-10 leading-relaxed max-w-xl">
              FASTer delivers a safe, intuitive, and AI-accelerated user experience designed specifically for the complexities of modern real estate transactions.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative group/btn-tooltip">
                <button
                  onClick={onNavigateToFaster}
                  disabled={!isFirstAm}
                  className={`px-8 py-4 font-bold rounded-lg text-lg flex items-center justify-center gap-2 transition-all shadow-xl ${isFirstAm ? 'bg-[#004B87] text-white hover:bg-[#003666] shadow-blue-900/20' : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'}`}
                >
                  Launch Workspace <ChevronRight size={20} />
                </button>
                {!isFirstAm && (
                  <div className="absolute top-full mt-3 left-1/2 -translate-x-1/2 w-64 p-3 bg-gray-800 text-white text-xs rounded-xl opacity-0 group-hover/btn-tooltip:opacity-100 transition-opacity pointer-events-none text-center shadow-2xl z-[60]">
                    Access restricted to First American employees (@firstam.com)
                  </div>
                )}
              </div>
              <button
                onClick={onNavigateToAnalyzer}
                className="px-8 py-4 bg-white text-[#004B87] font-bold rounded-lg text-lg border-2 border-[#004B87] hover:bg-blue-50 flex items-center justify-center gap-2 transition-all"
              >
                <Search size={20} /> Analyze Property
              </button>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="aspect-square bg-[#004B87] rounded-3xl overflow-hidden shadow-2xl rotate-3 relative z-10">
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1000')] bg-cover bg-center opacity-60"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-[#004B87]/80 to-transparent"></div>
              <div className="absolute bottom-8 left-8 text-white">
                <p className="text-4xl font-bold mb-2">10X</p>
                <p className="text-blue-100 font-medium uppercase tracking-widest text-sm">Productivity Boost</p>
              </div>
            </div>
            <div className="absolute -bottom-6 -right-6 w-64 h-64 bg-blue-100 rounded-3xl -rotate-6 -z-0"></div>
          </motion.div>
        </div>
      </section>

      {/* Our Mission Section */}
      <section id="mission" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-4xl font-bold text-[#004B87] mb-8">Our Mission</h2>
              <p className="text-xl text-gray-600 leading-relaxed mb-6">
                Our mission is to eliminate the friction caused by legacy internal software. We believe that no one should have to waste time navigating clunky, outdated interfaces or doing repetitive manual busywork.
              </p>
              <p className="text-xl text-gray-600 leading-relaxed">
                Technology should empower employees to do their best work. We are dedicated to building fast, intelligent, and highly usable systems that reduce errors and give technical professionals their time back.
              </p>
            </motion.div>
            <div className="grid grid-cols-2 gap-6">
              {[
                { icon: <Clock className="text-blue-600" />, title: "Time Recovery", desc: "Automating repetitive manual tasks." },
                { icon: <Shield className="text-green-600" />, title: "Error Reduction", desc: "Intelligent validation layers." },
                { icon: <Users className="text-purple-600" />, title: "Empowerment", desc: "Focus on high-value human work." },
                { icon: <Zap className="text-amber-600" />, title: "Velocity", desc: "Faster closings for every client." }
              ].map((item, i) => (
                <div key={i} className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="mb-4">{item.icon}</div>
                  <h4 className="font-bold text-[#004B87] mb-2">{item.title}</h4>
                  <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What We Do Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-[#004B87] mb-6">What We Do</h2>
          <p className="text-xl text-gray-600 mb-16 max-w-3xl mx-auto">
            FASTer completely refactors the traditional software experience by pairing modern UX standards with powerful multi-agent AI architecture.
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { 
                icon: <MousePointer2 size={28} />, 
                title: 'Modernized Interface', 
                desc: 'We replaced screen-length, bulleted menus with an intuitive, streamlined header navigation, drastically reducing cognitive load.' 
              },
              { 
                icon: <Brain size={28} />, 
                title: 'Intent-Driven Orchestration', 
                desc: 'Our Orchestration Agent allows you to simply type what you want to do. The AI detects your intent and navigates you straight to the action.' 
              },
              { 
                icon: <FileSearch size={28} />, 
                title: 'Automated Document Parsing', 
                desc: 'Our Parsing Agent cross-validates POA documents against Deeds, completely eliminating manual parsing and validation.' 
              },
              { 
                icon: <MessageSquare size={28} />, 
                title: 'Conversational Risk Analysis', 
                desc: 'Chat directly with our Risk Analysis Agent to ask specific questions and instantly receive an actionable risk score.' 
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -10 }}
                className="bg-white p-8 rounded-2xl border border-gray-200 transition-all shadow-sm hover:shadow-xl text-left"
              >
                <div className="text-blue-600 mb-6 bg-blue-50 w-14 h-14 rounded-xl flex items-center justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-bold text-[#004B87] mb-4 h-14 flex items-center">{feature.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative">
            <img 
              src={understandingTitleImg} 
              alt="The FASTer Team" 
              className="rounded-3xl shadow-2xl grayscale hover:grayscale-0 transition-all duration-700"
            />
            <div className="absolute -bottom-6 -left-6 bg-[#004B87] text-white p-8 rounded-2xl hidden md:block max-w-xs shadow-xl">
              <Rocket size={32} className="mb-4 text-blue-300" />
              <p className="font-bold text-lg leading-tight">Built in one weekend at Irvine Hacks 2026.</p>
            </div>
          </div>
          <div>
            <h2 className="text-4xl font-bold text-[#004B87] mb-4">About FASTer</h2>
            <button 
              onClick={onNavigateToAboutUs}
              className="text-xl font-bold text-blue-600 mb-6 flex items-center gap-2 hover:underline group"
            >
              Learn More About Us <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <div className="space-y-6 text-gray-600 text-lg leading-relaxed">
              <p>
                FASTer was born out of an ambitious hackathon project aimed at solving a very real problem: the convoluted and high-stakes nature of real estate title insurance.
              </p>
              <p>
                We looked at First American's existing FAST internal tool and saw an opportunity for a massive quality-of-life upgrade for Escrow Agents. Despite starting with zero background in the title insurance domain, our team dove headfirst into the intricacies of real estate transactions.
              </p>
              <p>
                By collaborating with industry professionals and leveraging cutting-edge AI, we architected a modern proof-of-concept in just one weekend.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#002B4D] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-8">
              <img src={eagleLogo} alt="Logo" className="h-10 brightness-0 invert" />
              <span className="text-2xl font-bold tracking-tight text-white">FASTER</span>
            </div>
            <p className="text-blue-100/70 max-w-md leading-relaxed mb-8">
              A leader in title insurance and settlement services, FASTER provides the technological edge needed in today's real estate market.
            </p>
          </div>
          <div>
            <h5 className="font-bold text-lg mb-6 uppercase tracking-widest text-xs text-blue-300">Technology</h5>
            <ul className="space-y-4 text-sm text-blue-100/50 text-white">
              <li><button onClick={onNavigateToFaster} className="hover:text-white transition-colors">Workspace</button></li>
              <li><button onClick={onNavigateToAnalyzer} className="hover:text-white transition-colors">Analyzer</button></li>
              <li><a href="#" className="hover:text-white transition-colors cursor-not-allowed">API Docs</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-lg mb-6 uppercase tracking-widest text-xs text-blue-300">Project</h5>
            <ul className="space-y-4 text-sm text-blue-100/50 text-white">
              <li><button onClick={() => document.getElementById('mission')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white transition-colors">Mission</button></li>
              <li><button onClick={onNavigateToAboutUs} className="hover:text-white transition-colors">About Us</button></li>
              <li><a href="https://github.com" className="hover:text-white transition-colors">Source Code</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-16 mt-16 border-t border-white/10 text-center text-blue-100/30 text-xs">
          <p>© {new Date().getFullYear()} First American Faster — Irvine Hacks 2026. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
