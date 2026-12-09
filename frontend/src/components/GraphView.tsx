import cytoscape from "cytoscape";
import { useEffect, useRef, useState } from "react";
import type { GraphData } from "../api/types";

export const TYPE_COLORS: Record<string, string> = {
  file: "#a3aabd", function: "#a58af8", method: "#7e9eff", class: "#f3a56d", api_endpoint: "#5fd2db",
  html_element: "#70d5a3", css_rule: "#f394c5", variable: "#d5bd78", module: "#7b9fb5",
};
const colorOf = (t: string) => TYPE_COLORS[t] ?? "#868e96";

/** Cytoscape wrapper. Node/edge clicks are reported to the parent; the graph is rebuilt when `data` changes. */
export function GraphView({ data, selected, highlight, onNode, onEdge, layout = "cose" }: {
  data: GraphData; selected?: string | null; highlight?: Set<string>;
  onNode?: (id: string) => void; onEdge?: (e: { source: string; type: string; target: string }) => void; layout?: "cose" | "breadthfirst" | "circle";
}) {
  const host = useRef<HTMLDivElement>(null);
  const cy = useRef<cytoscape.Core | null>(null);
  const cbNode = useRef(onNode); cbNode.current = onNode;
  const cbEdge = useRef(onEdge); cbEdge.current = onEdge;
  const [arrangement, setArrangement] = useState(layout);
  const [zoom, setZoom] = useState(1);
  const large = data.nodes.length > 400;
  const activeLayout = large ? "grid" : arrangement;

  useEffect(() => {
    if (!host.current) return;
    const instance = cytoscape({
      container: host.current,
      elements: [
        ...data.nodes.map((n) => ({ data: { id: n.id, label: n.label.split("/").pop() ?? n.label, type: n.type, color: colorOf(n.type), degree: n.degree } })),
        ...data.edges.map((e, i) => ({ data: { id: e.id ?? `e${i}`, source: e.source, target: e.target, type: e.type, kind: e.kind, conf: e.confidence } })),
      ],
      style: [
        { selector: "node", style: { "background-color": "data(color)", label: "data(label)", "font-size": 11,
            "font-family": "Inter, system-ui, sans-serif", "font-weight": 600, color: "#f5f3fa", "text-outline-color": "#191624", "text-outline-width": 2,
            "text-valign": "bottom", "text-margin-y": 5, "min-zoomed-font-size": 7,
            "border-width": 1, "border-color": "#282239", width: "mapData(degree, 0, 30, 17, 36)", height: "mapData(degree, 0, 30, 17, 36)",
            "text-max-width": "130px", "text-wrap": "ellipsis" } },
        { selector: "node[type = 'file'], node[type = 'module']", style: { shape: "round-rectangle" } },
        { selector: "node[type = 'api_endpoint']", style: { shape: "diamond" } },
        { selector: "edge", style: { width: 1.35, "line-color": "#817991", "target-arrow-color": "#817991", "target-arrow-shape": "triangle", "curve-style": "bezier", "arrow-scale": 0.9, opacity: 0.82 } },
        { selector: "edge[kind = 'inferred']", style: { "line-style": "dashed" } },
        { selector: "edge[kind = 'heuristic']", style: { "line-style": "dotted", "line-color": "#e5a03b", "target-arrow-color": "#e5a03b" } },
        { selector: ".muted-graph", style: { opacity: 0.2 } },
        { selector: "edge.connected", style: { width: 2.4, "line-color": "#a38aef", "target-arrow-color": "#a38aef", opacity: 1, "z-index": 2 } },
        { selector: ".sel", style: { "border-width": 4, "border-color": "#e6d9ff", "z-index": 3 } },
        { selector: ".hl", style: { "border-width": 3, "border-color": "#e03131", "line-color": "#e03131", "target-arrow-color": "#e03131" } },
      ],
      layout: activeLayout === "cose"
        ? { name: "cose", animate: false, nodeRepulsion: () => 9000, padding: 36 }
        : { name: activeLayout, animate: false, padding: 36 },
      minZoom: 0.01,
      maxZoom: 4,
      wheelSensitivity: 0.25,
    });
    instance.on("tap", "node", (ev) => cbNode.current?.(ev.target.id()));
    instance.on("tap", "edge", (ev) => cbEdge.current?.({ source: ev.target.data("source"), type: ev.target.data("type"), target: ev.target.data("target") }));
    instance.on("zoom", () => setZoom(instance.zoom()));
    setZoom(instance.zoom());
    cy.current = instance;
    return () => { instance.destroy(); cy.current = null; };
  }, [data, activeLayout]);

  useEffect(() => {
    const c = cy.current;
    if (!c) return;
    c.elements().removeClass("sel hl connected muted-graph");
    const node = selected ? c.getElementById(selected) : c.collection();
    if (node.nonempty()) {
      const neighborhood = node.closedNeighborhood();
      c.elements().difference(neighborhood).addClass("muted-graph");
      neighborhood.edges().addClass("connected");
      node.addClass("sel");
    }
    highlight?.forEach((id) => c.getElementById(id).addClass("hl"));
  }, [selected, highlight, data, activeLayout]);

  function changeZoom(factor: number) {
    const graph = cy.current;
    if (!graph) return;
    graph.zoom({
      level: Math.min(graph.maxZoom(), Math.max(graph.minZoom(), graph.zoom() * factor)),
      renderedPosition: { x: graph.width() / 2, y: graph.height() / 2 },
    });
  }

  return (
    <section className="graph-workspace" aria-label="Graph workspace">
      <div className="graph-toolbar">
        <label className="field graph-layout-field">Layout
          <select value={activeLayout} disabled={large} onChange={(e) => setArrangement(e.target.value as typeof arrangement)}>
            {large && <option value="grid">Grid (large graph)</option>}
            <option value="cose">Network</option>
            <option value="breadthfirst">Hierarchy</option>
            <option value="circle">Circle</option>
          </select>
        </label>
        <div className="graph-zoom" role="group" aria-label="Graph zoom">
          <button type="button" className="btn secondary small" aria-label="Zoom out" disabled={zoom <= 0.01} onClick={() => changeZoom(1 / 1.25)}>−</button>
          <span className="small muted">{Math.round(zoom * 100)}%</span>
          <button type="button" className="btn secondary small" aria-label="Zoom in" disabled={zoom >= 4} onClick={() => changeZoom(1.25)}>+</button>
          <button type="button" className="btn secondary small" onClick={() => cy.current?.fit(undefined, 36)}>Fit view</button>
        </div>
      </div>
      <div ref={host} className="graph-canvas" role="img" aria-label={`Graph with ${data.nodes.length} nodes and ${data.edges.length} edges`} />
    </section>
  );
}

export function Legend({ types }: { types: string[] }) {
  return (
    <div className="legend">
      {types.map((t) => <span key={t}><i style={{ background: colorOf(t) }} />{t.replace(/_/g, " ")}</span>)}
      <span className="legend-edge"><i aria-hidden="true" />Detected</span>
      <span className="legend-edge"><i className="inferred" aria-hidden="true" />Inferred</span>
      <span className="legend-edge"><i className="heuristic" aria-hidden="true" />Heuristic</span>
    </div>
  );
}
