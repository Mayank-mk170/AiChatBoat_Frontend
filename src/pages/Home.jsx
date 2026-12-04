
import { Link } from "react-router-dom";
import {
  Bot, MessageSquare, Zap, ShieldCheck,
  ArrowRight, Sparkles, Code2, Brain
} from "lucide-react";

const features = [
  {
    icon: <Brain />,
    title: "Smart AI Conversations",
    description: "Get intelligent answers, explanations and ideas through AI-powered conversations."
  },
  {
    icon: <Zap />,
    title: "Lightning Fast Responses",
    description: "Experience fast AI responses powered by Groq technology."
  },
  {
    icon: <MessageSquare />,
    title: "Conversation History",
    description: "Continue previous conversations whenever you want."
  },
  {
    icon: <Code2 />,
    title: "Coding Assistant",
    description: "Understand programming concepts, debug code and learn new technologies."
  },
  {
    icon: <ShieldCheck />,
    title: "Secure Authentication",
    description: "Your account and conversations are protected by authentication."
  },
  {
    icon: <Sparkles />,
    title: "Streaming Responses",
    description: "Watch AI responses appear progressively as they are generated."
  }
];

export default function Home() {
  return (
    <div className="home-page">

      <section className="hero">
        <div className="hero-glow"></div>

        <div className="hero-content">
          <div className="announcement">
            <Sparkles size={15} />
            Your intelligent AI companion
          </div>

          <h1>
            Think smarter.
            <br />
            Create faster.
            <br />
            <span className="gradient-text">Explore with AI.</span>
          </h1>

          <p>
            Meet your personal AI assistant. Ask questions,
            explore ideas, write code and unlock new possibilities
            through intelligent conversations.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="btn-primary btn-large">
              Start Chatting <ArrowRight size={18} />
            </Link>

            <a href="#features" className="btn-secondary btn-large">
              Explore Features
            </a>
          </div>

          <div className="hero-note">
            <ShieldCheck size={16} />
            Secure account · AI-powered conversations
          </div>
        </div>

        <div className="hero-visual">
          <div className="ai-orb">
            <div className="orb-ring ring-one"></div>
            <div className="orb-ring ring-two"></div>
            <div className="orb-core">
              <Bot size={65} />
            </div>
          </div>

          <div className="floating-card card-top">
            <Sparkles size={17} />
            Intelligent responses
          </div>

          <div className="floating-card card-bottom">
            <Zap size={17} />
            Powered by Groq AI
          </div>
        </div>
      </section>

      <section className="features section" id="features">
        <div className="section-heading">
          <span className="eyebrow">WHAT WE OFFER</span>
          <h2>Everything you need to work smarter</h2>
          <p>Powerful AI capabilities designed for everyday productivity.</p>
        </div>

        <div className="feature-grid">
          {features.map((feature, index) => (
            <div className="feature-card" key={index}>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-section section" id="about">
        <div className="about-content">
          <span className="eyebrow">YOUR AI WORKSPACE</span>
          <h2>One assistant. Endless possibilities.</h2>
          <p>
            From learning new skills to solving complex problems,
            use AI as your everyday thinking partner.
          </p>
          <Link to="/register" className="btn-primary">
            Get Started <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <section className="cta-section section" id="contact">
        <Sparkles size={30} />
        <h2>Ready to experience AI differently?</h2>
        <p>Create your account and start your first conversation.</p>
        <Link to="/register" className="btn-primary btn-large">
          Create Free Account <ArrowRight size={18} />
        </Link>
      </section>

    </div>
  );
}
