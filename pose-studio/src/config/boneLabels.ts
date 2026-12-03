const CORE_LABELS: Record<string, string> = {
  Hips: '髋部',
  Spine: '腰部',
  Spine1: '腹部',
  Spine2: '胸部',
  Neck: '颈部',
  Head: '头部',
  Shoulder: '锁骨',
  Arm: '上臂',
  ForeArm: '前臂',
  Hand: '手',
  UpLeg: '大腿',
  Leg: '小腿',
  Foot: '脚',
  ToeBase: '脚趾',
}

const FINGER_LABELS: Record<string, string> = {
  Thumb: '拇指',
  Index: '食指',
  Middle: '中指',
  Ring: '无名指',
  Pinky: '小指',
}

const PREFIX = 'mixamorig:'

export function boneLabel(name: string): string {
  const short = name.startsWith(PREFIX) ? name.slice(PREFIX.length) : name

  if (CORE_LABELS[short]) {
    return CORE_LABELS[short]
  }

  const finger = short.match(
    /^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)([123])$/,
  )
  if (finger) {
    const side = finger[1] === 'Left' ? '左' : '右'
    return `${side}手${FINGER_LABELS[finger[2]]}${finger[3]}`
  }

  const sideMatch = short.match(/^(Left|Right)(.+)$/)
  if (sideMatch) {
    const side = sideMatch[1] === 'Left' ? '左' : '右'
    const core = CORE_LABELS[sideMatch[2]] ?? sideMatch[2]
    return `${side}${core}`
  }

  return short
}
