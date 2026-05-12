"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  Sparkles, Zap, Bot, Globe, Mail, Database, GitBranch,
  ArrowRight, Check, Star, Play, ChevronRight, Workflow,
  MessageCircle, Shield, BarChart3, Users, Puzzle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: Bot, title: "AI Agent Nodes", description: "Build intelligent workflows with Claude, GPT-4, and other AI models processing data in real-time.", color: "from-violet-500 to-purple-500" },
  { icon: Workflow, title: "Visual Workflow Builder", description: "Drag-and-drop interface to connect apps and automate complex multi-step processes.", color: "from-blue-500 to-cyan-500" },
  { icon: Zap, title: "Instant Webhooks", description: "Generate unique webhook URLs to trigger automations from any external system.", color: "from-yellow-500 to-orange-500" },
  { icon: Mail, title: "Email Automation", description: "Send AI-generated personalized emails at scale with Resend integration.", color: "from-green-500 to-emerald-500" },
  { icon: MessageCircle, title: "WhatsApp Automation", description: "Automate WhatsApp messages and create intelligent chatbots for customer engagement.", color: "from-green-400 to-teal-500" },
  { icon: Database, title: "Database Integrations", description: "Connect PostgreSQL, Supabase and run complex queries directly inside workflows.", color: "from-blue-500 to-indigo-500" },
  { icon: GitBranch, title: "Conditional Logic", description: "Build smart branching workflows with condition nodes for dynamic automation paths.", color: "from-pink-500 to-rose-500" },
  { icon: Globe, title: "HTTP Requests", description: "Connect to any REST API, GraphQL endpoint, or third-party service.", color: "from-orange-500 to-red-500" },
  { icon: BarChart3, title: "Analytics & Monitoring", description: "Track execution logs, performance metrics, and AI token usage in real time.", color: "from-purple-500 to-violet-500" },
];

const integrations = ["Google Sheets", "Gmail", "Slack", "HubSpot", "Notion", "Discord", "Stripe", "GitHub", "Airtable", "Zendesk", "Jira", "Typeform"];

const testimonials = [
  { name: "Sarah Chen", role: "CTO at TechStartup", avatar: "SC", content: "FlowMind AI cut our manual data processing time by 80%. The AI agent nodes are absolutely game-changing for our operations.", rating: 5 },
  { name: "Marcus Johnson", role: "Head of Operations", avatar: "MJ", content: "We automated our entire lead qualification pipeline in hours, not weeks. The drag-and-drop builder is incredibly intuitive.", rating: 5 },
  { name: "Priya Patel", role: "Product Manager", avatar: "PP", content: "The WhatsApp automation alone saves us 40+ hours per week. Best investment we made for our customer support.", rating: 5 },
];

const pricingPlans = [
  {
    name: "Starter", price: 29, description: "Perfect for small teams", popular: false,
    features: ["5 Active workflows", "1,000 executions/mo", "Basic AI models", "Email support", "1 team member"],
  },
  {
    name: "Pro", price: 99, description: "For growing businesses", popular: true,
    features: ["Unlimited workflows", "50,000 executions/mo", "All AI models", "Priority support", "10 team members", "Custom webhooks", "Advanced analytics"],
  },
  {
    name: "Enterprise", price: 299, description: "For large organizations", popular: false,
    features: ["Unlimited everything", "Custom execution limits", "Dedicated AI quota", "24/7 phone support", "Unlimited members", "SLA guarantee", "Custom integrations", "SSO & SAML"],
  },
];

const faqs = [
  { q: "What is FlowMind AI?", a: "FlowMind AI is an AI-powered workflow automation platform that helps businesses automate repetitive tasks, connect apps, and use AI agents in their operations." },
  { q: "Do I need coding skills?", a: "No! Our drag-and-drop visual builder lets you create complex automations without any coding. However, we also support custom code nodes for developers." },
  { q: "Which AI models are supported?", a: "We support Claude (all versions), GPT-4o, GPT-3.5, Gemini Pro, Llama, and many more through OpenRouter." },
  { q: "Can I integrate with my existing tools?", a: "Yes! FlowMind AI integrates with 50+ popular tools including Google Sheets, Slack, HubSpot, Notion, GitHub, and any REST API." },
  { q: "Is my data secure?", a: "Absolutely. We use enterprise-grade security with JWT auth, encrypted credentials, HTTPS, and comply with SOC 2 standards." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 backdrop-blur-xl bg-background/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-glow-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg gradient-text">FlowMind AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#integrations" className="hover:text-foreground transition-colors">Integrations</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login"><Button variant="ghost" size="sm">Sign In</Button></Link>
            <Link href="/signup"><Button variant="gradient" size="sm">Get Started Free</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-violet-600/20 rounded-full blur-3xl animate-blob" />
          <div className="absolute top-20 -right-40 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-3xl animate-blob animation-delay-2000" />
          <div className="absolute bottom-0 left-1/2 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-3xl animate-blob animation-delay-4000" />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-400 text-sm font-medium mb-8">
              <Sparkles className="w-4 h-4" />
              Powered by Claude 3.5 & GPT-4o
              <ChevronRight className="w-4 h-4" />
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold leading-tight mb-6"
          >
            Automate Your Business
            <span className="block gradient-text">With AI Workflows</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
          >
            Build powerful AI-driven automations in minutes. Connect apps, deploy AI agents, and streamline operations — no coding required.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
          >
            <Link href="/signup">
              <Button size="xl" variant="gradient" className="gap-2 w-full sm:w-auto shadow-glow">
                Start Building Free
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Button size="xl" variant="outline" className="gap-2 w-full sm:w-auto">
              <Play className="w-5 h-5 fill-current" />
              Watch Demo
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground"
          >
            {["No credit card required", "14-day free trial", "Cancel anytime"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                <span>{item}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="relative max-w-6xl mx-auto mt-20"
        >
          <div className="rounded-2xl border border-white/10 bg-card/50 backdrop-blur-sm shadow-2xl overflow-hidden">
            <div className="bg-card/80 px-4 py-3 border-b border-border flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/70" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                <div className="w-3 h-3 rounded-full bg-green-500/70" />
              </div>
              <div className="flex-1 text-center text-xs text-muted-foreground">flowmind.ai/dashboard</div>
            </div>
            <div className="grid grid-cols-4 gap-4 p-6 bg-gradient-to-br from-background to-card">
              {[
                { label: "Active Workflows", value: "24", change: "+3 this week", color: "text-violet-400" },
                { label: "Executions Today", value: "1,892", change: "+12%", color: "text-blue-400" },
                { label: "AI Tokens Used", value: "48.2K", change: "This month", color: "text-amber-400" },
                { label: "Success Rate", value: "98.7%", change: "+0.3%", color: "text-emerald-400" },
              ].map((stat) => (
                <div key={stat.label} className="bg-card rounded-xl p-4 border border-border">
                  <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
                  <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-emerald-500 mt-1">{stat.change}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="absolute -inset-4 bg-gradient-to-t from-background via-transparent to-transparent pointer-events-none" />
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 bg-card/30">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Everything you need to <span className="gradient-text">automate at scale</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              From simple automations to complex AI pipelines — FlowMind handles it all.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className="p-6 rounded-2xl border border-border bg-card hover:border-primary/30 transition-all duration-300 group"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-glow-sm group-hover:shadow-glow transition-shadow`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section id="integrations" className="py-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-4">
              Connect <span className="gradient-text">50+ integrations</span>
            </h2>
            <p className="text-xl text-muted-foreground mb-12">
              Seamlessly connect to all your favorite tools and APIs.
            </p>
          </motion.div>
          <div className="flex flex-wrap justify-center gap-3">
            {integrations.map((name, i) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className="px-4 py-2 rounded-full border border-border bg-card text-sm hover:border-primary/40 hover:text-primary transition-colors cursor-default"
              >
                {name}
              </motion.div>
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mt-6 inline-flex items-center gap-2 text-primary text-sm hover:underline cursor-pointer"
          >
            <Puzzle className="w-4 h-4" />
            View all integrations
            <ArrowRight className="w-4 h-4" />
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-card/30">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Loved by <span className="gradient-text">10,000+ businesses</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl border border-border bg-card"
              >
                <div className="flex gap-1 mb-4">
                  {Array(t.rating).fill(0).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mb-6 leading-relaxed">"{t.content}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Simple, <span className="gradient-text">transparent pricing</span>
            </h2>
            <p className="text-xl text-muted-foreground">Start free, scale as you grow.</p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pricingPlans.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative p-8 rounded-2xl border ${
                  plan.popular
                    ? "border-primary bg-primary/5 shadow-glow"
                    : "border-border bg-card"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-bold shadow-glow-sm">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                <p className="text-muted-foreground text-sm mb-6">{plan.description}</p>
                <div className="mb-8">
                  <span className="text-4xl font-bold">${plan.price}</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                <Link href="/signup">
                  <Button
                    className="w-full mb-8"
                    variant={plan.popular ? "gradient" : "outline"}
                  >
                    Get Started
                  </Button>
                </Link>
                <ul className="space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 px-6 bg-card/30">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Frequently <span className="gradient-text">Asked Questions</span>
            </h2>
          </motion.div>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <motion.div
                key={faq.q}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="p-6 rounded-2xl border border-border bg-card"
              >
                <h3 className="font-semibold mb-2">{faq.q}</h3>
                <p className="text-sm text-muted-foreground">{faq.a}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto text-center p-12 rounded-3xl bg-gradient-to-br from-violet-600/20 via-purple-600/20 to-indigo-600/20 border border-violet-500/30 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-mesh-gradient opacity-5" />
          <h2 className="relative text-4xl md:text-5xl font-bold mb-4">
            Ready to automate with <span className="gradient-text">AI?</span>
          </h2>
          <p className="relative text-xl text-muted-foreground mb-8">
            Join 10,000+ businesses already using FlowMind AI.
          </p>
          <div className="relative flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/signup">
              <Button size="xl" variant="gradient" className="gap-2 shadow-glow">
                Start Building Free
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="xl" variant="outline">Sign In</Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold gradient-text">FlowMind AI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2025 FlowMind AI. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
