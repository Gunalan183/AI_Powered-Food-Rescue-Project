export const TASK_FLOW = [
  'assigned',
  'accepted',
  'going_to_pickup',
  'arrived_at_pickup',
  'food_collected',
  'going_to_ngo',
  'awaiting_proof',
  'delivered',
  'completed',
] as const

export const TASK_STATUS_LABELS: Record<string, string> = {
  assigned: 'Assigned',
  accepted: 'Accepted',
  rejected: 'Rejected',
  going_to_pickup: 'Going to Pickup',
  arrived_at_pickup: 'Arrived at Pickup',
  food_collected: 'Food Collected',
  going_to_ngo: 'Going to NGO',
  awaiting_proof: 'Awaiting Proof',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const taskStatusLabel = (s: string) => TASK_STATUS_LABELS[s] ?? s

export const nextTaskStatus = (s: string): string | null => {
  const i = TASK_FLOW.indexOf(s as (typeof TASK_FLOW)[number])
  return i >= 0 && i < TASK_FLOW.length - 1 ? TASK_FLOW[i + 1] : null
}
