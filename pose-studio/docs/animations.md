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
  - 文件：`public/animations/cc0/UAL2_Standard.glb`
  - 许可：CC0 1.0
  - 用于抱臂、点头、摇头等动作
- 本项目的骨骼命名 `mixamorig:*` 只是兼容命名约定，**不依赖 Mixamo 服务或账号**。任何流程都不要求登录 Mixamo/Adobe。

## 动作清单（16）

| 动作 ID | 中文 | 来源 | 剪辑/实现 | 循环 |
|---------|------|------|-----------|------|
| idle | 站立待机 | UAL1 | Idle_Loop | 是 |
| walk | 走路 | UAL1 | Walk_Loop | 是 |
| run | 跑步 | UAL1 | Sprint_Loop | 是 |
| sit | 坐下 | UAL1 | Sitting_Idle_Loop | 是 |
| lie | 躺下 | 程序化 | 仰卧 + 呼吸 | 是 |
| talk | 说话 | UAL1 | Idle_Talking_Loop | 是 |
| wave | 挥手 | 程序化 | 右臂举起 + 摆动 | 是 |
| nod | 点头 | UAL2 | Yes | 否 |
| shake_head | 摇头 | UAL2 | Idle_No_Loop | 是 |
| think | 托腮思考 | 程序化 | 手到脸侧 + 头部倾斜 | 是 |
| arms_crossed | 抱臂 | UAL2 | Idle_FoldArms_Loop | 是 |
| cry | 捂脸哭 | 程序化 | 双手到脸 + 低头 + 抽泣 | 是 |
| angry | 生气握拳 | 程序化 | 双拳 + 前倾 + 抖动 | 是 |
| point | 指人 | 程序化 | 右臂前伸 + 食指 | 是 |
| punch | 出拳 | UAL1 | Punch_Cross | 否 |
| hit_ground | 受击倒地 | UAL1 | Death01 | 否 |

程序化动作由 `src/three/anim/proceduralActions.ts` 生成：从默认姿势出发，用 IK 摆臂、手指手势、脊柱/头部旋转生成关键帧，再烘焙成 `.bones[...]` 轨道；不依赖任何外部账号或素材。

## 重定向原理

目标骨架是程序化 Mixamo 命名骨架（A-Pose，局部轴与世界轴在静止时对齐），源骨架是 Unreal Mannequin（T-Pose，骨骼轴向不同）。不能直接拷贝世界旋转，否则四肢会扭曲。`src/three/anim/retarget.ts` 采用：

1. **骨骼方向对齐**：对每根目标骨骼，取源骨骼到其主链子骨骼的世界方向，换算到目标父骨骼局部空间，用 `setFromUnitVectors` 把目标子骨骼的静止方向对齐到该方向。
2. **末端/无子骨回退**：Head、手指第 3 节、ToeBase 等没有可比子骨骼的末端，使用源骨骼当前世界旋转与源 rest 世界旋转的差，乘到目标 rest 世界旋转上。
3. **Hip 位移缩放**：按目标 hip 高度 / 源 pelvis rest 高度缩放 pelvis 位移，保证 1.8m / 1.68m / 1.72m / 1.2m 都能使用同一剪辑。
4. **脚底地面补偿**：
   - 烘焙阶段：Foot/ToeBase 使用目标 rest 世界旋转（避免源脚俯角压穿程序化脚网格）；每帧按 `character.getLowestFootY()` 抬高 hip 并写回 hip 位置轨道。
   - 播放阶段：`AnimationController` 在每次 `mixer.update()` 后再调用 `applyGroundCorrection` 运行时修正 hip，覆盖 crossfade 混合态；不写回轨道，不累积。
   - 地面模式：普通动作用 feet（脚部最低点）；hit_ground/lie 用 body（全身网格最低点）。lie 在程序化生成时按全身最低点 snap 到地面，避免躺姿悬空。
5. **Mixer 根节点**：重定向 clip 的轨道名是 `.bones[...]`，AnimationMixer 必须挂在 `character.body`（SkinnedMesh）上，而不是 Character/O3D 根。
6. **姿势恢复**：重定向会临时改写目标骨骼，加载器在完成后恢复 `usePoseStore` 当前姿势，再由动画接管。

## 新增一个 CC0 动作

1. 把源 GLB 放到 `public/animations/cc0/`
2. 在 `src/three/anim/boneMap.ts` 补源骨骼映射（若源骨架不同）
3. 在 `src/config/actions.ts` 添加动作配置（id、中文名、分类、源、剪辑名、是否循环）
4. 若为一次性动作，播放结束会由 `AnimationController` 触发 finished 并停在最后一帧
5. 跑 `npm run smoke:actions` 验证

## 动作来源说明

- UAL1/UAL2 均为 CC0，可商业使用、修改、分发
- nod/shake_head/arms_crossed 来自 UAL2
- wave/think/cry/angry/point/lie 为程序化动作（含呼吸/抽泣/抖动/摆臂），不依赖外部素材
- 全部动作不要求 Mixamo/Adobe 登录

## 命令行

```bash
npm run test:retarget      # 验证源 GLB → 本项目骨架的重定向与位移
npm run test:anim-ground   # 16 动作 × 4 体型（feet/body 模式）最低点 + Walk→Talk crossfade（≥ -1mm）
npm run smoke:anim         # 核心播放控制/手动捕获/重播/撤销粒度
npm run smoke:actions      # 16 个动作逐个播放并截图
```

## 导出动画到 GLB

- 导出面板可勾选 16 个动作，并把当前姿势写成 1 帧 `CurrentPose`，最多 17 条动画
- 动作片段名使用动作 ID（idle/walk/...），Blender Action Editor 直接可见
- GLTFExporter 的动画轨道名不允许冒号；导出动画时骨骼名临时 `mixamorig:Hips` → `mixamorig_Hips`，轨道名同步，导出后恢复。静态导出仍保留冒号
- 关闭「包含面部朝向块」后，导出网格从 2 个变 1 个（drawCalls 2 → 1）
- 导出会先捕获当前动画帧并暂停，`CurrentPose` 就是导出瞬间的姿势
- `npm run export:full` 生成 Node 版 17 动画样例；`npm run smoke:export` 走浏览器面板导出

Blender 验收：

```bash
blender --background --python tools/verify-blender.py -- tools/output/browser-animated.glb 17
```
