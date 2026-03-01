import { motion } from 'motion/react';
import { ChevronLeft, Github, Linkedin, Mail, Zap, Search } from 'lucide-react';
import ivanImg from '../../assets/linkedinpfp.jpeg';
import miaImg from '../../assets/1696962004550.jpg';
import ericImg from '../../assets/640719829_954974600324827_2654651585826785005_n.jpg';
import understandingTitleImg from '../../assets/Understanding-Title-Insurance-389x358-1.jpg';


const eagleLogo = '/logo.png';

interface TeamMember {
  name: string;
  role: string;
  description: string;
  image: string;
  linkedin?: string;
  github?: string;
  email?: string;
}

// EDIT THIS DATA TO CHANGE TEAM MEMBER INFORMATION
const teamMembers: TeamMember[] = [
  {
    name: 'Mia Desiree Aburto',
    role: 'Software Engineer',
    description: "Hi! I'm a third year UCI student, write my interstests",
    image: miaImg,
    linkedin: 'https://linkedin.com/in/mia-desiree-aburto', // ADD LINK HERE
    github: 'https://github.com/maburto19',
    email: 'maburto@uci.edu'
  },
  {
    name: 'Eric Estrada',
    role: 'Informatics',
    description: '[ADD].',
    image: ericImg,
    linkedin: '#',
    github: '#',
    email: '#'
  },
  {
    name: 'Ivan Gonzalez',
    role: 'Informatics',
    description: '[ADD].',
    image: ivanImg,
    linkedin: '#',
    github: '#',
    email: '#'
  },
  {
    name: 'Kanec Olivares',
    role: 'Computer Science',
    description: '[ADD].',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
    linkedin: '#',
    github: '#',
    email: '#'
  }
];

interface AboutUsPageProps {
  onBack: () => void;
  onNavigateToFaster?: () => void;
  onNavigateToAnalyzer?: () => void;
  onNavigateHomeSection?: (sectionId: string) => void;
  onNavigateToAuth?: () => void;
  onLogout?: () => void;
  userEmail?: string | null;
}

export function AboutUsPage({ onBack, onNavigateToFaster, onNavigateToAnalyzer, onNavigateHomeSection, onNavigateToAuth, onLogout, userEmail }: AboutUsPageProps) {
  const isFirstAm = userEmail && (userEmail.endsWith('@firstam.com') || userEmail.endsWith('@firstamerican.com'));

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Navigation - Aligned with HomePage */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button 
            onClick={onBack}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer text-left"
          >
            <img src={eagleLogo} alt="Logo" className="h-12 w-auto" />
            <span className="text-2xl font-bold text-[#004B87] tracking-tight">FASTER</span>
          </button>
          
          <div className="hidden md:flex items-center gap-8">
            <button
              onClick={() => onNavigateHomeSection?.('solutions')}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              Solutions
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
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              Analyzer
            </button>
            <button
              onClick={() => onNavigateHomeSection?.('mission')}
              className="text-gray-600 font-semibold text-sm hover:text-[#004B87] transition-colors"
            >
              Mission
            </button>
            <button
              className="text-[#0066CC] font-semibold text-sm hover:text-[#004B87] transition-colors relative"
            >
              About Us
              <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0066CC]"></div>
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
      <section className="py-20 bg-gradient-to-b from-blue-50 to-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="text-left"
            >

            </motion.div>

          </div>
        </div>
      </section>

      {/* Team Gallery */}
      <section className="py-24 bg-white border-t border-gray-50">
        <div className="max-w-7xl mx-auto px-6 text-center mb-16">
          <h2 className="text-3xl font-bold text-[#004B87]">The Development Team</h2>
        </div>
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12">
            {teamMembers.map((member, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group"
              >
                <div className="relative mb-6 aspect-[4/5] overflow-hidden rounded-2xl shadow-lg border-4 border-white transition-all group-hover:shadow-2xl group-hover:scale-[1.02]">
                  <img 
                    src={member.image} 
                    alt={member.name} 
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#004B87]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
                
                <h3 className="text-2xl font-bold text-[#004B87] mb-1">{member.name}</h3>
                <p className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-4">{member.role}</p>
                <p className="text-gray-600 leading-relaxed mb-6">
                  {member.description}
                </p>
                
                <div className="flex items-center gap-4 text-gray-400">
                  {member.linkedin && (
                    <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">
                      <Linkedin size={18} />
                    </a>
                  )}
                  {member.github && (
                    <a href={member.github} target="_blank" rel="noopener noreferrer" className="hover:text-gray-900 transition-colors">
                      <Github size={18} />
                    </a>
                  )}
                  {member.email && (
                    <a href={member.email} className="hover:text-[#004B87] transition-colors">
                      <Mail size={18} />
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#002B4D] text-white py-12">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <img src={eagleLogo} alt="Logo" className="h-8 brightness-0 invert" />
            <span className="text-xl font-bold tracking-tight text-white">FASTER</span>
          </div>
          <p className="text-blue-100/50 text-sm italic font-serif">
            Built with passion at Irvine Hacks 2026.
          </p>
        </div>
      </footer>
    </div>
  );
}
