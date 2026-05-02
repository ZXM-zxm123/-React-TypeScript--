# 智能家居控制台 Bug 修复 - 规则持久化

## 问题描述

用户保存的规则在服务器重启后全部丢失，需要将规则数据持久化。

## 修复方案

使用 SQLite 数据库作为规则的持久化存储方案。

## 修改文件

### Java 后端 (`java-backend/`)

#### 1. `pom.xml` - 更新依赖
- 添加 `spring-boot-starter-data-jpa` (JPA/Hibernate ORM 框架)
- 添加 `sqlite-jdbc` (SQLite 驱动)
- 添加 `hibernate-community-dialects` (SQLite方言支持)

#### 2. `application.yml` - 新增配置
```yaml
spring:
  datasource:
    url: jdbc:sqlite:./data/smarthome.db
    driver-class-name: org.sqlite.JDBC
  jpa:
    database-platform: org.hibernate.community.dialect.SQLiteDialect
    hibernate:
      ddl-auto: update
```

#### 3. `SmartHomeApplication.java` - 无修改 (之前已启用调度

#### 4. 新增 `RuleEntity.java` - JPA 实体类
- 使用 JSON 字段存储 `conditions` 和 `actions` 列表
- 包含所有规则字段（包括 `oneTime`、`executed`、`lastExecutedAt`、`timezone`
- 包含 `createdAt` 和 `updatedAt` 时间戳
- 提供与 `Rule` 互转的静态方法

#### 5. 新增 `RuleRepository.java` - JPA Repository
- 继承 `JpaRepository<RuleEntity, String>`
- 提供自动 CRUD 方法

#### 6. `RuleEvaluationService.java` - 规则引擎服务
- 注入 `RuleRepository` 依赖
- 启动时加载所有规则到内存
- saveRule/deleteRule 同步到数据库
- 规则执行后同步状态更新到数据库

### Node.js 后端 (`node-backend/`)

#### 1. `deviceManager.js` - 保留现有逻辑不变
- 保留本地文件存储作为备份机制

## 数据流转

```
前端 → Node.js REST API
    ↓ (内存 + 本地文件 + Redis → Redis → Java 后端
                     ↓
              Java 规则引擎
                     ↓
              SQLite 持久化 (./data/smarthome.db)
```

## 新特性

1. **双重存储机制：
- Java 后端使用 SQLite 数据库作为主要持久化方案
- Node.js 保留本地 `data/rules.json 文件作为备份

2. **启动自动加载：
- Java 服务启动时自动从 SQLite 加载所有规则

3. **实时同步更新：
- 规则保存、删除、执行状态变化都会同步更新到数据库

## 数据库结构

**表：rules**
```
id: 规则ID
name: 规则名称
conditions_json: JSON字符串，条件列表
condition_logic: AND/OR
actions_json: JSON字符串，动作列表
enabled: 是否启用
one_time: 是否一次性
executed: 是否已执行
last_executed_at: 最后执行时间
timezone: 时区
created_at: 创建时间
updated_at: 更新时间
```

## 使用方法

1. 启动服务器时数据位置
```
cd java-backend
./mvnw spring-boot:run
或
mvn spring-boot:run
```

2. 规则数据持久化到 `./data/smarthome.db` 文件
3. Node.js 端继续保持本地 JSON 文件作为备份
