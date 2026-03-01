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
  Zap
} from 'lucide-react';
import eagleLogo from 'figma:asset/dcb628701dcf35b1bee40f33124215e7487dba09.png';

interface HomePageProps {
  onNavigateToFaster: () => void;
  scrollToSection?: string | null;
}

export function HomePage({ onNavigateToFaster, scrollToSection }: HomePageProps) {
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

  const scrollToSectionId = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Navigation (Global Design) */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button 
            onClick={scrollToTop}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left"
          >
            <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
            <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
          </button>
          
          <div className="hidden md:flex items-center gap-8 font-sans">
            <button 
              onClick={scrollToTop}
              className="text-[#0066CC] font-semibold text-sm flex items-center gap-2 transition-colors relative"
            >
              Home
              <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0066CC]"></div>
            </button>
            <button 
              onClick={onNavigateToFaster}
              className="text-gray-600 font-semibold text-sm flex items-center gap-2 hover:text-[#004B87] transition-colors"
            >
              <Zap size={16} fill="currentColor" />
              Faster
            </button>
            <button 
              onClick={() => scrollToSectionId('mission')}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              Mission
            </button>
            <button 
              onClick={() => scrollToSectionId('about')}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              About Us
            </button>
          </div>

          <div className="flex items-center gap-4 font-sans">
            <button className="hidden lg:block px-5 py-2 text-[#004B87] font-semibold text-sm border-2 border-[#004B87] rounded-full hover:bg-blue-50 transition-all">
              Log In
            </button>
            <button 
              onClick={onNavigateToFaster}
              className="px-6 py-2 bg-[#004B87] text-white font-semibold text-sm rounded-full hover:bg-[#003666] shadow-lg shadow-blue-900/20 transition-all"
            >
              Get Started
            </button>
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-[#004B87] text-sm font-bold mb-6">
              <Zap size={14} fill="currentColor" />
              POWERED BY FASTER TECHNOLOGY
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold text-[#004B87] leading-[1.1] mb-8">
              The Future of <br />
              <span className="text-blue-600">Title & Escrow</span>
            </h1>
            <p className="text-xl text-gray-600 mb-10 leading-relaxed max-w-xl font-sans">
              Experience unparalleled speed and security in your real estate transactions. FASTER combines industry expertise with cutting-edge automation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 font-sans">
              <button 
                onClick={onNavigateToFaster}
                className="px-8 py-4 bg-[#004B87] text-white font-bold rounded-lg text-lg hover:bg-[#003666] flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-900/20"
              >
                Launch Workspace <ChevronRight size={20} />
              </button>
              <button className="px-8 py-4 bg-white text-gray-700 font-bold rounded-lg text-lg border-2 border-gray-200 hover:border-[#004B87] hover:text-[#004B87] transition-all">
                Learn Our Process
              </button>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="aspect-square bg-blue-600 rounded-2xl overflow-hidden shadow-2xl rotate-3 relative z-10">
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1000')] bg-cover bg-center opacity-80 mix-blend-overlay"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-[#004B87]/80 to-transparent"></div>
              <div className="absolute bottom-8 left-8 text-white">
                <p className="text-4xl font-bold mb-2">99.9%</p>
                <p className="text-blue-100 font-medium uppercase tracking-widest text-sm">Accuracy Rate</p>
              </div>
            </div>
            <div className="absolute -bottom-6 -right-6 w-64 h-64 bg-blue-100 rounded-2xl -rotate-6 -z-0"></div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 border-y border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: 'Founded', value: '1889' },
            { label: 'Employees', value: '20,000+' },
            { label: 'Market Cap', value: '$7B+' },
            { label: 'Countries', value: '60+' }
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <p className="text-3xl font-bold text-[#004B87] mb-1">{stat.value}</p>
              <p className="text-sm text-gray-500 font-medium uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Services Section */}
      <section id="mission" className="py-24 bg-gray-50 font-sans">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl font-bold text-[#004B87] mb-6">Comprehensive Solutions</h2>
            <p className="text-lg text-gray-600">
              We provide the data, technology, and services that power the real estate economy, 
              ensuring every transaction is handled with precision.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Shield size={32} />, title: 'Title Insurance', desc: 'Protecting property ownership rights for homeowners and lenders with industry-leading coverage.' },
              { icon: <Building2 size={32} />, title: 'Commercial Services', desc: 'Specialized expertise for complex multi-site, multi-state commercial transactions.' },
              { icon: <FileCheck size={32} />, title: 'Automated Escrow', desc: 'Our FASTER platform streamlines closing processes with intelligent automation.' },
              { icon: <Search size={32} />, title: 'Data & Analytics', desc: 'Access to the nation’s largest property database for informed decision-making.' },
              { icon: <Globe size={32} />, title: 'International', desc: 'Global title and settlement services across North America, Europe, and Asia.' },
              { icon: <Users size={32} />, title: 'Agency Services', desc: 'Providing independent title agents with the tools and support to thrive.' }
            ].map((service, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -10 }}
                className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 hover:shadow-xl transition-all"
              >
                <div className="text-blue-600 mb-6 bg-blue-50 w-16 h-16 rounded-lg flex items-center justify-center">
                  {service.icon}
                </div>
                <h3 className="text-xl font-bold text-[#004B87] mb-4">{service.title}</h3>
                <p className="text-gray-600 leading-relaxed">{service.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-white font-sans">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <img 
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1000" 
              alt="Office" 
              className="rounded-2xl shadow-2xl"
            />
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="text-4xl font-bold text-[#004B87] mb-8">Why Choose FASTER?</h2>
            <div className="space-y-6">
              {[
                { title: 'Experience You Can Trust', text: 'Over a century of protecting property rights and facilitating successful closings.' },
                { title: 'Innovative Technology', text: 'We invest heavily in proprietary platforms like FASTER to drive efficiency.' },
                { title: 'Dedicated Support', text: 'Our experts are available around the clock to ensure your transaction stays on track.' }
              ].map((item, i) => (
                <div key={i} className="flex gap-4">
                  <div className="mt-1 flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white">
                    <CheckCircleIcon />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-[#004B87] mb-1">{item.title}</h4>
                    <p className="text-gray-600">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <button className="mt-10 px-8 py-3 bg-[#004B87] text-white font-bold rounded hover:bg-[#003666] transition-colors">
              Our Full History
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#002B4D] text-white py-20 font-sans">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-8">
              <img src={eagleLogo} alt="Logo" className="h-10 brightness-0 invert" />
              <span className="text-2xl font-bold tracking-tight">FASTER</span>
            </div>
            <p className="text-blue-100 max-w-md leading-relaxed mb-8">
              A leader in title insurance and settlement services, FASTER provides the technological edge needed in today's real estate market.
            </p>
            <div className="flex gap-4">
              {/* Social icons could go here */}
            </div>
          </div>
          <div>
            <h5 className="font-bold text-lg mb-6">Quick Links</h5>
            <ul className="space-y-4 text-blue-100/70">
              <li><a href="#" className="hover:text-white transition-colors">Title Insurance</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Escrow Services</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Commercial</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Technology</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-lg mb-6">Legal</h5>
            <ul className="space-y-4 text-blue-100/70">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Accessibility</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Fraud Alerts</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-16 mt-16 border-t border-white/10 text-center text-blue-100/40 text-sm">
          <p>© {new Date().getFullYear()} First American Faster. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}
