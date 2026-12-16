export const DONATION_STATUS_OPTIONS = [
  { value: 'pending_assessment', label: 'Pending Assessment' },
  { value: 'available', label: 'Available' },
  { value: 'matched', label: 'Matched' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'volunteer_assigned', label: 'Volunteer Assigned' },
  { value: 'pickup_in_progress', label: 'Pickup in Progress' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' },
] as const

export type DonationStatusValue = (typeof DONATION_STATUS_OPTIONS)[number]['value']

const labelMap = new Map(DONATION_STATUS_OPTIONS.map((o) => [o.value, o.label]))

export const donationStatusLabel = (status: string) => labelMap.get(status as DonationStatusValue) ?? status

export const EDITABLE_STATUSES = ['pending_assessment', 'available']
export const CANCELLABLE_STATUSES = ['pending_assessment', 'available', 'matched']

export const formatDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
