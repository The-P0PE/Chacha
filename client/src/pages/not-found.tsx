import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <div className="glass-card p-12 rounded-2xl max-w-md w-full text-center border border-white/10 shadow-2xl">
        <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        
        <h1 className="text-4xl font-black text-white mb-2 font-display">404</h1>
        <p className="text-xl font-medium text-white/80 mb-6">Page not found</p>
        
        <p className="text-muted-foreground mb-8">
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
        </p>

        <Link href="/" className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/25">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
