import React from 'react'
import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { Colors } from '../../constants/colors'

export type StateArtKind =
  | 'server'
  | 'offline'
  | 'busy'
  | 'empty'
  | 'none'
  | 'end'
  | 'guest'
  | 'mail'
  | 'sent'
  | 'forgot'
  | 'reset'
  | 'update'

export const ART_BOX = { width: 240, height: 176 } as const

/**
 * A listing's card, torn, with the connection cut, empty, matching nothing, seen to the end or locked; an envelope with a
 * code in it; or the card under a key, a lock or an arrow up.
 */
export function StateArt({ kind, width }: { kind: StateArtKind; width: number }) {
  return (
    <Svg width={width} height={(width * ART_BOX.height) / ART_BOX.width} viewBox={`0 0 ${ART_BOX.width} ${ART_BOX.height}`}>
      {DRAWINGS[kind]}
    </Svg>
  )
}

function Line({ x, y, width }: { x: number; y: number; width: number }) {
  return <Rect x={x} y={y} width={width} height={7} rx={3.5} fill={Colors.stateArtLine} />
}

/** The two cards behind and the one in front. An empty one has a dashed edge. */
function Cards({ isEmpty = false }: { isEmpty?: boolean }) {
  const back = { y: 34, width: 92, height: 112, rx: 16, fill: Colors.white, stroke: Colors.stateArtBack, strokeWidth: 2 }
  return (
    <>
      <G transform="rotate(-9 80 90)">
        <Rect x={42} {...back} />
      </G>
      <G transform="rotate(8 160 90)">
        <Rect x={106} {...back} />
      </G>
      <Rect
        x={68}
        y={22}
        width={104}
        height={128}
        rx={18}
        fill={Colors.white}
        stroke={isEmpty ? Colors.primary : Colors.stateArtEdge}
        strokeWidth={2.5}
        strokeDasharray={isEmpty ? '7 6' : undefined}
      />
      <Rect x={80} y={34} width={80} height={62} rx={11} fill={Colors.cardMintSurface} />
      <Line x={108} y={108} width={52} />
      <Line x={126} y={123} width={34} />
    </>
  )
}

/** The round mark on the card's corner that says what happened. */
function Mark({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <>
      <Circle cx={176} cy={136} r={23} fill={color} stroke={Colors.white} strokeWidth={6} />
      <G fill="none" stroke={Colors.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </G>
    </>
  )
}

const HALF = { fill: Colors.white, stroke: Colors.stateArtEdge, strokeWidth: 2.5, strokeLinejoin: 'round' } as const

/** An open envelope with a letter that holds a code. */
const ENVELOPE = (
  <>
    <Rect x={72} y={18} width={96} height={96} rx={14} {...HALF} />
    <Line x={98} y={34} width={54} />
    <Line x={116} y={49} width={36} />
    <Rect x={88} y={64} width={64} height={18} rx={9} fill={Colors.cardMintSurface} />
    <Path d="M102 73h.5M114 73h.5M126 73h.5M138 73h.5" stroke={Colors.primaryStrong} strokeWidth={7} strokeLinecap="round" />
    <Path d="M56 70l64 42 64-42v62a14 14 0 0 1-14 14H70a14 14 0 0 1-14-14z" {...HALF} />
    <Path d="M58 142l46-40M182 142l-46-40" stroke={Colors.stateArtEdge} strokeWidth={2.5} strokeLinecap="round" />
  </>
)

const DRAWINGS: Record<StateArtKind, React.ReactElement> = {
  server: (
    <>
      <G transform="rotate(-6 90 90) translate(-7 2)">
        <Path d="M84 22h26l-9 24 14 20-16 22 13 24-10 38H84a16 16 0 0 1-16-16V38a16 16 0 0 1 16-16z" {...HALF} />
        <Line x={78} y={108} width={20} />
        <Line x={78} y={123} width={14} />
      </G>
      <G transform="rotate(6 150 90) translate(7 2)">
        <Path d="M118 22h38a16 16 0 0 1 16 16v96a16 16 0 0 1-16 16h-46l10-38-13-24 16-22-14-20z" {...HALF} />
        <Path d="M126 36h22a10 10 0 0 1 10 10v40a10 10 0 0 1-10 10h-33l-2-8 15-22-12-18z" fill={Colors.cardMintSurface} />
        <Line x={126} y={108} width={34} />
        <Line x={134} y={123} width={26} />
      </G>
      <Mark color={Colors.error}>
        <Path d="M176 125v12M176 146v.5" />
      </Mark>
    </>
  ),
  offline: (
    <>
      <Path d="M74 138a34 34 0 0 1-3-67 52 52 0 0 1 100-8 38 38 0 0 1 1 75z" {...HALF} />
      <G fill="none" stroke={Colors.stateArtSignal} strokeWidth={8} strokeLinecap="round">
        <Path d="M82 80a54 54 0 0 1 76 0" />
        <Path d="M99 98a30 30 0 0 1 42 0" />
      </G>
      <Circle cx={120} cy={116} r={6.5} fill={Colors.primaryStrong} />
      <Path d="M90 66l62 62" stroke={Colors.white} strokeWidth={15} strokeLinecap="round" />
      <Path d="M90 66l62 62" stroke={Colors.primaryStrong} strokeWidth={7} strokeLinecap="round" />
      <Path d="M84 160h14M112 160h16M142 160h14" stroke={Colors.stateArtEdge} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  busy: (
    <>
      <Cards />
      <Mark color={Colors.stateArtWait}>
        <Path d="M176 124v12l8 5" />
      </Mark>
    </>
  ),
  empty: (
    <>
      <Cards isEmpty />
      <Mark color={Colors.primaryStrong}>
        <Path d="M176 126v20M166 136h20" />
      </Mark>
    </>
  ),
  none: (
    <>
      <Cards />
      <Mark color={Colors.stateArtNone}>
        <Path d="M168 128l16 16M184 128l-16 16" />
      </Mark>
    </>
  ),
  end: (
    <>
      <Cards />
      <Mark color={Colors.primaryStrong}>
        <Path d="M166 137l7 7 13-14" />
      </Mark>
    </>
  ),
  guest: (
    <>
      <Cards />
      <Mark color={Colors.primaryStrong}>
        <Rect x={167} y={134} width={18} height={13} rx={3} fill={Colors.white} stroke="none" />
        <Path d="M170.5 134v-4a5.5 5.5 0 0 1 11 0v4" strokeWidth={3.5} />
      </Mark>
    </>
  ),
  mail: ENVELOPE,
  sent: (
    <>
      {ENVELOPE}
      <Mark color={Colors.primaryStrong}>
        <Path d="M166 137l7 7 13-14" />
      </Mark>
    </>
  ),
  forgot: (
    <>
      <Cards />
      <Mark color={Colors.primaryStrong}>
        <Path d="M170 130a6 6 0 1 1 8 6c-2 1-2 2-2 4M176 147v.5" />
      </Mark>
    </>
  ),
  reset: (
    <>
      <Cards />
      <Mark color={Colors.primaryStrong}>
        <Path d="M166 136h.5M176 136h.5M186 136h.5" strokeWidth={6} />
      </Mark>
    </>
  ),
  update: (
    <>
      <Cards />
      <Mark color={Colors.primaryStrong}>
        <Path d="M176 147v-21M167 134l9-9 9 9" />
      </Mark>
    </>
  ),
}
