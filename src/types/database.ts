// EKU Connect Database Types
// Auto-generated from supabase/migrations/001_initial_schema.sql

// ============================================
// ENUMS
// ============================================

export type UserRole =
  | 'super_admin'
  | 'regional_admin'
  | 'zone_admin'
  | 'branch_admin'
  | 'canvasser';

export type IssueCategory =
  | 'adolescent_pregnancy'
  | 'clean_water'
  | 'child_abuse'
  | 'crime'
  | 'domestic_violence'
  | 'drug_use'
  | 'electricity'
  | 'housing'
  | 'unemployment'
  | 'roads'
  | 'other';

export type VolunteerAvailability =
  | 'registration_weekend'
  | 'election_campaigning'
  | 'election_day'
  | 'all';

export type SmsCampaignStatus =
  | 'draft'
  | 'scheduled'
  | 'sending'
  | 'sent'
  | 'failed';

export type SmsRecipientStatus =
  | 'pending'
  | 'delivered'
  | 'failed';

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'both';

export type SocialPostStatus =
  | 'draft'
  | 'scheduled'
  | 'published'
  | 'failed';

export type AuditAction =
  | 'view'
  | 'create'
  | 'update'
  | 'delete'
  | 'export'
  | 'login'
  | 'logout';

export type DeletionRequestStatus =
  | 'pending'
  | 'processing'
  | 'completed';

// ============================================
// TABLE ROW TYPES
// ============================================

export interface Region {
  id: string;
  name: string;
  created_at: string;
}

export interface Zone {
  id: string;
  region_id: string;
  name: string;
  created_at: string;
}

export interface Ward {
  id: string;
  zone_id: string;
  ward_number: number;
  name: string;
  created_at: string;
}

export interface Branch {
  id: string;
  ward_id: string;
  name: string;
  created_at: string;
}

export interface VotingDistrict {
  id: string;
  ward_id: string;
  vd_code: string;
  name: string;
  location: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  branch_id: string | null;
  ward_id: string | null;
  zone_id: string | null;
  phone: string | null;
  created_at: string;
}

export interface Voter {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  home_address: string | null;
  township: string | null;
  ward_id: string | null;
  voting_district_id: string | null;
  is_registered_voter: boolean | null;
  branch_member: boolean | null;
  consent_given: boolean;
  consent_timestamp: string | null;
  consent_ip: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommunityIssue {
  id: string;
  voter_id: string;
  ward_id: string | null;
  issue_category: IssueCategory;
  notes: string | null;
  created_at: string;
}

export interface Volunteer {
  id: string;
  voter_id: string;
  availability: VolunteerAvailability;
  skills: string | null;
  notes: string | null;
  created_at: string;
}

export interface SmsCampaign {
  id: string;
  name: string;
  message: string;
  created_by: string | null;
  target_ward_id: string | null;
  target_zone_id: string | null;
  target_region_id: string | null;
  status: SmsCampaignStatus;
  scheduled_at: string | null;
  sent_at: string | null;
  recipient_count: number | null;
  delivered_count: number | null;
  failed_count: number | null;
  created_at: string;
}

export interface SmsRecipient {
  id: string;
  campaign_id: string;
  voter_id: string | null;
  phone: string;
  status: SmsRecipientStatus;
  external_id: string | null;
  created_at: string;
}

export interface SocialAccount {
  id: string;
  branch_id: string | null;
  platform: SocialPlatform;
  page_id: string | null;
  page_name: string | null;
  access_token: string | null;
  created_at: string;
}

export interface SocialPost {
  id: string;
  created_by: string | null;
  branch_id: string | null;
  ward_id: string | null;
  zone_id: string | null;
  platform: SocialPlatform;
  content: string;
  image_url: string | null;
  status: SocialPostStatus;
  scheduled_at: string | null;
  published_at: string | null;
  fb_post_id: string | null;
  ig_post_id: string | null;
  reach: number | null;
  impressions: number | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: AuditAction;
  table_name: string | null;
  record_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface DataDeletionRequest {
  id: string;
  voter_id: string | null;
  requested_by_name: string;
  requested_by_phone: string | null;
  requested_by_email: string | null;
  status: DeletionRequestStatus;
  notes: string | null;
  requested_at: string;
  completed_at: string | null;
}

export interface ConsentRecord {
  id: string;
  voter_id: string;
  consent_given: boolean;
  consent_type: string | null;
  ip_address: string | null;
  user_agent: string | null;
  timestamp: string;
}

// ============================================
// DATABASE TYPE (Supabase conventions)
// ============================================

export interface Database {
  public: {
    Tables: {
      regions: {
        Row: Region;
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      zones: {
        Row: Zone;
        Insert: {
          id?: string;
          region_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          region_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'zones_region_id_fkey';
            columns: ['region_id'];
            isOneToOne: false;
            referencedRelation: 'regions';
            referencedColumns: ['id'];
          },
        ];
      };
      wards: {
        Row: Ward;
        Insert: {
          id?: string;
          zone_id: string;
          ward_number: number;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          zone_id?: string;
          ward_number?: number;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wards_zone_id_fkey';
            columns: ['zone_id'];
            isOneToOne: false;
            referencedRelation: 'zones';
            referencedColumns: ['id'];
          },
        ];
      };
      branches: {
        Row: Branch;
        Insert: {
          id?: string;
          ward_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          ward_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'branches_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
        ];
      };
      voting_districts: {
        Row: VotingDistrict;
        Insert: {
          id?: string;
          ward_id: string;
          vd_code: string;
          name: string;
          location?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          ward_id?: string;
          vd_code?: string;
          name?: string;
          location?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'voting_districts_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          full_name: string;
          role?: UserRole;
          branch_id?: string | null;
          ward_id?: string | null;
          zone_id?: string | null;
          phone?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          branch_id?: string | null;
          ward_id?: string | null;
          zone_id?: string | null;
          phone?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_zone_id_fkey';
            columns: ['zone_id'];
            isOneToOne: false;
            referencedRelation: 'zones';
            referencedColumns: ['id'];
          },
        ];
      };
      voters: {
        Row: Voter;
        Insert: {
          id?: string;
          first_name: string;
          last_name: string;
          phone?: string | null;
          email?: string | null;
          date_of_birth?: string | null;
          home_address?: string | null;
          township?: string | null;
          ward_id?: string | null;
          voting_district_id?: string | null;
          is_registered_voter?: boolean | null;
          branch_member?: boolean | null;
          consent_given: boolean;
          consent_timestamp?: string | null;
          consent_ip?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string;
          last_name?: string;
          phone?: string | null;
          email?: string | null;
          date_of_birth?: string | null;
          home_address?: string | null;
          township?: string | null;
          ward_id?: string | null;
          voting_district_id?: string | null;
          is_registered_voter?: boolean | null;
          branch_member?: boolean | null;
          consent_given?: boolean;
          consent_timestamp?: string | null;
          consent_ip?: string | null;
          created_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'voters_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'voters_voting_district_id_fkey';
            columns: ['voting_district_id'];
            isOneToOne: false;
            referencedRelation: 'voting_districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'voters_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      community_issues: {
        Row: CommunityIssue;
        Insert: {
          id?: string;
          voter_id: string;
          ward_id?: string | null;
          issue_category: IssueCategory;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          voter_id?: string;
          ward_id?: string | null;
          issue_category?: IssueCategory;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'community_issues_voter_id_fkey';
            columns: ['voter_id'];
            isOneToOne: false;
            referencedRelation: 'voters';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'community_issues_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
        ];
      };
      volunteers: {
        Row: Volunteer;
        Insert: {
          id?: string;
          voter_id: string;
          availability?: VolunteerAvailability;
          skills?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          voter_id?: string;
          availability?: VolunteerAvailability;
          skills?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'volunteers_voter_id_fkey';
            columns: ['voter_id'];
            isOneToOne: false;
            referencedRelation: 'voters';
            referencedColumns: ['id'];
          },
        ];
      };
      sms_campaigns: {
        Row: SmsCampaign;
        Insert: {
          id?: string;
          name: string;
          message: string;
          created_by?: string | null;
          target_ward_id?: string | null;
          target_zone_id?: string | null;
          target_region_id?: string | null;
          status?: SmsCampaignStatus;
          scheduled_at?: string | null;
          sent_at?: string | null;
          recipient_count?: number | null;
          delivered_count?: number | null;
          failed_count?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          message?: string;
          created_by?: string | null;
          target_ward_id?: string | null;
          target_zone_id?: string | null;
          target_region_id?: string | null;
          status?: SmsCampaignStatus;
          scheduled_at?: string | null;
          sent_at?: string | null;
          recipient_count?: number | null;
          delivered_count?: number | null;
          failed_count?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'sms_campaigns_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sms_campaigns_target_ward_id_fkey';
            columns: ['target_ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sms_campaigns_target_zone_id_fkey';
            columns: ['target_zone_id'];
            isOneToOne: false;
            referencedRelation: 'zones';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sms_campaigns_target_region_id_fkey';
            columns: ['target_region_id'];
            isOneToOne: false;
            referencedRelation: 'regions';
            referencedColumns: ['id'];
          },
        ];
      };
      sms_recipients: {
        Row: SmsRecipient;
        Insert: {
          id?: string;
          campaign_id: string;
          voter_id?: string | null;
          phone: string;
          status?: SmsRecipientStatus;
          external_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          campaign_id?: string;
          voter_id?: string | null;
          phone?: string;
          status?: SmsRecipientStatus;
          external_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'sms_recipients_campaign_id_fkey';
            columns: ['campaign_id'];
            isOneToOne: false;
            referencedRelation: 'sms_campaigns';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sms_recipients_voter_id_fkey';
            columns: ['voter_id'];
            isOneToOne: false;
            referencedRelation: 'voters';
            referencedColumns: ['id'];
          },
        ];
      };
      social_accounts: {
        Row: SocialAccount;
        Insert: {
          id?: string;
          branch_id?: string | null;
          platform: SocialPlatform;
          page_id?: string | null;
          page_name?: string | null;
          access_token?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          branch_id?: string | null;
          platform?: SocialPlatform;
          page_id?: string | null;
          page_name?: string | null;
          access_token?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'social_accounts_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
        ];
      };
      social_posts: {
        Row: SocialPost;
        Insert: {
          id?: string;
          created_by?: string | null;
          branch_id?: string | null;
          ward_id?: string | null;
          zone_id?: string | null;
          platform: SocialPlatform;
          content: string;
          image_url?: string | null;
          status?: SocialPostStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          fb_post_id?: string | null;
          ig_post_id?: string | null;
          reach?: number | null;
          impressions?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          created_by?: string | null;
          branch_id?: string | null;
          ward_id?: string | null;
          zone_id?: string | null;
          platform?: SocialPlatform;
          content?: string;
          image_url?: string | null;
          status?: SocialPostStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          fb_post_id?: string | null;
          ig_post_id?: string | null;
          reach?: number | null;
          impressions?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'social_posts_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'social_posts_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'social_posts_ward_id_fkey';
            columns: ['ward_id'];
            isOneToOne: false;
            referencedRelation: 'wards';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'social_posts_zone_id_fkey';
            columns: ['zone_id'];
            isOneToOne: false;
            referencedRelation: 'zones';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: {
          id?: string;
          user_id?: string | null;
          action: AuditAction;
          table_name?: string | null;
          record_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action?: AuditAction;
          table_name?: string | null;
          record_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      data_deletion_requests: {
        Row: DataDeletionRequest;
        Insert: {
          id?: string;
          voter_id?: string | null;
          requested_by_name: string;
          requested_by_phone?: string | null;
          requested_by_email?: string | null;
          status?: DeletionRequestStatus;
          notes?: string | null;
          requested_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          voter_id?: string | null;
          requested_by_name?: string;
          requested_by_phone?: string | null;
          requested_by_email?: string | null;
          status?: DeletionRequestStatus;
          notes?: string | null;
          requested_at?: string;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'data_deletion_requests_voter_id_fkey';
            columns: ['voter_id'];
            isOneToOne: false;
            referencedRelation: 'voters';
            referencedColumns: ['id'];
          },
        ];
      };
      consent_records: {
        Row: ConsentRecord;
        Insert: {
          id?: string;
          voter_id: string;
          consent_given: boolean;
          consent_type?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          timestamp?: string;
        };
        Update: {
          id?: string;
          voter_id?: string;
          consent_given?: boolean;
          consent_type?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          timestamp?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'consent_records_voter_id_fkey';
            columns: ['voter_id'];
            isOneToOne: false;
            referencedRelation: 'voters';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    Views: {};
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    Functions: {};
    Enums: {
      user_role: UserRole;
      issue_category: IssueCategory;
      volunteer_availability: VolunteerAvailability;
      sms_campaign_status: SmsCampaignStatus;
      sms_recipient_status: SmsRecipientStatus;
      social_platform: SocialPlatform;
      social_post_status: SocialPostStatus;
      audit_action: AuditAction;
      deletion_request_status: DeletionRequestStatus;
    };
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    CompositeTypes: {};
  };
}
