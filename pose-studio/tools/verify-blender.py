"""Import a GLB into Blender and verify character structure.

Usage:
  blender --background --python tools/verify-blender.py -- tools/output/character-male.glb
"""

import sys

import bpy

EXPECTED_BONES = 52


def main() -> int:
    argv = sys.argv
    if "--" not in argv:
        print("[verify] usage: blender --background --python tools/verify-blender.py -- <file.glb>")
        return 2

    args = argv[argv.index("--") + 1 :]
    if not args:
        print("[verify] missing GLB path")
        return 2

    path = args[0]
    expected_actions = None
    if len(args) > 1:
        try:
            expected_actions = int(args[1])
        except ValueError:
            expected_actions = None

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    armatures = [obj for obj in bpy.data.objects if obj.type == "ARMATURE"]
    empties = [obj for obj in bpy.data.objects if obj.type == "EMPTY"]
    character_meshes = [obj for obj in meshes if obj.find_armature() is not None]
    extra_meshes = [obj for obj in meshes if obj.find_armature() is None]
    bones = sum(len(armature.data.bones) for armature in armatures)
    mesh_names = {obj.name for obj in character_meshes}

    print(
        f"[verify] character_meshes={len(character_meshes)} "
        f"extra_meshes={len(extra_meshes)} armatures={len(armatures)} "
        f"bones={bones}"
    )
    print(f"[verify] empties={[obj.name for obj in empties]}")

    for mesh in character_meshes:
        print(
            f"  mesh: {mesh.name} verts={len(mesh.data.vertices)} "
            f"armature={mesh.find_armature().name}"
        )
    for mesh in extra_meshes:
        print(f"  extra mesh (importer helper): {mesh.name} verts={len(mesh.data.vertices)}")

    for armature in armatures:
        print(f"  armature: {armature.name} bones={len(armature.data.bones)}")

    actions = list(bpy.data.actions)
    print(f"[verify] actions={len(actions)}")
    for action in actions:
        print(f"  action: {action.name}")

    failures = []
    if len(armatures) != 1:
        failures.append(f"expected 1 armature, got {len(armatures)}")
    if bones != EXPECTED_BONES:
        failures.append(f"expected {EXPECTED_BONES} bones, got {bones}")
    if not any(name.startswith("Body") for name in mesh_names):
        failures.append("missing Body mesh")
    if not any(name.startswith("FaceMarker") for name in mesh_names):
        failures.append("missing FaceMarker mesh")
    if armatures and not armatures[0].name.startswith("Armature"):
        failures.append(f"armature not named Armature: {armatures[0].name}")
    if not any(obj.name.startswith("Character") for obj in empties):
        failures.append("missing Character root empty")
    if expected_actions is not None and len(actions) != expected_actions:
        failures.append(
            f"expected {expected_actions} actions, got {len(actions)}"
        )

    if failures:
        for failure in failures:
            print(f"[verify] FAILED: {failure}")
        return 1

    print("[verify] OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
