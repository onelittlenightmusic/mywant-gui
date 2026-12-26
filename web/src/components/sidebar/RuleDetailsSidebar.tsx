import React, { useState } from 'react';
import { AchievementRule, CreateRuleRequest, LEVEL_LABELS } from '@/types/achievement';
import { RuleCard } from '@/components/dashboard/RuleCard';
import { useWords } from '@/lib/i18n';
import { appWords } from '@/lib/app.i18n';
import { TabContent, TabSection, InfoRow, DetailsSidebar, InfoGrid } from './DetailsSidebar';

/** A rule: what it asks for and what it awards. */
export const RuleDetailsSidebar: React.FC<{
  rule: AchievementRule;
  onDelete?: (id: string) => void;
}> = ({ rule, onDelete }) => (
  <DetailsSidebar
    card={
      <RuleCard rule={rule} selected keepFocus onDelete={onDelete} onView={() => {}} />
    }
  >
    <TabContent>
      <TabSection title="Condition">
        <InfoGrid>
          <InfoRow label="Agent capability" value={rule.condition.agentCapability || 'any agent'} />
          <InfoRow label="Want type" value={rule.condition.wantType || 'any'} />
          <InfoRow label="Completed wants" value={`≥ ${rule.condition.completedCount}`} />
          <InfoRow label="Active" value={rule.active ? 'Yes' : 'No'} />
        </InfoGrid>
      </TabSection>
      <TabSection title="Award">
        <InfoGrid>
          <InfoRow label="Title" value={rule.award.title} />
          <InfoRow label="Level" value={LEVEL_LABELS[rule.award.level] ?? 'Bronze'} />
          <InfoRow label="Category" value={rule.award.category} />
          <InfoRow label="Unlocks" value={rule.award.unlocksCapability || '—'} />
        </InfoGrid>
        {rule.award.description && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{rule.award.description}</p>}
      </TabSection>
      <p className="text-xs text-gray-400 font-mono">{rule.id}</p>
    </TabContent>
  </DetailsSidebar>
);

const EMPTY_RULE: CreateRuleRequest = {
  active: true,
  condition: { completedCount: 1 },
  award: { title: '', level: 1, category: 'execution' },
};

const inputClass = 'w-full text-sm border border-gray-300 dark:border-gray-600 rounded-sm px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100';
const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block">
    <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</span>
    {children}
  </label>
);

/** A new rule, in the panel the "+ Add Rule" card opens. */
export const NewRuleForm: React.FC<{
  onCreate: (rule: CreateRuleRequest) => Promise<void> | void;
  onCancel: () => void;
}> = ({ onCreate, onCancel }) => {
  const tr = useWords(appWords);
  const [r, setR] = useState<CreateRuleRequest>(EMPTY_RULE);
  const cond = (patch: Partial<CreateRuleRequest['condition']>) => setR(x => ({ ...x, condition: { ...x.condition, ...patch } }));
  const award = (patch: Partial<CreateRuleRequest['award']>) => setR(x => ({ ...x, award: { ...x.award, ...patch } }));
  const ready = !!r.award.title && r.condition.completedCount > 0;
  return (
    <div className="h-full overflow-y-auto">
      <TabContent>
        <TabSection title="Condition">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Agent capability (optional)">
              <input className={inputClass} placeholder="e.g. hotel_agency" value={r.condition.agentCapability ?? ''} onChange={e => cond({ agentCapability: e.target.value })} />
            </Field>
            <Field label="Completed count">
              <input type="number" min={1} className={inputClass} value={r.condition.completedCount} onChange={e => cond({ completedCount: Number(e.target.value) })} />
            </Field>
          </div>
        </TabSection>
        <TabSection title="Award">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Title">
              <input className={inputClass} placeholder={tr.achievementExample} value={r.award.title} onChange={e => award({ title: e.target.value })} />
            </Field>
            <Field label="Unlocks capability (optional)">
              <input className={inputClass} placeholder="e.g. hotel_expert" value={r.award.unlocksCapability ?? ''} onChange={e => award({ unlocksCapability: e.target.value })} />
            </Field>
            <Field label="Level">
              <select className={inputClass} value={r.award.level} onChange={e => award({ level: Number(e.target.value) })}>
                <option value={1}>🥉 Bronze</option>
                <option value={2}>🥈 Silver</option>
                <option value={3}>🥇 Gold</option>
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={r.award.category} onChange={e => award({ category: e.target.value })}>
                <option value="execution">execution</option>
                <option value="quality">quality</option>
                <option value="specialization">specialization</option>
              </select>
            </Field>
          </div>
        </TabSection>
        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} className="text-sm px-3 py-1.5 border rounded-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
          <button disabled={!ready} onClick={() => onCreate(r)} className="text-sm px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-sm">Create</button>
        </div>
      </TabContent>
    </div>
  );
};
