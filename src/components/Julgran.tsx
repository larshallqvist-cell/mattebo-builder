import { Link } from "react-router-dom";
import { julgranSynlig } from "@/lib/julgran";

/**
 * Pyttepytteliten julgran – startknappen till Det hemliga talet.
 *
 * Står i headern på klassidorna under julgranens tid på året och bär ingen
 * synlig text: bara en tabbar länk med ett tillgängligt namn, så aktiviteten
 * inte lägger till en menyrad.
 */
const Julgran = ({ className = "" }: { className?: string }) => {
  if (!julgranSynlig(new Date())) return null;
  return (
    <Link
      to="/labbet/hemliga-talet"
      aria-label="Det hemliga talet"
      title="Det hemliga talet"
      className={`julgran inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`}
    >
      <svg viewBox="0 0 24 30" className="h-full w-full" aria-hidden="true" focusable="false">
        <polygon
          className="julgran-star"
          points="12,0.5 13.15,3.13 15.8,3.26 13.62,5.03 14.35,7.74 12,6.2 9.65,7.74 10.38,5.03 8.2,3.26 10.85,3.13"
          fill="hsl(var(--pastel-4))"
        />
        <polygon points="12,8 16,14 8,14" fill="hsl(var(--primary))" />
        <polygon points="12,12 18.5,19 5.5,19" fill="hsl(var(--primary) / 0.85)" />
        <polygon points="12,16 21,25 3,25" fill="hsl(var(--primary) / 0.7)" />
        <rect x="10.5" y="25" width="3" height="4" rx="0.8" fill="hsl(var(--pastel-2) / 0.75)" />
        <circle cx="10" cy="17.5" r="1.05" fill="hsl(var(--pastel-8))" />
        <circle cx="14.5" cy="22" r="1.05" fill="hsl(var(--pastel-5))" />
        <circle cx="12" cy="13" r="0.9" fill="hsl(var(--accent))" />
      </svg>
    </Link>
  );
};

export default Julgran;
