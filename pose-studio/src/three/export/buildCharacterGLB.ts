import { Bone, SkinnedMesh } from 'three'
import type { AnimationClip, Object3D } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { validateExport } from './animations'

type RenamedBone = {
  bone: Bone
  originalName: string
}

function sanitizeBoneNames(root: Object3D): RenamedBone[] {
  const renamed: RenamedBone[] = []
  root.traverse((object) => {
    if (object instanceof Bone && object.name.includes(':')) {
      renamed.push({ bone: object, originalName: object.name })
      object.name = object.name.replace(/:/g, '_')
    }
  })
  return renamed
}

export async function buildCharacterGLB(
  root: Object3D,
  animations: AnimationClip[] = [],
): Promise<ArrayBuffer> {
  const renamed =
    animations.length > 0 ? sanitizeBoneNames(root) : []

  try {
    const errors = validateExport(root, animations)
    if (errors.length > 0) {
      throw new Error(`导出前校验失败：${errors.join('；')}`)
    }

    let skinnedMeshCount = 0
    root.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        skinnedMeshCount += 1
      }
    })

    if (skinnedMeshCount === 0) {
      throw new Error('导出失败：场景中没有可导出的蒙皮网格')
    }

    root.updateMatrixWorld(true)

    // Export the Character group itself so the GLB keeps the spec-required
    // root node name. The validator warns that skinned mesh nodes are not scene
    // roots; the parent transform is identity, so the warning is benign and
    // Blender imports the Character -> Armature hierarchy correctly.
    const exporter = new GLTFExporter()
    const result = await exporter.parseAsync(root, {
      binary: true,
      onlyVisible: true,
      includeCustomExtensions: false,
      animations,
    })

    if (!(result instanceof ArrayBuffer)) {
      throw new Error('GLB 导出失败：未返回二进制数据')
    }

    return result
  } finally {
    for (const entry of renamed) {
      entry.bone.name = entry.originalName
    }
  }
}
