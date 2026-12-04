export type ActionCategory = '基础' | '日常' | '情绪' | '动作'

export type ActionDefinition = {
  id: string
  label: string
  category: ActionCategory
  source: 'ual1'
  clip: string
  loop: boolean
}

export const UAL1_SOURCE = '/animations/cc0/UAL1_Standard.glb'

export const ACTIONS: ActionDefinition[] = [
  {
    id: 'idle',
    label: '站立待机',
    category: '基础',
    source: 'ual1',
    clip: 'Idle_Loop',
    loop: true,
  },
  {
    id: 'walk',
    label: '走路',
    category: '基础',
    source: 'ual1',
    clip: 'Walk_Loop',
    loop: true,
  },
  {
    id: 'run',
    label: '跑步',
    category: '基础',
    source: 'ual1',
    clip: 'Sprint_Loop',
    loop: true,
  },
  {
    id: 'talk',
    label: '说话',
    category: '日常',
    source: 'ual1',
    clip: 'Idle_Talking_Loop',
    loop: true,
  },
]

export const ACTION_CATEGORIES: ActionCategory[] = ['基础', '日常']
