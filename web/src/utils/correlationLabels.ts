/**
 * Correlation labels for a real flow of data between wants, as `stateAccess/<role>:<channel>/<key>`:
 * consumer:expose/K (the peer reads K from me), provider:expose/K (provides it to me), and :param/K the same as a
 * global parameter (exposes asGlobalParam / fromGlobalParam). Both channels are treated alike.
 */

export const FLOW_CHANNELS = ['expose', 'param'] as const;
export type FlowChannel = (typeof FLOW_CHANNELS)[number];
export type FlowRole = 'consumer' | 'provider';

const FLOW_ROLES: readonly FlowRole[] = ['consumer', 'provider'];

export interface ParsedFlowLabel {
  role: FlowRole;
  channel: FlowChannel;
  /** The bare key, e.g. "arrival_time". */
  key: string;
  /** The payload as the backend stores it, e.g. "param/arrival_time". This is
   *  the form used as an edge's fieldLabel, so it stays channel-qualified and
   *  two keys of the same name on different channels never collide. */
  field: string;
}

export function parseFlowLabel(label: string): ParsedFlowLabel | null {
  for (const role of FLOW_ROLES) {
    const rolePrefix = `stateAccess/${role}:`;
    if (!label.startsWith(rolePrefix)) continue;
    const field = label.slice(rolePrefix.length);
    for (const channel of FLOW_CHANNELS) {
      if (field.startsWith(`${channel}/`)) {
        return { role, channel, key: field.slice(channel.length + 1), field };
      }
    }
  }
  return null;
}

/** True for a label that names a data flow (either channel, either direction). */
export function isFlowLabel(label: string): boolean {
  return parseFlowLabel(label) !== null;
}

/** True when `role` matches — `'consumer'` reads as "the peer consumes from me". */
export function isFlowLabelWithRole(label: string, role: FlowRole): boolean {
  return parseFlowLabel(label)?.role === role;
}

export function hasFlowLabel(labels: string[] | undefined | null): boolean {
  return (labels ?? []).some(isFlowLabel);
}

export function hasFlowLabelWithRole(labels: string[] | undefined | null, role: FlowRole): boolean {
  return (labels ?? []).some(l => isFlowLabelWithRole(l, role));
}

/** Every flow named by a label list, from that side's point of view. */
export function flowsFromLabels(labels: string[] | undefined | null): ParsedFlowLabel[] {
  return (labels ?? []).map(parseFlowLabel).filter((p): p is ParsedFlowLabel => p !== null);
}

/**
 * Is this correlation a data relation (the only kind a road draws)? The list also holds shared constellations and
 * things named through a parameter for the jump overlay (handlers_correlation_extras). Absent kind means relation.
 */
export function isDataRelation(corr: { kind?: string }): boolean {
  return corr.kind === undefined || corr.kind === 'relation';
}
