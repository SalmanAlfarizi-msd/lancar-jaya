import "./globals.css";
import "./studio.css";
import "./showroom.css";
import "./motion.css";
import "./custom-order.css";
import "./visitor-pages.css";
import "./account-menu.css";
import "./brand-header.css";
import "./testimonials.css";
import "./theme.css";
import "./cart.css";
import WhatsAppContact from "../components/WhatsAppContact";
import MotionAccents from "../components/MotionAccents";
export const metadata = {
  icons: { icon: "/icon.svg" },
  title: {
    default: "Lancar Jaya — Ruang Anda, cara Anda.",
    template: "%s | Lancar Jaya",
  },
  description:
    "Prototipe pemesanan lemari kustom Lancar Jaya, Bawean. Ajukan spesifikasi, tinjau penawaran pengelola, dan catat setiap revisi pesanan.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){var t;try{t=localStorage.getItem('lancar-jaya-theme')}catch(e){}document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()` }} /></head>
      <body>
        <MotionAccents />
        {children}
        <WhatsAppContact />
      </body>
    </html>
  );
}
