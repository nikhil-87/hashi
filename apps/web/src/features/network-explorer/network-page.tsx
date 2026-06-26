import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeMouseHandler,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RotateCcw } from 'lucide-react';
import { useNetworkGraph } from '@/lib/queries';
import { useTheme } from '@/app/theme-provider';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Network Explorer built on React Flow. Lays out the graph radially by degree
 * and clusters by company via node coloring. Nodes are draggable, clicking a
 * node highlights its edges, and a reset restores the original layout.
 */
export function NetworkPage() {
  const { data, isLoading } = useNetworkGraph();
  const { theme } = useTheme();

  // Base layout + styles derived from the data. This is the "pristine" state we
  // can always reset back to after the user drags nodes or highlights edges.
  const { baseNodes, baseEdges, adjacency } = useMemo(() => {
    if (!data)
      return {
        baseNodes: [] as Node[],
        baseEdges: [] as Edge[],
        adjacency: new Map<string, Set<string>>(),
      };

    const byDegree = new Map<number, typeof data.nodes>();
    for (const n of data.nodes) {
      if (!byDegree.has(n.degree)) byDegree.set(n.degree, []);
      byDegree.get(n.degree)!.push(n);
    }

    const baseNodes: Node[] = [];
    for (const [degree, group] of byDegree) {
      const radius = degree * 240;
      group.forEach((n, i) => {
        const angle = (i / Math.max(group.length, 1)) * Math.PI * 2;
        const isSelf = n.type === 'self';
        baseNodes.push({
          id: n.id,
          position: isSelf
            ? { x: 0, y: 0 }
            : {
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius,
              },
          data: { label: n.label },
          style: {
            background: isSelf ? 'var(--primary)' : 'var(--surface)',
            color: isSelf ? '#fff' : 'var(--foreground)',
            border: `1.5px solid ${isSelf ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 10,
            fontSize: 11,
            fontWeight: 500,
            padding: '6px 10px',
            width: 'auto',
            opacity: 1,
            transition: 'opacity 0.2s ease, border-color 0.2s ease',
          },
        });
      });
    }

    const baseEdges: Edge[] = data.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      animated: e.strength > 0.7,
      data: { strength: e.strength },
      style: {
        stroke: 'var(--border)',
        strokeWidth: Math.max(1, e.strength * 2.5),
        opacity: 1,
      },
      markerEnd: { type: MarkerType.ArrowClosed },
    }));

    // Adjacency for fast neighbor lookup on click.
    const adjacency = new Map<string, Set<string>>();
    for (const e of data.edges) {
      if (!adjacency.has(e.source)) adjacency.set(e.source, new Set());
      if (!adjacency.has(e.target)) adjacency.set(e.target, new Set());
      adjacency.get(e.source)!.add(e.target);
      adjacency.get(e.target)!.add(e.source);
    }

    return { baseNodes, baseEdges, adjacency };
  }, [data]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasMoved, setHasMoved] = useState(false);

  // Load (or reload) the base graph whenever the data changes.
  useEffect(() => {
    setNodes(baseNodes);
    setEdges(baseEdges);
    setSelectedId(null);
    setHasMoved(false);
  }, [baseNodes, baseEdges, setNodes, setEdges]);

  // Clear highlight styling, keeping current (possibly dragged) positions.
  const clearHighlight = useCallback(() => {
    setSelectedId(null);
    setEdges((eds) =>
      eds.map((e) => ({
        ...e,
        animated: (e.data?.strength as number) > 0.7,
        style: {
          ...e.style,
          stroke: 'var(--border)',
          opacity: 1,
        },
      })),
    );
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        style: { ...n.style, opacity: 1, borderColor: undefined },
      })),
    );
  }, [setEdges, setNodes]);

  // Highlight the clicked node, its neighbors, and the edges between them.
  const onNodeClick = useCallback<NodeMouseHandler>(
    (_, node) => {
      setSelectedId(node.id);
      const neighbors = adjacency.get(node.id) ?? new Set<string>();

      setEdges((eds) =>
        eds.map((e) => {
          const touches = e.source === node.id || e.target === node.id;
          return {
            ...e,
            animated: touches,
            style: {
              ...e.style,
              stroke: touches ? 'var(--primary)' : 'var(--border)',
              strokeWidth: touches
                ? Math.max(2, (e.data?.strength as number) * 3)
                : Math.max(1, (e.data?.strength as number) * 2.5),
              opacity: touches ? 1 : 0.12,
            },
          };
        }),
      );

      setNodes((nds) =>
        nds.map((n) => {
          const active = n.id === node.id || neighbors.has(n.id);
          return {
            ...n,
            style: {
              ...n.style,
              opacity: active ? 1 : 0.25,
              borderColor:
                n.id === node.id ? 'var(--primary)' : (n.style?.borderColor as string),
            },
          };
        }),
      );
    },
    [adjacency, setEdges, setNodes],
  );

  const onReset = useCallback(() => {
    setNodes(baseNodes);
    setEdges(baseEdges);
    setSelectedId(null);
    setHasMoved(false);
  }, [baseNodes, baseEdges, setNodes, setEdges]);

  const showReset = hasMoved || selectedId !== null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Network Explorer</h1>
          <p className="text-sm text-muted">
            Click a person to highlight their connections. Drag nodes to rearrange,
            then reset anytime.
          </p>
        </div>
        {showReset && (
          <button
            onClick={onReset}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-default bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-hover"
          >
            <RotateCcw className="h-4 w-4" />
            Reset view
          </button>
        )}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <Skeleton className="h-[60vh] w-full" />
          ) : (
            <div className="h-[60vh] w-full" key={theme}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={(changes) => {
                  if (changes.some((c) => c.type === 'position')) setHasMoved(true);
                  onNodesChange(changes);
                }}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                onPaneClick={clearHighlight}
                fitView
                minZoom={0.2}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="var(--border)" gap={20} />
                <Controls />
              </ReactFlow>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
