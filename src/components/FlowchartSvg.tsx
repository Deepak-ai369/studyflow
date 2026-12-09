import React, { useId } from 'react';
import { FlowchartDiagram, FlowchartEdge, FlowchartNode } from '../types/tutor';

interface FlowchartSvgProps {
  diagram: FlowchartDiagram;
}

function getNodeBounds(node: FlowchartNode) {
  switch (node.kind) {
    case 'start':
    case 'end':
      return { w: 156, h: 40 };
    case 'decision':
      return { w: 186, h: 74 };
    case 'process':
    default:
      return { w: 196, h: 52 };
  }
}

function buildEdgePath(
  edge: FlowchartEdge,
  fromNode: FlowchartNode,
  toNode: FlowchartNode
): { d: string; labelX: number; labelY: number } {
  const fromB = getNodeBounds(fromNode);
  const toB = getNodeBounds(toNode);
  const curve = edge.curve ?? 'straight';

  if (curve === 'loop-left') {
    const startX = fromNode.x - fromB.w / 2;
    const startY = fromNode.y;
    const endX = toNode.x - toB.w / 2;
    const endY = toNode.y;
    const laneX = Math.max(24, Math.min(startX, endX) - 46 - (edge.laneOffset ?? 0));
    const r = 12;
    const goingUp = endY < startY;
    const d = goingUp
      ? [
          `M ${startX} ${startY}`,
          `L ${laneX + r} ${startY}`,
          `Q ${laneX} ${startY} ${laneX} ${startY - r}`,
          `L ${laneX} ${endY + r}`,
          `Q ${laneX} ${endY} ${laneX + r} ${endY}`,
          `L ${endX - 4} ${endY}`,
        ].join(' ')
      : [
          `M ${startX} ${startY}`,
          `L ${laneX + r} ${startY}`,
          `Q ${laneX} ${startY} ${laneX} ${startY + r}`,
          `L ${laneX} ${endY - r}`,
          `Q ${laneX} ${endY} ${laneX + r} ${endY}`,
          `L ${endX - 4} ${endY}`,
        ].join(' ');
    return {
      d,
      labelX: laneX + 4,
      labelY: (startY + endY) / 2,
    };
  }

  if (curve === 'loop-right') {
    const startX = fromNode.x + fromB.w / 2;
    const startY = fromNode.y;
    const endX = toNode.x + toB.w / 2;
    const endY = toNode.y;
    const laneX = Math.max(startX, endX) + 48 + (edge.laneOffset ?? 0);
    const r = 12;
    const goingUp = endY < startY;
    const d = goingUp
      ? [
          `M ${startX} ${startY}`,
          `L ${laneX - r} ${startY}`,
          `Q ${laneX} ${startY} ${laneX} ${startY - r}`,
          `L ${laneX} ${endY + r}`,
          `Q ${laneX} ${endY} ${laneX - r} ${endY}`,
          `L ${endX + 4} ${endY}`,
        ].join(' ')
      : [
          `M ${startX} ${startY}`,
          `L ${laneX - r} ${startY}`,
          `Q ${laneX} ${startY} ${laneX} ${startY + r}`,
          `L ${laneX} ${endY - r}`,
          `Q ${laneX} ${endY} ${laneX - r} ${endY}`,
          `L ${endX + 4} ${endY}`,
        ].join(' ');
    return {
      d,
      labelX: laneX - 4,
      labelY: (startY + endY) / 2,
    };
  }

  if (curve === 'branch-right-up') {
    const startX = fromNode.x + fromB.w / 2;
    const startY = fromNode.y;
    const endX = toNode.x;
    const endY = toNode.y + toB.h / 2 + 4;
    const r = 12;
    return {
      d: `M ${startX} ${startY} L ${endX - r} ${startY} Q ${endX} ${startY} ${endX} ${startY - r} L ${endX} ${endY}`,
      labelX: endX,
      labelY: (startY + endY) / 2 + 12,
    };
  }

  if (curve === 'branch-right') {
    const startX = fromNode.x + fromB.w / 2;
    const startY = fromNode.y;
    if (Math.abs(toNode.y - fromNode.y) < 12) {
      const endX = toNode.x - toB.w / 2 - 4;
      const endY = toNode.y;
      return {
        d: `M ${startX} ${startY} L ${endX} ${endY}`,
        labelX: (startX + endX) / 2,
        labelY: startY - 12,
      };
    }
    const endX = toNode.x;
    const endY = toNode.y - toB.h / 2 - 4;
    return {
      d: `M ${startX} ${startY} L ${endX - 12} ${startY} Q ${endX} ${startY} ${endX} ${startY + 12} L ${endX} ${endY}`,
      labelX: (startX + endX) / 2,
      labelY: startY - 12,
    };
  }

  // Straight vertical connection
  const startX = fromNode.x;
  const startY = fromNode.y + fromB.h / 2;
  const endX = toNode.x;
  const endY = toNode.y - toB.h / 2 - 4;
  return {
    d: `M ${startX} ${startY} L ${endX} ${endY}`,
    labelX: (startX + endX) / 2 + 24,
    labelY: (startY + endY) / 2,
  };
}

export const FlowchartSvg: React.FC<FlowchartSvgProps> = ({ diagram }) => {
  const uid = useId().replace(/:/g, '');
  const arrowId = `sf-arrow-${uid}`;
  const accentArrowId = `sf-arrow-accent-${uid}`;

  const nodeMap = new Map<string, FlowchartNode>();
  diagram.nodes.forEach((n) => nodeMap.set(n.id, n));

  return (
    <div className="rounded-xl border border-[#26262e] bg-[#0a0a0d] p-3 overflow-x-auto">
      <div className="flex items-center justify-between px-1 pb-2 border-b border-[#26262e]/70 mb-2">
        <span className="text-xs font-medium text-[#8a8fa3]">{diagram.title}</span>
        <span className="text-[11px] text-[#8a8fa3]">Flowchart</span>
      </div>

      <svg
        viewBox={`0 0 ${diagram.width} ${diagram.height}`}
        className="w-full max-w-[540px] h-auto mx-auto block select-none"
        role="img"
        aria-label={diagram.title}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#8a8fa3" />
          </marker>
          <marker
            id={accentArrowId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#8b75f7" />
          </marker>
          <linearGradient id={`sf-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6d7cff" />
            <stop offset="100%" stopColor="#9a6df0" />
          </linearGradient>
        </defs>

        {/* Edges & loop arrows */}
        {diagram.edges.map((edge, idx) => {
          const fromNode = nodeMap.get(edge.from);
          const toNode = nodeMap.get(edge.to);
          if (!fromNode || !toNode) return null;

          const isLoop = edge.curve === 'loop-left' || edge.curve === 'loop-right';
          const { d, labelX, labelY } = buildEdgePath(edge, fromNode, toNode);
          const labelWidth = edge.label ? Math.max(38, edge.label.length * 7 + 14) : 0;

          return (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <path
                d={d}
                fill="none"
                stroke={isLoop ? '#8b75f7' : '#5f6478'}
                strokeWidth={isLoop ? 1.85 : 1.5}
                strokeDasharray={isLoop ? '5 3' : undefined}
                markerEnd={`url(#${isLoop ? accentArrowId : arrowId})`}
              />
              {edge.label && (
                <g transform={`translate(${labelX}, ${labelY})`}>
                  <rect
                    x={-labelWidth / 2}
                    y={-10}
                    width={labelWidth}
                    height={20}
                    rx={6}
                    fill="#121217"
                    stroke={isLoop ? '#6d7cff' : '#26262e'}
                    strokeWidth={1}
                  />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill={isLoop ? '#c5beff' : '#cfd3e3'}
                    fontSize="11"
                    fontWeight="500"
                    fontFamily="system-ui, sans-serif"
                  >
                    {edge.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Nodes */}
        {diagram.nodes.map((node) => {
          const { w, h } = getNodeBounds(node);
          const halfW = w / 2;
          const halfH = h / 2;

          return (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
              {node.kind === 'decision' ? (
                <polygon
                  points={`0,${-halfH} ${halfW},0 0,${halfH} ${-halfW},0`}
                  fill="#171722"
                  stroke="#7c74f5"
                  strokeWidth={1.6}
                />
              ) : node.kind === 'start' ? (
                <rect
                  x={-halfW}
                  y={-halfH}
                  width={w}
                  height={h}
                  rx={20}
                  fill="#121217"
                  stroke={`url(#sf-grad-${uid})`}
                  strokeWidth={1.6}
                />
              ) : node.kind === 'end' ? (
                <rect
                  x={-halfW}
                  y={-halfH}
                  width={w}
                  height={h}
                  rx={20}
                  fill="#121916"
                  stroke="#3fae6a"
                  strokeWidth={1.5}
                />
              ) : (
                <rect
                  x={-halfW}
                  y={-halfH}
                  width={w}
                  height={h}
                  rx={12}
                  fill="#121217"
                  stroke="#2f313d"
                  strokeWidth={1.5}
                />
              )}

              {/* Numbered step badge */}
              {typeof node.stepNumber === 'number' && (
                <g
                  transform={`translate(${
                    node.kind === 'decision' ? -halfW + 26 : -halfW + 16
                  }, ${node.kind === 'decision' ? -halfH + 14 : 0})`}
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={10}
                    fill={`url(#sf-grad-${uid})`}
                  />
                  <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="system-ui, sans-serif"
                  >
                    {node.stepNumber}
                  </text>
                </g>
              )}

              {/* Node label */}
              <text
                x={node.kind === 'decision' ? 0 : typeof node.stepNumber === 'number' ? 10 : 0}
                y={node.sublabel ? -4 : 4}
                textAnchor="middle"
                fill="#e8eaf2"
                fontSize="12"
                fontWeight="600"
                fontFamily="system-ui, sans-serif"
              >
                {node.label}
              </text>

              {node.sublabel && (
                <text
                  x={node.kind === 'decision' ? 0 : typeof node.stepNumber === 'number' ? 10 : 0}
                  y={12}
                  textAnchor="middle"
                  fill="#8a8fa3"
                  fontSize="10.5"
                  fontFamily="system-ui, sans-serif"
                >
                  {node.sublabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
