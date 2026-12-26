import React, { useMemo, useEffect } from 'react';
import { AgentResponse } from '@/types/agent';
import { AgentCard } from './AgentCard';
import { CardGrid, EmptyCards } from '@/components/common/CardGrid';
import { useStable } from '@/hooks/useStable';

interface AgentGridProps {
  agents: AgentResponse[];
  loading: boolean;
  searchQuery: string;
  typeFilters: ('do' | 'monitor' | 'think')[];
  selectedAgent?: AgentResponse | null;
  onViewAgent: (agent: AgentResponse) => void;
  onEditAgent: (agent: AgentResponse) => void;
  onDeleteAgent: (agent: AgentResponse) => void;
  onGetFilteredAgents?: (agents: AgentResponse[]) => void;
  /** Forwarded to the grid div so the parent can detect column count via useGridCols. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
}

export const AgentGrid: React.FC<AgentGridProps> = ({
  agents,
  loading,
  searchQuery,
  typeFilters,
  selectedAgent,
  onViewAgent,
  onEditAgent,
  onDeleteAgent,
  onGetFilteredAgents,
  gridRef,
}) => {
  const filteredAgents = useMemo(() => {
    return agents.filter(agent => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const agentName = agent.name || '';
        const agentType = agent.type || '';
        const capabilities = agent.capabilities || [];
        const uses = agent.uses || [];

        const matchesSearch =
          agentName.toLowerCase().includes(query) ||
          agentType.toLowerCase().includes(query) ||
          capabilities.some(cap => cap.toLowerCase().includes(query)) ||
          uses.some(use => use.toLowerCase().includes(query));

        if (!matchesSearch) return false;
      }

      // Type filter
      if (typeFilters.length > 0) {
        if (!typeFilters.includes(agent.type)) return false;
      }

      return true;
    }).sort((a, b) => {
      // Sort by name to ensure consistent ordering
      const nameA = a.name || '';
      const nameB = b.name || '';
      return nameA.localeCompare(nameB);
    });
  }, [agents, searchQuery, typeFilters]);

  // Notify parent of filtered agents for keyboard navigation
  useEffect(() => {
    onGetFilteredAgents?.(filteredAgents);
  }, [filteredAgents, onGetFilteredAgents]);

  // Stable, so each card keeps its memo (CardGrid deps).
  const s_onDeleteAgent = useStable(onDeleteAgent);
  const s_onEditAgent = useStable(onEditAgent);
  const s_onViewAgent = useStable(onViewAgent);
  return (
    <CardGrid
      items={filteredAgents}
      idOf={a => a.name}
      selectedId={selectedAgent?.name ?? null}
      gridRef={gridRef}
      loading={loading}
      loadingText="Loading agents..."
      empty={agents.length === 0
        ? <EmptyCards title="No agents yet" hint="Get started by creating your first agent." />
        : <EmptyCards kind="nomatch" title="No matches found" hint="No agents match your current search and filter criteria." />}
      render={(agent, selected) => (
        <AgentCard agent={agent} selected={selected} onView={s_onViewAgent} onEdit={s_onEditAgent} onDelete={s_onDeleteAgent} />
      )}
      deps={[]}
    />
  );
};