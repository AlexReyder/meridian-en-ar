import Link from "next/link"

const footerLinks = [
  { label: "Solutions", href: "/en/solutions" },
  { label: "For Startups", href: "/en/for-startups" },
  { label: "For Partners", href: "/en/for-partners" },
  { label: "Pricing", href: "/en/pricing" },
  { label: "How We Work", href: "/en/how-we-work" },
  { label: "Studio Concepts", href: "/en/concepts" },
  { label: "Get Proposal", href: "/en/get-proposal" },
]

export function FooterEN() {
  return (
    <footer className="border-t border-border/40 bg-background">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/en" className="flex items-center gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="w-[3px] h-2 bg-signature-cobalt rounded-full" />
                <div className="w-[3px] h-1.5 bg-signature-brass rounded-full" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-lg font-medium tracking-tight text-foreground">
                  Atelier Meridian
                </span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Product Architecture & Interface Studio
                </span>
              </div>
            </Link>
            <p className="mt-6 text-sm text-muted-foreground leading-relaxed max-w-xs">
              Premium UX/UI design for websites, digital systems, and mobile apps. 
              Structure before design. Clarity before development.
            </p>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-4">
            <h4 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-5">
              Navigation
            </h4>
            <nav className="grid grid-cols-2 gap-3">
              {footerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-foreground/80 hover:text-foreground transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-4">
            <h4 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-5">
              Start a project
            </h4>
            <p className="text-sm text-muted-foreground mb-4">
              Describe your task and receive a proposal within 48 hours.
            </p>
            <Link
              href="/en/get-proposal"
              className="inline-flex items-center justify-center bg-foreground text-background hover:bg-foreground/90 text-[11px] uppercase tracking-[0.15em] px-6 h-10 rounded-md font-medium transition-colors"
            >
              Get Proposal
            </Link>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-border/40 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Atelier Meridian. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/en" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              English
            </Link>
            <Link href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Русский
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}