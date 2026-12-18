import { motion } from 'framer-motion'
import { MousePointerClick } from 'lucide-react'
import type { BugScenario, GraphNode } from '../types/agent'

interface DependencyGraphProps {
  scenario: BugScenario
  isHealed: boolean
  isPatching: boolean
  onSelectFile: (path: string) => void
}

function getNodeColor(kind: GraphNode['kind'], isHealed: boolean, isPatching: boolean) {
  if (kind === 'bug') {
    if (isHealed) return { stroke: '#10F4A0', fill: 'rgba(16,244,160,0.12)', text: '#10F4A0', glow: 'rgba(16,244,160,0.45)' }
    if (isPatching) return { stroke: '#FBBF24', fill: 'rgba(251,191,36,0.12)', text: '#FCD34D', glow: 'rgba(251,191,36,0.45)' }
    return { stroke: '#FF4D6D', fill: 'rgba(255,77,109,0.14)', text: '#FDA4AF', glow: 'rgba(255,77,109,0.5)' }
  }
  if (kind === 'test') {
    return isHealed
      ? { stroke: '#10F4A0', fill: 'rgba(16,244,160,0.1)', text: '#6EE7B7', glow: 'rgba(16,244,160,0.35)' }
      : { stroke: '#FBBF24', fill: 'rgba(251,191,36,0.08)', text: '#FDE68A', glow: 'rgba(251,191,36,0.28)' }
  }
  if (kind === 'store') {
    return { stroke: '#38BDF8', fill: 'rgba(56,189,248,0.1)', text: '#7DD3FC', glow: 'rgba(56,189,248,0.3)' }
  }
  return { stroke: 'rgba(255,255,255,0.22)', fill: 'rgba(255,255,255,0.04)', text: '#E2E8F0', glow: 'rgba(56,189,248,0.18)' }
}

export function DependencyGraph({
  scenario,
  isHealed,
  isPatching,
  onSelectFile,
}: DependencyGraphProps) {
  const nodeMap = new Map(scenario.graphNodes.map((n) => [n.id, n]))

  return (
    <div className="relative flex h-full min-h-[360px] flex-col items-center justify-center overflow-hidden bg-grid-observatory p-6">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-4 text-[10.5px] font-mono text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${isHealed ? 'bg-[#10F4A0]' : 'bg-[#FF4D6D]'}`} />
          {isHealed ? 'Healed Call Path' : 'Fault Blast Radius'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
          Shared State / Store
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <MousePointerClick className="h-3 w-3" />
          Click any file node to inspect diff
        </span>
      </div>

      <svg
        viewBox="0 0 760 255"
        className="w-full max-w-[780px] drop-shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="arrow-mint"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10F4A0" />
          </marker>
          <marker
            id="arrow-red"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#FF4D6D" />
          </marker>
          <marker
            id="arrow-dim"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* Edges */}
        {scenario.graphEdges.map((edge, idx) => {
          const from = nodeMap.get(edge.from)
          const to = nodeMap.get(edge.to)
          if (!from || !to) return null

          const dx = to.x - from.x
          const cx1 = from.x + dx * 0.45
          const cy1 = from.y
          const cx2 = from.x + dx * 0.55
          const cy2 = to.y
          const path = `M ${from.x + 62} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x - 66} ${to.y}`

          const isFault = edge.faultPath
          const stroke = isFault
            ? isHealed
              ? '#10F4A0'
              : isPatching
                ? '#FBBF24'
                : '#FF4D6D'
            : '#38BDF8'
          const marker = isFault
            ? isHealed
              ? 'url(#arrow-mint)'
              : 'url(#arrow-red)'
            : 'url(#arrow-dim)'

          const midX = (from.x + to.x) / 2
          const midY = (from.y + to.y) / 2 - 10

          return (
            <g key={idx}>
              <path
                d={path}
                fill="none"
                stroke={stroke}
                strokeOpacity="0.2"
                strokeWidth="5"
              />
              <path
                d={path}
                fill="none"
                stroke={stroke}
                strokeWidth={isFault ? '2' : '1.4'}
                strokeOpacity={isFault ? '0.9' : '0.6'}
                markerEnd={marker}
                className={isFault ? 'edge-flow' : 'edge-flow-slow'}
              />
              {edge.label && (
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-36"
                    y="-10"
                    width="72"
                    height="17"
                    rx="5"
                    fill="#0A0D14"
                    stroke={stroke}
                    strokeOpacity="0.3"
                    strokeWidth="0.8"
                  />
                  <text
                    textAnchor="middle"
                    y="2"
                    fill={stroke}
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {edge.label}
                  </text>
                </g>
              )}
            </g>
          )
        })}

        {/* Nodes */}
        {scenario.graphNodes.map((node) => {
          const c = getNodeColor(node.kind, isHealed, isPatching)
          const clickable = Boolean(node.filePath)
          return (
            <motion.g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              whileHover={{ scale: 1.04 }}
              style={{ cursor: clickable ? 'pointer' : 'default' }}
              onClick={() => node.filePath && onSelectFile(node.filePath)}
            >
              {node.kind === 'bug' && !isHealed && (
                <rect
                  x="-68"
                  y="-30"
                  width="136"
                  height="60"
                  rx="14"
                  fill="none"
                  stroke={c.stroke}
                  strokeWidth="1.5"
                  opacity="0.35"
                  filter="url(#softGlow)"
                >
                  <animate
                    attributeName="opacity"
                    values="0.2;0.6;0.2"
                    dur="1.8s"
                    repeatCount="indefinite"
                  />
                </rect>
              )}
              <rect
                x="-64"
                y="-26"
                width="128"
                height="52"
                rx="12"
                fill="#0B0F17"
                stroke={c.stroke}
                strokeWidth="1.5"
              />
              <rect
                x="-64"
                y="-26"
                width="128"
                height="52"
                rx="12"
                fill={c.fill}
              />
              <text
                textAnchor="middle"
                y="-4"
                fill="#F8FAFC"
                fontSize="11.5"
                fontFamily="Space Grotesk, sans-serif"
                fontWeight="700"
              >
                {node.label}
              </text>
              <text
                textAnchor="middle"
                y="13"
                fill={c.text}
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.sublabel}
              </text>
            </motion.g>
          )
        })}
      </svg>

      {/* Callout */}
      <div className="mt-4 max-w-lg rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-2.5 text-center text-xs text-slate-400">
        {isHealed ? (
          <>
            <span className="font-semibold text-[#10F4A0]">Blast radius neutralized.</span>{' '}
            All fault edges verified green inside the live browser test sandbox.
          </>
        ) : (
          <>
            GPT-6.3 Astra traced{' '}
            <span className="font-mono text-[#FDA4AF]">{scenario.contextTokens.toLocaleString()}</span>{' '}
            context tokens across{' '}
            <span className="font-mono text-white">{scenario.files.length}</span> linked modules to isolate{' '}
            <span className="font-mono text-[#7DD3FC]">{scenario.affectedFile}</span>.
          </>
        )}
      </div>
    </div>
  )
}
