---
type: feedback
description: 用户没有 Mixamo/Adobe 账号，动作素材一律改用 CC0/公有领域，后续流程不得要求登录 Mixamo 或 Adobe
created: 2026-12-04
updated: 2026-12-04
occurrences: 1
graduated: false
source_skill: dev-planner
---

# 动作素材不得依赖 Mixamo/Adobe 登录

**问题描述**：
Phase 5 原计划让用户从 Mixamo 下载 4 个 FBX 动作作为前置操作。用户明确表示自己没有 Mixamo/Adobe 账号，改成使用 CC0 动作素材，并要求以后任何流程都不要要求登录 Mixamo 或 Adobe 账号。

用户原话要点：
- 没有 Mixamo / Adobe 账号
- 换 CC0 素材
- 以后也不要登录 Mixamo、Adobe 账号

**触发场景**：
dev-planner 制定 Phase 5/6 计划时，把「用户登录 Mixamo 下载 FBX」写成了交付前置步骤，没有先确认用户是否具备该账号或该素材来源是否可获取。

**影响范围**：
- Product-Spec.md：动作素材来源定义
- DEV-PLAN.md：Phase 5 / Phase 6 的用户前置操作
- docs/animations.md：素材获取说明
- 动作加载器与素材管线：需支持可替换来源

**教训/建议**：
1. 所有动作素材必须来自 CC0 / 公有领域或用户自制，不引入任何需要 Mixamo / Adobe 登录的步骤。
2. 规划阶段不得假设用户拥有第三方账号；涉及外部素材时先确认来源可获取，默认优先 CC0。
3. 动画加载器同时支持 GLB 与 FBX，素材来源保持可替换，避免绑定单一平台。
4. 后续 Spec / Plan / 文档中删除 Mixamo 相关前置操作。
