# 动画素材与重定向说明

## 素材来源

- **Quaternius Universal Animation Library（UAL1）**
  - 来源页面：https://quaternius.itch.io/universal-animation-library
  - 文件：`public/animations/cc0/UAL1_Standard.glb`
  - 许可：CC0 1.0，可商业使用、修改、分发，无需署名
  - 许可原文：`public/animations/cc0/LICENSE-UAL1.txt`
  - 源骨架：Unreal Mannequin（65 根骨骼，含手指），T-Pose
- **Quaternius Universal Animation Library 2（UAL2）**
  - 来源页面：https://quaternius.itch.io/universal-animation-library-2
  - 计划文件：`public/animations/cc0/UAL2_Standard.glb`
  - 许可：CC0 1.0
  - Phase 6 使用，用于补齐抱臂、点头、摇头、躺下等动作
- 本项目的骨骼命名 `mixamorig:*` 只是兼容命名约定，**不依赖 Mixamo 服务或账号**。任何流程都不要求登录 Mixamo/Adobe。

## 已接入动作（Phase 5）

| 动作 ID | 中文 | 源剪辑 | 循环 |
|---------|------|--------|------|
| idle | 站立待机 | `Idle_Loop` | 是 |
| walk | 走路 | `Walk_Loop` | 是 |
| run | 跑步 | `Sprint_Loop` | 是 |
| talk | 说话 | `Idle_Talking_Loop` | 是 |

动作定义在 `src/config/actions.ts`。

## 重定向原理

目标骨架是程序化 Mixamo 命名骨架（A-Pose，局部轴与世界轴在静止时对齐），源骨架是 Unreal Mannequin（T-Pose，骨骼轴向不同）。不能直接拷贝世界旋转，否则四肢会扭曲。`src/three/anim/retarget.ts` 采用：

1. **骨骼方向对齐**：对每根目标骨骼，取源骨骼到其主链子骨骼的世界方向，换算到目标父骨骼局部空间，用 `setFromUnitVectors` 把目标子骨骼的静止方向对齐到该方向。
2. **末端/无子骨回退**：Head、手指第 3 节、ToeBase 等没有可比子骨骼的末端，使用源骨骼当前世界旋转与源 rest 世界旋转的差，乘到目标 rest 世界旋转上。
3. **Hip 位移缩放**：按目标 hip 高度 / 源 pelvis rest 高度缩放 pelvis 位移，保证 1.8m / 1.68m / 1.72m / 1.2m 都能使用同一剪辑。
4. **脚底地面补偿**：
   - 烘焙阶段：Foot/ToeBase 使用目标 rest 世界旋转（避免源脚俯角压穿程序化脚网格）；每帧按 `character.getLowestFootY()` 抬高 hip 并写回 hip 位置轨道。
   - 播放阶段：`AnimationController` 在每次 `mixer.update()` 后再调用 `applyGroundCorrection` 运行时修正 hip，覆盖 crossfade 混合态；不写回轨道，不累积。
5. **Mixer 根节点**：重定向 clip 的轨道名是 `.bones[...]`，AnimationMixer 必须挂在 `character.body`（SkinnedMesh）上，而不是 Character/O3D 根。
6. **姿势恢复**：重定向会临时改写目标骨骼，加载器在完成后恢复 `usePoseStore` 当前姿势，再由动画接管。

## 新增一个 CC0 动作

1. 把源 GLB 放到 `public/animations/cc0/`
2. 在 `src/three/anim/boneMap.ts` 补源骨骼映射（若源骨架不同）
3. 在 `src/config/actions.ts` 添加动作配置（id、中文名、分类、源、剪辑名、是否循环）
4. 若为一次性动作，播放结束会由 `AnimationController` 触发 finished 并停在最后一帧
5. 跑 `npm run smoke:anim` 验证

## Phase 6 计划

- UAL1：sit(Sitting_Idle_Loop)、nod(Yes)、shake_head(Idle_No_Loop)、punch(Punch_Cross/Punch_Jab)、hit_ground(Death01/Hit_Knockback)
- UAL2：lie(LayToIdle)、arms_crossed(Idle_FoldArms_Loop)
- UAL1/2 没有的 wave/think/cry/angry/point：用程序化 AnimationClip（关键帧或 IK 摆姿）实现
- 不引入 Mixamo/Adobe 登录

## 命令行

```bash
npm run test:retarget      # 验证源 GLB → 本项目骨架的重定向与位移
npm run test:anim-ground   # 4 体型 × 4 剪辑脚部网格最低点 + Walk→Talk crossfade（≥ -1mm）
npm run smoke:anim         # 浏览器播放/暂停/跳转/切换/手动编辑捕获/重播/撤销粒度
```
