import { useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Rule, Condition, Action, Device } from '../../types';
import './RuleEngine.css';

interface BlockItem {
  id: string;
  type: 'condition' | 'action';
  data: Condition | Action;
}

interface DraggableBlockProps {
  id: string;
  item: BlockItem;
  onRemove: (id: string) => void;
}

function DraggableBlock({ id, item, onRemove }: DraggableBlockProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isCondition = item.type === 'condition';
  const data = item.data as (Condition | Action);
  const label = isCondition
    ? (data as Condition).type === 'time'
      ? `时间 ${(data as Condition).operator} ${data.value}`
      : `设备状态 ${(data as Condition).operator} ${data.value}`
    : `执行: ${(data as Action).action}`;

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className={`block ${item.type}`}>
      <span className="block-icon">{isCondition ? '⚙️' : '▶️'}</span>
      <span className="block-label">{label}</span>
      <button className="block-remove" onClick={() => onRemove(id)}>×</button>
    </div>
  );
}

interface RuleBuilderProps {
  devices: Device[];
  onSave: (rule: Rule) => void;
  existingRule?: Rule;
}

export function RuleBuilder({ devices, onSave, existingRule }: RuleBuilderProps) {
  const [name, setName] = useState(existingRule?.name || '');
  const [conditions, setConditions] = useState<Condition[]>(existingRule?.conditions || []);
  const [conditionLogic, setConditionLogic] = useState<'AND' | 'OR'>(existingRule?.conditionLogic || 'AND');
  const [actions, setActions] = useState<Action[]>(existingRule?.actions || []);
  const [oneTime, setOneTime] = useState(existingRule?.oneTime || false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const allItems: BlockItem[] = [
    ...conditions.map((c, i) => ({ id: `cond-${i}`, type: 'condition' as const, data: c })),
    ...actions.map((a, i) => ({ id: `action-${i}`, type: 'action' as const, data: a })),
  ];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
  };

  const addCondition = (type: Condition['type']) => {
    const newCondition: Condition = {
      id: `cond-${Date.now()}`,
      type,
      operator: type === 'time' ? 'equals' : 'equals',
      value: type === 'time' ? '18:00' : type === 'device' ? true : true,
    };
    setConditions([...conditions, newCondition]);
  };

  const addAction = (deviceId: string, actionType: Action['command']['action']) => {
    const newAction: Action = {
      id: `action-${Date.now()}`,
      type: 'device',
      targetId: deviceId,
      command: { action: actionType },
    };
    setActions([...actions, newAction]);
  };

  const removeItem = (id: string) => {
    if (id.startsWith('cond-')) {
      setConditions(conditions.filter((_, i) => `cond-${i}` !== id));
    } else {
      setActions(actions.filter((_, i) => `action-${i}` !== id));
    }
  };

  const handleSave = () => {
    if (!name || conditions.length === 0 || actions.length === 0) return;

    const rule: Rule = {
      id: existingRule?.id || `rule-${Date.now()}`,
      name,
      conditions,
      conditionLogic,
      actions,
      enabled: true,
      oneTime,
      executed: existingRule?.executed || false,
    };
    onSave(rule);
  };

  const activeItem = allItems.find((item) => item.id === activeId);

  return (
    <div className="rule-builder">
      <div className="rule-header">
        <input
          type="text"
          className="rule-name-input"
          placeholder="规则名称..."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="rule-logic">
        <span className="logic-label">条件关系：</span>
        <button
          className={`logic-btn ${conditionLogic === 'AND' ? 'active' : ''}`}
          onClick={() => setConditionLogic('AND')}
        >
          且 (AND)
        </button>
        <button
          className={`logic-btn ${conditionLogic === 'OR' ? 'active' : ''}`}
          onClick={() => setConditionLogic('OR')}
        >
          或 (OR)
        </button>
      </div>

      <div className="rule-options">
        <label className="option-label">
          <input
            type="checkbox"
            checked={oneTime}
            onChange={(e) => setOneTime(e.target.checked)}
          />
          <span>一次性规则（触发后不再执行）</span>
        </label>
      </div>

      <div className="condition-palette">
        <span className="palette-label">添加条件：</span>
        <button onClick={() => addCondition('time')}>⏰ 时间</button>
        <button onClick={() => addCondition('device')}>📱 设备状态</button>
        <button onClick={() => addCondition('presence')}>👤 在家状态</button>
      </div>

      <div className="action-palette">
        <span className="palette-label">添加动作：</span>
        {devices.map((device) => (
          <div key={device.id} className="device-actions">
            <span className="device-name">{device.name}</span>
            <button onClick={() => addAction(device.id, 'on')}>开</button>
            <button onClick={() => addAction(device.id, 'off')}>关</button>
          </div>
        ))}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="rule-blocks">
          <div className="blocks-section">
            <h4>条件 ({conditions.length})</h4>
            <SortableContext items={allItems.filter(i => i.type === 'condition').map(i => i.id)} strategy={verticalListSortingStrategy}>
              {conditions.map((cond, i) => (
                <DraggableBlock
                  key={`cond-${i}`}
                  id={`cond-${i}`}
                  item={{ id: `cond-${i}`, type: 'condition', data: cond }}
                  onRemove={removeItem}
                />
              ))}
            </SortableContext>
          </div>

          <div className="blocks-section">
            <h4>动作 ({actions.length})</h4>
            <SortableContext items={allItems.filter(i => i.type === 'action').map(i => i.id)} strategy={verticalListSortingStrategy}>
              {actions.map((act, i) => (
                <DraggableBlock
                  key={`action-${i}`}
                  id={`action-${i}`}
                  item={{ id: `action-${i}`, type: 'action', data: act }}
                  onRemove={removeItem}
                />
              ))}
            </SortableContext>
          </div>
        </div>

        <DragOverlay>
          {activeItem && (
            <div className={`block ${activeItem.type} overlay`}>
              <span className="block-icon">{activeItem.type === 'condition' ? '⚙️' : '▶️'}</span>
              <span className="block-label">拖拽中...</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <div className="rule-actions">
        <button className="save-btn" onClick={handleSave} disabled={!name || conditions.length === 0 || actions.length === 0}>
          保存规则
        </button>
      </div>
    </div>
  );
}

interface RuleEngineProps {
  devices: Device[];
  rules: Rule[];
  onSaveRule: (rule: Rule) => void;
  onDeleteRule: (ruleId: string) => void;
}

export function RuleEngine({ devices, rules, onSaveRule, onDeleteRule }: RuleEngineProps) {
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | undefined>();

  const handleEdit = (rule: Rule) => {
    setEditingRule(rule);
    setShowBuilder(true);
  };

  const handleSave = (rule: Rule) => {
    onSaveRule(rule);
    setShowBuilder(false);
    setEditingRule(undefined);
  };

  const handleCancel = () => {
    setShowBuilder(false);
    setEditingRule(undefined);
  };

  return (
    <div className="rule-engine">
      <div className="rule-engine-header">
        <h2>规则引擎</h2>
        <button className="add-rule-btn" onClick={() => setShowBuilder(true)}>
          + 创建规则
        </button>
      </div>

      {showBuilder ? (
        <RuleBuilder devices={devices} onSave={handleSave} existingRule={editingRule} />
      ) : (
        <div className="rules-list">
          {rules.length === 0 ? (
            <div className="empty-rules">
              <p>暂无规则</p>
              <p className="hint">点击"创建规则"开始设置自动化规则</p>
            </div>
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className="rule-item">
                <div className="rule-info">
                  <span className="rule-name">{rule.name}</span>
                  <span className="rule-summary">
                    {rule.conditions.length} 个条件 {rule.conditionLogic} {rule.actions.length} 个动作
                  </span>
                </div>
                <div className="rule-controls">
                  <button onClick={() => handleEdit(rule)}>编辑</button>
                  <button onClick={() => onDeleteRule(rule.id)} className="delete-btn">删除</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showBuilder && (
        <button className="cancel-btn" onClick={handleCancel}>
          取消
        </button>
      )}
    </div>
  );
}
