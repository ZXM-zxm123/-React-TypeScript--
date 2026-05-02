# 智能家居规则引擎 Bug 修复说明

## 问题描述
规则中的时间条件（例如"18:00 开灯"）满足后，对应的动作没有被触发。

## 修复内容

### 1. Java 后端修复

#### a. 启用定时任务调度
**文件**: `java-backend/src/main/java/com/smarthome/SmartHomeApplication.java`
- 添加 `@EnableScheduling` 注解启用 Spring 定时任务

#### b. 增强 Rule 模型
**文件**: `java-backend/src/main/java/com/smarthome/model/Rule.java`
- 新增字段：
  - `oneTime`: 是否为一次性规则
  - `executed`: 是否已执行
  - `lastExecutedAt`: 最后执行时间
  - `timezone`: 时区配置
- 新增方法：
  - `shouldExecute()`: 检查规则是否应该执行
  - `markExecuted()`: 标记规则为已执行

#### c. 规则评估服务增强
**文件**: `java-backend/src/main/java/com/smarthome/service/RuleEvaluationService.java`
- 添加 `@Scheduled(fixedRate = 60000)` 定时任务，每分钟评估一次时间条件规则
- 新增 `evaluateTimeRules()`: 专门评估时间条件的方法
- 新增 `hasTimeCondition()`: 检查规则是否包含时间条件
- 改进 `evaluateTimeCondition()`:
  - 使用 `ZonedDateTime` 处理时区（默认为 Asia/Shanghai）
  - 添加重复触发检查逻辑，同一分钟内只触发一次
  - 使用 `isSameMinute()` 进行更宽松的时间匹配
- 更新 `evaluateAllRules()`: 使用 `rule.shouldExecute()` 检查
- 添加 `isSameMinute()` 辅助方法

#### d. 时区处理
- 所有时间比较使用时区 `Asia/Shanghai`
- 使用 `ZonedDateTime` 进行时区转换

### 2. 前端修复

#### a. 类型定义增强
**文件**: `frontend/src/types/index.ts`
- 更新 `Rule` 接口，添加 `oneTime`、`executed` 等字段

#### b. 规则引擎 UI 增强
**文件**: `frontend/src/components/RuleEngine/RuleEngine.tsx`
- 添加 `oneTime` 状态管理
- 添加一次性规则复选框选项
- 保存规则时包含 `oneTime` 和 `executed` 字段

#### c. 样式增强
**文件**: `frontend/src/components/RuleEngine/RuleEngine.css`
- 添加 `.rule-options` 和 `.option-label` 样式

## 核心修复逻辑

### 定时任务评估
```java
@Scheduled(fixedRate = 60000)
public void scheduledTimeRuleEvaluation() {
    logger.debug("Scheduled time rule evaluation started");
    evaluateTimeRules();
}
```

### 避免重复触发
- 使用 `lastTimeConditionCheck` 记录上次检查时间
- 同一分钟内的 `equals` 条件只执行一次

### 一次性规则
- 一次性规则触发后标记 `executed = true`
- 使用 `shouldExecute()` 方法检查是否应该执行

## 使用说明

1. **创建时间规则**:
   - 在规则引擎中添加时间条件（例如：时间 equals 18:00）
   - 添加动作（例如：打开客厅灯）

2. **一次性规则**:
   - 勾选"一次性规则"选项
   - 触发后自动标记为已执行，不再重复触发

3. **时区**:
   - 默认使用 `Asia/Shanghai` 时区
   - 可通过 `Rule.timezone` 字段自定义时区

## 测试建议

1. 创建一个时间规则，设置时间为当前时间+1分钟
2. 观察是否正确触发
3. 使用一次性规则选项，测试是否只触发一次
4. 测试多个时间条件规则同时存在的情况
