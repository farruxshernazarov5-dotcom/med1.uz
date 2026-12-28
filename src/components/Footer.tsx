import { useInClickShell } from "@/lib/clickShellContext";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin } from "lucide-react";

const serviceLinks = [
  { label: "Klinikalar", href: "/clinics" },
  { label: "Med texnika", href: "/med-tech" },
  { label: "Diagnostika markazlari", href: "/diagnostics" },
  { label: "Dorixonalar", href: "/pharmacies" },
  { label: "Qon banklari", href: "/blood-banks" },
  { label: "Tug'ruqxonalar", href: "/maternity" },
];

const encyclopediaLinks = [
  { label: "Tibbiyot", href: "/medicine" },
  { label: "Salomatlik", href: "/health" },
  { label: "Kasalliklar", href: "/diseases" },
  { label: "Maqolalar", href: "/articles" },
  { label: "Yangiliklar", href: "/news" },
  { label: "Oftalmologiya", href: "/articles/oftalmologiya" },
];

const infoLinks = [
  { label: "Biz haqimizda", href: "/about" },
  { label: "Xizmatlarimiz", href: "/services" },
  { label: "Qo'llanma", href: "/user-guide" },
  { label: "Developers / API", href: "/developers" },
  { label: "Sayt xaritasi", href: "/sitemap" },
  { label: "Yunusova — OTM nashrlari", href: "/otm/samarqand-davlat-tibbiyot-universiteti/yunusova-aziza" },
  { label: "Kamarova — OTM nashrlari", href: "/otm/samarqand-davlat-tibbiyot-universiteti/kamarova-ibodat" },
];

const legalLinks = [
  { label: "Xavfsiz to‘lov", href: "/payment-safety" },
  { label: "Foydalanish shartlari", href: "/terms" },
  { label: "Maxfiylik siyosati", href: "/privacy" },
  { label: "Tibbiy ogohlantirish", href: "/disclaimer" },
  { label: "Tibbiy ma’lumotlar va roziliklar", href: "/health-data" },
  { label: "SaaS HMS shartlari", href: "/saas-terms" },
  { label: "Yuridik markaz", href: "/legal-center" },
  { label: "Referral dasturi", href: "/referral" },
];

const Footer = () => {
  return (
    <footer className="relative overflow-hidden bg-dark-gradient text-primary-foreground">
      <div className="aurora-gemini opacity-40" aria-hidden />
      <div className="container relative z-10 mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-hero-gradient flex items-center justify-center">
                <span className="font-heading font-bold text-lg">M</span>
              </div>
              <span className="font-heading font-bold text-xl">Med1.uz</span>
            </div>
            <p className="text-primary-foreground/85 text-sm leading-relaxed mb-4">
              O'zbekistonning yetakchi tibbiy ma'lumotlar portali. 20,000+ tibbiy atamalar va ma'lumotlar bazasi.
            </p>
          </div>

          {/* Xizmatlar */}
          <div>
            <h4 className="font-heading font-semibold mb-4">Xizmatlar</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              {serviceLinks.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="transition-colors hover:text-primary-foreground">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Entsiklopediya */}
          <div>
            <h4 className="font-heading font-semibold mb-4">Entsiklopediya</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              {encyclopediaLinks.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="transition-colors hover:text-primary-foreground">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Ma'lumot & Aloqa */}
          <div>
            <h4 className="font-heading font-semibold mb-4">Ma'lumot</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80 mb-6">
              {infoLinks.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="transition-colors hover:text-primary-foreground">{item.label}</Link>
                </li>
              ))}
            </ul>
            <ul className="space-y-3 text-sm text-primary-foreground/85">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-secondary" />
                <div className="space-y-0.5">
                  <a href="tel:+998992144103" className="block transition-colors hover:text-primary-foreground">+998 99 214 41 03</a>
                  <a href="tel:+998777770463" className="block transition-colors hover:text-primary-foreground">+998 77 777 04 63</a>
                  <a href="tel:+998770000498" className="block transition-colors hover:text-primary-foreground">+998 77 000 04 98</a>
                </div>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-secondary" />
                info@med1.uz
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-secondary" />
                Toshkent, O'zbekiston
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-primary-foreground/10 mt-12 pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-primary-foreground/70">Qabul qilinadigan to‘lov tizimlari:</span>
            {["Click", "Payme", "Uzum Bank", "Uzum Nasiya", "UZCARD", "HUMO"].map((name) => (
              <span key={name} className="rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-2.5 py-0.5 font-medium text-primary-foreground">
                {name}
              </span>
            ))}
          </div>
          <p className="mb-4 text-center text-sm text-primary-foreground/85">Ogoh bo‘ling: SMS kod, PIN va CVV’ni hech kimga bermang. <Link to="/payment-safety" className="underline underline-offset-4">Firibgarlikdan himoya</Link></p>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-primary-foreground/80 mb-4">
            {legalLinks.map((l) => (
              <Link key={l.href} to={l.href} className="transition-colors hover:text-primary-foreground">
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-primary-foreground/75">
            <p className="text-center">MED-ALL AI SYSTEM MCHJ © 2018–2026. Barcha huquqlar himoyalangan.</p>
            <div className="flex items-center gap-3">
              <span>UZ</span>
              <span>RU</span>
              <span>EN</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

/** The Click shell has its own navigation; the website footer never renders inside it. */
const FooterOutsideClickShell = () => (useInClickShell() ? null : <Footer />);

export default FooterOutsideClickShell;
