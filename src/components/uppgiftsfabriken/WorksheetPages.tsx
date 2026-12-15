import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CHAPTER_SUBTITLES } from "@/config/app";
import { PAGE, PX_PER_MM, bodyHeightMm, columnWidthMm, paginate, type Task, type WorksheetConfig } from "@/lib/uppgiftsfabriken";
import MathText from "./MathText";

const LEVEL_MARK = { E: "E", C: "C", A: "A", Extra: "★" } as const;

const TaskBlock = ({ task, n, config }: { task: Task; n: number; config: WorksheetConfig }) => (
  <div className="uf-task" data-testid="uf-task">
    <div className="uf-task-head">
      <span className="uf-num">{n}</span>
      <div className="uf-text">
        <MathText text={task.text} />
        {config.showLevel && <span className="uf-level" title={task.level}>{LEVEL_MARK[task.level]}</span>}
      </div>
    </div>
    {config.answerSpace === "utrakning" && <div className="uf-work" style={{ height: `${config.workSpace}mm` }} />}
    {config.answerSpace !== "ingen" && (task.manual
      ? (config.answerSpace === "svar" && <div className="uf-lines"><span /><span /><span /></div>)
      : <div className="uf-answer">Svar:</div>)}
  </div>
);

const FacitBlock = ({ task, n, solutions }: { task: Task; n: number; solutions: boolean }) => (
  <div className="uf-facit" data-testid="uf-facit">
    <span className="uf-num">{n}</span>
    <div>
      {task.manual && <span className="uf-manual">Lärarbedömning</span>}
      <span className="uf-facit-answer"><MathText text={task.answer} /></span>
      {solutions && task.solution.map((s, i) => <div key={i} className="uf-step"><MathText text={s} /></div>)}
      {solutions && task.hints.map((s, i) => <div key={i} className="uf-step"><i>Ledtråd:</i> <MathText text={s} /></div>)}
    </div>
  </div>
);

const Columns = ({ cols, page, render }: { cols: number; page: number[][]; render: (i: number) => React.ReactNode }) => (
  <div className="uf-cols">
    {Array.from({ length: cols }, (_, c) => (
      <div key={c} className="uf-col" style={{ width: `${columnWidthMm(cols)}mm` }}>{(page[c] ?? []).map(render)}</div>
    ))}
  </div>
);

interface Props { config: WorksheetConfig; tasks: Task[]; zoom: number; onPages?: (p: { tasks: number; facit: number }) => void }

/**
 * The sheet as real A4 pages. Every block is measured at its column width and
 * placed by paginate(), so the preview shows exactly the page breaks the
 * printer will make. The measuring copy sits outside the zoomed preview.
 */
const WorksheetPages = ({ config, tasks, zoom, onPages }: Props) => {
  const measure = useRef<HTMLDivElement>(null);
  const [fonts, setFonts] = useState(0);
  const [heights, setHeights] = useState<{ tasks: number[]; facit: number[] }>({ tasks: [], facit: [] });
  const facitOn = config.facit !== "ingen", solutions = config.facit === "losningar", facitCols = solutions ? 2 : 3;

  useEffect(() => { let on = true; document.fonts?.ready.then(() => on && setFonts((f) => f + 1)); return () => { on = false; }; }, []);
  useLayoutEffect(() => {
    const read = (sel: string) => Array.from(measure.current?.querySelectorAll<HTMLElement>(sel) ?? []).map((el) => el.getBoundingClientRect().height);
    const next = { tasks: read("[data-m=task]"), facit: read("[data-m=facit]") };
    setHeights((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [tasks, config.columns, config.answerSpace, config.workSpace, config.showLevel, config.facit, fonts]);

  const ready = heights.tasks.length === tasks.length && (!facitOn || heights.facit.length === tasks.length);
  const taskPages = useMemo(() => (ready ? paginate(heights.tasks, config.columns, bodyHeightMm(true) * PX_PER_MM, bodyHeightMm(false) * PX_PER_MM) : []), [ready, heights.tasks, config.columns]);
  const facitPages = useMemo(() => (ready && facitOn ? paginate(heights.facit, facitCols, bodyHeightMm(false) * PX_PER_MM, bodyHeightMm(false) * PX_PER_MM) : []), [ready, facitOn, heights.facit, facitCols]);
  useEffect(() => { onPages?.({ tasks: taskPages.length, facit: facitPages.length }); }, [taskPages.length, facitPages.length, onPages]);

  const chapter = config.chapter ? CHAPTER_SUBTITLES[config.grade as keyof typeof CHAPTER_SUBTITLES]?.[config.chapter] : "";
  const meta = `Åk ${config.grade} · ${config.book}${config.chapter ? ` · Kapitel ${config.chapter}${chapter ? ` ${chapter}` : ""}` : ""}`;
  const foot = (i: number, n: number, label: string) => (
    <footer className="uf-foot" style={{ height: `${PAGE.foot}mm` }}>
      <span>Mattebo · Uppgiftsfabriken · Blad {config.seed}{label}</span>
      <span>Sida {i + 1} av {n}</span>
    </footer>
  );

  return (
    <>
      <div ref={measure} className="uf-measure" aria-hidden="true">
        <div style={{ width: `${columnWidthMm(config.columns)}mm` }}>
          {tasks.map((t, i) => <div key={t.id} data-m="task"><TaskBlock task={t} n={i + 1} config={config} /></div>)}
        </div>
        {facitOn && (
          <div style={{ width: `${columnWidthMm(facitCols)}mm` }}>
            {tasks.map((t, i) => <div key={t.id} data-m="facit"><FacitBlock task={t} n={i + 1} solutions={solutions} /></div>)}
          </div>
        )}
      </div>
      <div className="uf-pages" style={{ zoom }}>
      {taskPages.map((page, p) => (
        <section key={`t${p}`} className="uf-page" data-kind="tasks" data-testid="uf-page" data-cols={config.columns}>
          {p === 0 ? (
            <header className="uf-head uf-head-first" style={{ height: `${PAGE.headFirst}mm` }}>
              <div className="uf-brand"><img src="/pwa-192x192.png" alt="" /><span>Mattebo</span></div>
              <div className="uf-title"><h2>{config.title || "Arbetsblad"}</h2><p>{meta}</p></div>
              <div className="uf-fields"><span>Namn</span><i /><span>Klass</span><i className="uf-short" /><span>Datum</span><i className="uf-short" /></div>
            </header>
          ) : (
            <header className="uf-head" style={{ height: `${PAGE.head}mm` }}><span>{config.title || "Arbetsblad"}</span><span>{meta}</span></header>
          )}
          <div className="uf-body" style={{ height: `${bodyHeightMm(p === 0)}mm` }}>
            <Columns cols={config.columns} page={page} render={(i) => <TaskBlock key={tasks[i].id} task={tasks[i]} n={i + 1} config={config} />} />
          </div>
          {foot(p, taskPages.length, "")}
        </section>
      ))}
      {facitPages.map((page, p) => (
        <section key={`f${p}`} className="uf-page uf-page-facit" data-kind="facit" data-testid="uf-page-facit">
          <header className="uf-head" style={{ height: `${PAGE.head}mm` }}><span>Facit – {config.title || "Arbetsblad"}</span><span>{meta}</span></header>
          <div className="uf-body" style={{ height: `${bodyHeightMm(false)}mm` }}>
            <Columns cols={facitCols} page={page} render={(i) => <FacitBlock key={tasks[i].id} task={tasks[i]} n={i + 1} solutions={solutions} />} />
          </div>
          {foot(p, facitPages.length, " · Facit")}
        </section>
      ))}
      </div>
    </>
  );
};
export default WorksheetPages;
