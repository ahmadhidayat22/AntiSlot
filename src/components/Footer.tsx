import { Youtube, Instagram, Github, Twitter, Shield } from "lucide-react";

const socials = [
  { icon: Youtube, href: "#" },
  { icon: Instagram, href: "#" },
  { icon: Github, href: "#" },
  { icon: Twitter, href: "#" },
];

export const Footer = () => (
  <footer className="border-t border-border px-4 py-12">
    <div className="max-w-6xl mx-auto flex flex-col items-center gap-6">
      <div className="flex items-center gap-2 text-primary font-bold text-lg">
        <Shield className="w-5 h-5" />
        CommentGuard AI
      </div>

      <div className="flex gap-4">
        {socials.map(({ icon: Icon, href }, i) => (
          <a
            key={i}
            href={href}
            className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
          >
            <Icon className="w-4 h-4" />
          </a>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Powered by AI · © {new Date().getFullYear()} CommentGuard AI
      </p>
    </div>
  </footer>
);
