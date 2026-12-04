export type ActionCategory = '基础' | '日常' | '情绪' | '动作'

export type ActionSource = 'ual1' | 'ual2' | 'procedural'

export type ActionDefinition = {
  id: string
  label: string
  category: ActionCategory
  source: ActionSource
  clip?: string
  loop: boolean
  groundMode?: 'feet' | 'body'
}

export const SOURCE_URLS: Record<'ual1' | 'ual2', string> = {
  ual1: '/animations/cc0/UAL1_Standard.glb',
  ual2: '/animations/cc0/UAL2_Standard.glb',
}

export const ACTIONS: ActionDefinition[] = [
  { id: 'idle', label: '站立待机', category: '基础', source: 'ual1', clip: 'Idle_Loop', loop: true },
  { id: 'walk', label: '走路', category: '基础', source: 'ual1', clip: 'Walk_Loop', loop: true },
  { id: 'run', label: '跑步', category: '基础', source: 'ual1', clip: 'Sprint_Loop', loop: true },
  { id: 'sit', label: '坐下', category: '日常', source: 'ual1', clip: 'Sitting_Idle_Loop', loop: true },
  { id: 'lie', label: '躺下', category: '日常', source: 'procedural', loop: true, groundMode: 'body' },
  { id: 'talk', label: '说话', category: '日常', source: 'ual1', clip: 'Idle_Talking_Loop', loop: true },
  { id: 'wave', label: '挥手', category: '日常', source: 'procedural', loop: true },
  { id: 'nod', label: '点头', category: '日常', source: 'ual2', clip: 'Yes', loop: false },
  { id: 'shake_head', label: '摇头', category: '日常', source: 'ual2', clip: 'Idle_No_Loop', loop: true },
  { id: 'think', label: '托腮思考', category: '情绪', source: 'procedural', loop: true },
  { id: 'arms_crossed', label: '抱臂', category: '情绪', source: 'ual2', clip: 'Idle_FoldArms_Loop', loop: true },
  { id: 'cry', label: '捂脸哭', category: '情绪', source: 'procedural', loop: true },
  { id: 'angry', label: '生气握拳', category: '情绪', source: 'procedural', loop: true },
  { id: 'point', label: '指人', category: '情绪', source: 'procedural', loop: true },
  { id: 'punch', label: '出拳', category: '动作', source: 'ual1', clip: 'Punch_Cross', loop: false },
  { id: 'hit_ground', label: '受击倒地', category: '动作', source: 'ual1', clip: 'Death01', loop: false, groundMode: 'body' },
]

export const ACTION_CATEGORIES: ActionCategory[] = [
  '基础',
  '日常',
  '情绪',
  '动作',
]
