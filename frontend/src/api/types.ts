export const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as const;
export type Stage = (typeof STAGES)[number];
export const CONTACT_STATUSES = ["lead", "qualified", "customer"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export type ActivityType = "note" | "call" | "email" | "stage_change";

export interface Organization {
  id: number;
  name: string;
  website: string;
  industry: string;
  notes: string;
  contact_count: number;
  open_deal_count: number;
}
export interface OrganizationDetail extends Organization {
  contacts: Contact[];
  deals: Deal[];
}
export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string;
  job_title: string;
  organization_id: number;
  organization_name: string;
  status: ContactStatus;
}
export interface ContactDetail extends Contact {
  deals: Deal[];
}
export interface Deal {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string;
  position: number;
  late: boolean;
}
export interface Activity {
  id: number;
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  follow_up_done: boolean;
  parent_type: "contact" | "deal";
  parent_id: number;
  parent_name: string;
  overdue: boolean;
}
export interface FollowUp extends Activity {
  days_from_today: number;
}
export interface Dashboard {
  today: string;
  tiles: { open_pipeline: number; expected_revenue: number; revenue_won: number; deals_won: number };
  monthly: { month: string; label: string; revenue: number; deals: number }[];
  funnel: { stage: Stage; value: number; count: number }[];
  stages: { stage: Stage; value: number; expected: number; count: number }[];
  recent_activity: Activity[];
  follow_ups: FollowUp[];
  overdue_count: number;
}
export interface OrganizationImpact { name: string; contacts: number; deals: number; activities: number }
export interface ContactImpact { name: string; activities: number; deals: number }
export interface DealImpact { name: string; activities: number }
