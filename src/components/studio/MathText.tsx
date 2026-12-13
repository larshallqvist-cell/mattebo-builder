import type { Rich } from "@/lib/studio";
import { InlineIcon } from "@/components/studio/TreeDiagram";

const Fraction = ({ num, den }: { num: string; den: string }) => (
  <span className="studio-frac" role="img" aria-label={`${num} genom ${den}`}>
    <span aria-hidden="true">{num}</span>
    <span aria-hidden="true">{den}</span>
  </span>
);

/** Structured math as React elements. Deck text is only ever rendered as text, never as HTML. */
const MathText = ({ rich }: { rich: Rich }) => (
  <>
    {rich.map((s, i) => {
      if (s.type === "text") return <span key={i}>{s.text}</span>;
      if (s.type === "icon") return <InlineIcon key={i} icon={s.icon} color={s.color} />;
      if (s.type === "fraction") return <Fraction key={i} num={s.num} den={s.den} />;
      if (s.type === "mixed") {
        return (
          <span key={i} className="studio-nowrap">
            {s.whole}
            <Fraction num={s.num} den={s.den} />
          </span>
        );
      }
      return (
        <span key={i} className="studio-nowrap">
          {s.base}
          <sup>{s.exp}</sup>
        </span>
      );
    })}
  </>
);

export default MathText;
