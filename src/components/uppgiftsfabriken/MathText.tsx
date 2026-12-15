import { Fragment } from "react";
import { parseMath } from "@/lib/uppgiftsfabriken";

const plainSup = (v: string, key: number) => {
  const parts = parseMath(v);
  return <Fragment key={key}>{parts.map((p, i) => (p.t === "sup" ? <sup key={i}>{p.v}</sup> : <Fragment key={i}>{p.t === "text" ? p.v : `${p.n}/${p.d}`}</Fragment>))}</Fragment>;
};

/** Task text with horizontal fraction bars and raised exponents. Renders text nodes only, never HTML from data. */
const MathText = ({ text }: { text: string }) => (
  <>
    {parseMath(text).map((s, i) =>
      s.t === "text" ? <Fragment key={i}>{s.v}</Fragment>
      : s.t === "sup" ? <sup key={i}>{s.v}</sup>
      : (
        <span key={i} className="uf-mixed">
          {s.w && <span className="uf-whole">{s.w}</span>}
          <span className="uf-frac" role="math" aria-label={`${s.w ? s.w + " och " : ""}${s.n} delat med ${s.d}`}>
            <span className="uf-frac-n">{plainSup(s.n, 0)}</span>
            <span className="uf-frac-d">{plainSup(s.d, 1)}</span>
          </span>
        </span>
      ))}
  </>
);
export default MathText;
