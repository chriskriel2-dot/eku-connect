import { z } from 'zod';

// ============================================
// South African phone number validation (+27)
// ============================================

const saPhoneRegex = /^\+27[6-8]\d{8}$/;

const saPhoneSchema = z
  .string()
  .regex(saPhoneRegex, 'Phone number must be in +27 format (e.g. +27612345678)');

// ============================================
// Canvass Form (Street Sheet)
// ============================================

export const issueCategoryOptions = [
  { value: 'adolescent_pregnancy', label: 'Adolescent Pregnancy' },
  { value: 'clean_water', label: 'Clean Water' },
  { value: 'child_abuse', label: 'Child Abuse' },
  { value: 'crime', label: 'Crime' },
  { value: 'domestic_violence', label: 'Domestic Violence' },
  { value: 'drug_use', label: 'Drug Use' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'housing', label: 'Housing' },
  { value: 'unemployment', label: 'Unemployment' },
  { value: 'roads', label: 'Roads' },
  { value: 'other', label: 'Other' },
] as const;

export const volunteerAvailabilityOptions = [
  { value: '', label: 'Select availability...' },
  { value: 'registration_weekend', label: 'Registration Weekend' },
  { value: 'election_campaigning', label: 'Election Campaigning' },
  { value: 'election_day', label: 'Election Day' },
  { value: 'all', label: 'All of the Above' },
] as const;

export const canvassFormSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  phone: saPhoneSchema,
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  date_of_birth: z.string().optional().or(z.literal('')),
  home_address: z.string().optional().or(z.literal('')),
  township: z.string().optional().or(z.literal('')),
  voting_district_id: z.string().uuid('Invalid voting district').optional().or(z.literal('')),
  is_registered_voter: z.boolean().default(false),
  branch_member: z.boolean().default(false),
  community_issues: z
    .array(
      z.enum([
        'adolescent_pregnancy',
        'clean_water',
        'child_abuse',
        'crime',
        'domestic_violence',
        'drug_use',
        'electricity',
        'housing',
        'unemployment',
        'roads',
        'other',
      ])
    )
    .default([]),
  volunteer_availability: z
    .enum(['registration_weekend', 'election_campaigning', 'election_day', 'all'])
    .optional()
    .or(z.literal('')),
  // POPIA consent - REQUIRED
  consent_given: z.boolean().refine((val) => val === true, {
    message: 'You must give consent to proceed (POPIA requirement)',
  }),
});

export type CanvassFormData = z.infer<typeof canvassFormSchema>;

// ============================================
// Login
// ============================================

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// ============================================
// Register
// ============================================

export const registerSchema = z
  .object({
    full_name: z.string().min(1, 'Full name is required').max(200),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

// ============================================
// SMS Campaign
// ============================================

export const smsCampaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required').max(200),
  message: z.string().min(1, 'Message is required').max(160, 'SMS must be 160 characters or fewer'),
  target_ward_id: z.string().uuid().optional().or(z.literal('')),
  target_zone_id: z.string().uuid().optional().or(z.literal('')),
  target_region_id: z.string().uuid().optional().or(z.literal('')),
  scheduled_at: z.string().optional().or(z.literal('')),
});

export type SmsCampaignFormData = z.infer<typeof smsCampaignSchema>;

// ============================================
// Social Post
// ============================================

export const socialPostSchema = z.object({
  platform: z.enum(['facebook', 'instagram', 'both']),
  content: z.string().min(1, 'Content is required').max(2200),
  image_url: z.string().url('Invalid image URL').optional().or(z.literal('')),
  branch_id: z.string().uuid().optional().or(z.literal('')),
  ward_id: z.string().uuid().optional().or(z.literal('')),
  zone_id: z.string().uuid().optional().or(z.literal('')),
  scheduled_at: z.string().optional().or(z.literal('')),
});

export type SocialPostFormData = z.infer<typeof socialPostSchema>;

// ============================================
// Deletion Request (POPIA)
// ============================================

export const deletionRequestSchema = z.object({
  voter_id: z.string().uuid('Invalid voter ID').optional().or(z.literal('')),
  requested_by_name: z.string().min(1, 'Name is required').max(200),
  requested_by_phone: saPhoneSchema.optional().or(z.literal('')),
  requested_by_email: z.string().email('Invalid email').optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
});

export type DeletionRequestFormData = z.infer<typeof deletionRequestSchema>;

// ============================================
// Community Issue Report (Public)
// ============================================

export const communityIssueFormSchema = z.object({
  issue_category: z.enum([
    'adolescent_pregnancy',
    'clean_water',
    'child_abuse',
    'crime',
    'domestic_violence',
    'drug_use',
    'electricity',
    'housing',
    'unemployment',
    'roads',
    'other',
  ], { message: 'Please select an issue category' }),
  description: z.string().min(10, 'Please describe the issue (at least 10 characters)').max(2000),
  contact_number: saPhoneSchema.optional().or(z.literal('')),
  consent_given: z.boolean().refine((val) => val === true, {
    message: 'You must give consent to proceed (POPIA requirement)',
  }),
});

export type CommunityIssueFormData = z.infer<typeof communityIssueFormSchema>;

// ============================================
// Volunteer Signup (Public)
// ============================================

export const volunteerFormSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  phone: saPhoneSchema,
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  availability: z.enum(['registration_weekend', 'election_campaigning', 'election_day', 'all'], {
    message: 'Please select your availability',
  }),
  skills: z.string().max(500).optional().or(z.literal('')),
  consent_given: z.boolean().refine((val) => val === true, {
    message: 'You must give consent to proceed (POPIA requirement)',
  }),
});

export type VolunteerFormData = z.infer<typeof volunteerFormSchema>;

// ============================================
// Registration Check (Public)
// ============================================

export const registrationCheckSchema = z.object({
  id_number: z.string().length(13, 'SA ID number must be 13 digits').regex(/^\d{13}$/, 'ID number must contain only digits'),
  phone: saPhoneSchema,
});

export type RegistrationCheckFormData = z.infer<typeof registrationCheckSchema>;

// ============================================
// Voter Search
// ============================================

export const voterSearchSchema = z.object({
  query: z.string().optional().or(z.literal('')),
  ward_id: z.string().uuid().optional().or(z.literal('')),
  zone_id: z.string().uuid().optional().or(z.literal('')),
});

export type VoterSearchFormData = z.infer<typeof voterSearchSchema>;
