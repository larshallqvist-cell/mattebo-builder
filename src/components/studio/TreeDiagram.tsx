import { TREE_ICON_PATHS, iconFill, iconName, layoutTree, type StudioTree, type TreeColor, type TreeIcon } from "@/lib/studio";

const IconPaths = ({ icon, color }: { icon: TreeIcon; color?: TreeColor }) => (
  <>
    {TREE_ICON_PATHS[icon].map((d, i) => (
      <path key={i} d={d} fill={iconFill(color)} stroke="#0f2c59" strokeWidth={1.6} strokeLinejoin="round" />
    ))}
  </>
);

/** A small drawing inside running text, as tall as the text around it. */
export const InlineIcon = ({ icon, color }: { icon: TreeIcon; color?: TreeColor }) => (
  <svg className="studio-icon" viewBox="0 0 40 40" role="img" aria-label={iconName(icon, color)}>
    <IconPaths icon={icon} color={color} />
  </svg>
);

/** Tree diagram drawn top-down; `shown` is how many levels are visible. Struck branches are crossed out in red. */
const TreeDiagram = ({ tree, shown }: { tree: StudioTree; shown: number }) => {
  const L = layoutTree(tree);
  return (
    <svg
      className="studio-tree" data-testid="studio-tree" data-levels={Math.min(shown, L.depth)} viewBox={`0 0 ${L.width} ${L.height}`} role="img" aria-label="Träddiagram"
      style={{ aspectRatio: `${L.width} / ${L.height}`, width: `min(100%, ${(42 * L.width) / L.height}vh)` }}
    >
      <circle cx={L.root.x} cy={L.root.y} r={5} fill="#0f2c59" />
      {L.levels.filter((h) => h.level <= shown).map((h) => (
        <text key={h.level} x={0} y={h.y + 5} fontSize={15} fontWeight={700} fill="#5b6b80">{h.label}</text>
      ))}
      {L.edges.filter((e) => e.level <= shown).map((e, i) => (
        <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={e.blocked ? "#d9453d" : "#7b8aa0"} strokeWidth={2} strokeDasharray={e.blocked ? "5 4" : undefined} />
      ))}
      {L.nodes.filter((n) => n.level <= shown).map((n, i) => (
        <g key={i} className="studio-tree-node" data-blocked={n.blocked || undefined}>
          <g opacity={n.blocked ? 0.55 : 1}>
            {n.icon ? (
              <>
                <g transform={`translate(${n.x - 20} ${n.y - 20})`}><IconPaths icon={n.icon} color={n.color} /></g>
                <text x={n.x} y={n.y + 37} fontSize={14} textAnchor="middle" fill="#1d1d1f">{n.label}</text>
              </>
            ) : (
              <text x={n.x} y={n.y + 7} fontSize={21} fontWeight={700} textAnchor="middle" fill="#0f2c59">{n.label}</text>
            )}
          </g>
          {n.blocked && (
            <path d={`M${n.x - 17} ${n.y - 17}L${n.x + 17} ${n.y + 17}M${n.x + 17} ${n.y - 17}L${n.x - 17} ${n.y + 17}`} stroke="#d9453d" strokeWidth={3.5} strokeLinecap="round" />
          )}
        </g>
      ))}
    </svg>
  );
};

export default TreeDiagram;
