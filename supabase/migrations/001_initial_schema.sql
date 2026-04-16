-- EKU Connect: Full Supabase Schema
-- ANC Ekurhuleni Voter Mobilization Platform

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE user_role AS ENUM (
  'super_admin', 'regional_admin', 'zone_admin', 'branch_admin', 'canvasser'
);

CREATE TYPE issue_category AS ENUM (
  'adolescent_pregnancy', 'clean_water', 'child_abuse', 'crime',
  'domestic_violence', 'drug_use', 'electricity', 'housing',
  'unemployment', 'roads', 'other'
);

CREATE TYPE volunteer_availability AS ENUM (
  'registration_weekend', 'election_campaigning', 'election_day', 'all'
);

CREATE TYPE sms_campaign_status AS ENUM (
  'draft', 'scheduled', 'sending', 'sent', 'failed'
);

CREATE TYPE sms_recipient_status AS ENUM (
  'pending', 'delivered', 'failed'
);

CREATE TYPE social_platform AS ENUM (
  'facebook', 'instagram', 'both'
);

CREATE TYPE social_post_status AS ENUM (
  'draft', 'scheduled', 'published', 'failed'
);

CREATE TYPE audit_action AS ENUM (
  'view', 'create', 'update', 'delete', 'export', 'login', 'logout'
);

CREATE TYPE deletion_request_status AS ENUM (
  'pending', 'processing', 'completed'
);

-- ============================================
-- CORE TABLES: Geographic Hierarchy
-- ============================================

CREATE TABLE regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id UUID NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
  ward_number INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_id UUID NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE voting_districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_id UUID NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
  vd_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- USER MANAGEMENT
-- ============================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'canvasser',
  branch_id UUID REFERENCES branches(id),
  ward_id UUID REFERENCES wards(id),
  zone_id UUID REFERENCES zones(id),
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- VOTER DATA
-- ============================================

CREATE TABLE voters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  date_of_birth DATE,
  home_address TEXT,
  township TEXT,
  ward_id UUID REFERENCES wards(id),
  voting_district_id UUID REFERENCES voting_districts(id),
  is_registered_voter BOOLEAN DEFAULT false,
  branch_member BOOLEAN DEFAULT false,
  consent_given BOOLEAN NOT NULL DEFAULT false,
  consent_timestamp TIMESTAMPTZ,
  consent_ip TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE community_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID NOT NULL REFERENCES voters(id) ON DELETE CASCADE,
  ward_id UUID REFERENCES wards(id),
  issue_category issue_category NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- VOLUNTEERS
-- ============================================

CREATE TABLE volunteers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID NOT NULL REFERENCES voters(id) ON DELETE CASCADE,
  availability volunteer_availability NOT NULL DEFAULT 'all',
  skills TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- SMS CAMPAIGNS
-- ============================================

CREATE TABLE sms_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_by UUID REFERENCES profiles(id),
  target_ward_id UUID REFERENCES wards(id),
  target_zone_id UUID REFERENCES zones(id),
  target_region_id UUID REFERENCES regions(id),
  status sms_campaign_status NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  recipient_count INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sms_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES sms_campaigns(id) ON DELETE CASCADE,
  voter_id UUID REFERENCES voters(id),
  phone TEXT NOT NULL,
  status sms_recipient_status NOT NULL DEFAULT 'pending',
  external_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- SOCIAL MEDIA
-- ============================================

CREATE TABLE social_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id),
  platform social_platform NOT NULL,
  page_id TEXT,
  page_name TEXT,
  access_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES profiles(id),
  branch_id UUID REFERENCES branches(id),
  ward_id UUID REFERENCES wards(id),
  zone_id UUID REFERENCES zones(id),
  platform social_platform NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  status social_post_status NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  fb_post_id TEXT,
  ig_post_id TEXT,
  reach INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- POPIA COMPLIANCE
-- ============================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action audit_action NOT NULL,
  table_name TEXT,
  record_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID REFERENCES voters(id),
  requested_by_name TEXT NOT NULL,
  requested_by_phone TEXT,
  requested_by_email TEXT,
  status deletion_request_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id UUID NOT NULL REFERENCES voters(id) ON DELETE CASCADE,
  consent_given BOOLEAN NOT NULL,
  consent_type TEXT,
  ip_address TEXT,
  user_agent TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_zones_region ON zones(region_id);
CREATE INDEX idx_wards_zone ON wards(zone_id);
CREATE INDEX idx_branches_ward ON branches(ward_id);
CREATE INDEX idx_voting_districts_ward ON voting_districts(ward_id);
CREATE INDEX idx_profiles_branch ON profiles(branch_id);
CREATE INDEX idx_profiles_ward ON profiles(ward_id);
CREATE INDEX idx_profiles_zone ON profiles(zone_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_voters_ward ON voters(ward_id);
CREATE INDEX idx_voters_vd ON voters(voting_district_id);
CREATE INDEX idx_voters_created_by ON voters(created_by);
CREATE INDEX idx_voters_created_at ON voters(created_at DESC);
CREATE INDEX idx_voters_name ON voters(last_name, first_name);
CREATE INDEX idx_community_issues_voter ON community_issues(voter_id);
CREATE INDEX idx_community_issues_ward ON community_issues(ward_id);
CREATE INDEX idx_volunteers_voter ON volunteers(voter_id);
CREATE INDEX idx_sms_campaigns_status ON sms_campaigns(status);
CREATE INDEX idx_sms_recipients_campaign ON sms_recipients(campaign_id);
CREATE INDEX idx_social_posts_status ON social_posts(status);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_deletion_requests_status ON data_deletion_requests(status);

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER voters_updated_at
  BEFORE UPDATE ON voters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_user_zone_id()
RETURNS UUID AS $$
  SELECT zone_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_user_ward_id()
RETURNS UUID AS $$
  SELECT ward_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_user_branch_id()
RETURNS UUID AS $$
  SELECT branch_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Get the region_id for the current user (derived from zone)
CREATE OR REPLACE FUNCTION get_user_region_id()
RETURNS UUID AS $$
  SELECT z.region_id FROM zones z
  JOIN profiles p ON p.zone_id = z.id
  WHERE p.id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if a ward belongs to a zone
CREATE OR REPLACE FUNCTION ward_in_zone(w_id UUID, z_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(SELECT 1 FROM wards WHERE id = w_id AND zone_id = z_id);
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if a ward belongs to a region
CREATE OR REPLACE FUNCTION ward_in_region(w_id UUID, r_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(
    SELECT 1 FROM wards w
    JOIN zones z ON w.zone_id = z.id
    WHERE w.id = w_id AND z.region_id = r_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if a ward belongs to a branch
CREATE OR REPLACE FUNCTION ward_has_branch(w_id UUID, b_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(SELECT 1 FROM branches WHERE id = b_id AND ward_id = w_id);
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE voting_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE voters ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_deletion_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

-- REGIONS: all authenticated can read
CREATE POLICY "regions_read" ON regions FOR SELECT TO authenticated USING (true);
CREATE POLICY "regions_admin" ON regions FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

-- ZONES: all authenticated can read, super_admin can write
CREATE POLICY "zones_read" ON zones FOR SELECT TO authenticated USING (true);
CREATE POLICY "zones_admin" ON zones FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

-- WARDS: all authenticated can read, admins manage their scope
CREATE POLICY "wards_read" ON wards FOR SELECT TO authenticated USING (true);
CREATE POLICY "wards_admin" ON wards FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

-- BRANCHES: all authenticated can read
CREATE POLICY "branches_read" ON branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "branches_admin" ON branches FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

-- VOTING DISTRICTS: all authenticated can read, public can read for canvass form
CREATE POLICY "vd_read" ON voting_districts FOR SELECT TO authenticated USING (true);
CREATE POLICY "vd_anon_read" ON voting_districts FOR SELECT TO anon USING (true);
CREATE POLICY "vd_admin" ON voting_districts FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

-- PROFILES: users can read their own, admins can read within scope
CREATE POLICY "profiles_own" ON profiles FOR SELECT TO authenticated
  USING (id = auth.uid());
CREATE POLICY "profiles_admin_read" ON profiles FOR SELECT TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin', 'zone_admin', 'branch_admin'));
CREATE POLICY "profiles_admin_write" ON profiles FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- VOTERS: role-scoped access
CREATE POLICY "voters_super_admin" ON voters FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');

CREATE POLICY "voters_regional_admin" ON voters FOR ALL TO authenticated
  USING (
    get_user_role() = 'regional_admin'
    AND ward_in_region(ward_id, get_user_region_id())
  );

CREATE POLICY "voters_zone_admin" ON voters FOR ALL TO authenticated
  USING (
    get_user_role() = 'zone_admin'
    AND ward_in_zone(ward_id, get_user_zone_id())
  );

CREATE POLICY "voters_branch_admin" ON voters FOR ALL TO authenticated
  USING (
    get_user_role() = 'branch_admin'
    AND ward_id = get_user_ward_id()
  );

CREATE POLICY "voters_canvasser_insert" ON voters FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'canvasser');

CREATE POLICY "voters_canvasser_read_own" ON voters FOR SELECT TO authenticated
  USING (
    get_user_role() = 'canvasser'
    AND created_by = auth.uid()
  );

-- Allow anonymous inserts for public canvass form (service role handles this via API)
CREATE POLICY "voters_anon_insert" ON voters FOR INSERT TO anon
  WITH CHECK (true);

-- COMMUNITY ISSUES: same scoping as voters
CREATE POLICY "issues_super_admin" ON community_issues FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');
CREATE POLICY "issues_scoped" ON community_issues FOR SELECT TO authenticated
  USING (
    get_user_role() IN ('regional_admin', 'zone_admin', 'branch_admin')
  );
CREATE POLICY "issues_insert" ON community_issues FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "issues_anon_insert" ON community_issues FOR INSERT TO anon
  WITH CHECK (true);

-- VOLUNTEERS
CREATE POLICY "volunteers_super_admin" ON volunteers FOR ALL TO authenticated
  USING (get_user_role() = 'super_admin');
CREATE POLICY "volunteers_admin_read" ON volunteers FOR SELECT TO authenticated
  USING (get_user_role() IN ('regional_admin', 'zone_admin', 'branch_admin'));
CREATE POLICY "volunteers_insert" ON volunteers FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "volunteers_anon_insert" ON volunteers FOR INSERT TO anon
  WITH CHECK (true);

-- SMS CAMPAIGNS
CREATE POLICY "sms_campaigns_admin" ON sms_campaigns FOR ALL TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin', 'zone_admin'));
CREATE POLICY "sms_campaigns_branch_read" ON sms_campaigns FOR SELECT TO authenticated
  USING (get_user_role() = 'branch_admin');

CREATE POLICY "sms_recipients_admin" ON sms_recipients FOR ALL TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin', 'zone_admin'));

-- SOCIAL ACCOUNTS
CREATE POLICY "social_accounts_admin" ON social_accounts FOR ALL TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin', 'zone_admin', 'branch_admin'));

-- SOCIAL POSTS
CREATE POLICY "social_posts_admin" ON social_posts FOR ALL TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin', 'zone_admin', 'branch_admin'));

-- AUDIT LOGS: only admins can read, system inserts
CREATE POLICY "audit_read" ON audit_logs FOR SELECT TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin'));
CREATE POLICY "audit_insert" ON audit_logs FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "audit_anon_insert" ON audit_logs FOR INSERT TO anon
  WITH CHECK (true);

-- DELETION REQUESTS
CREATE POLICY "deletion_admin" ON data_deletion_requests FOR ALL TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin'));
CREATE POLICY "deletion_insert" ON data_deletion_requests FOR INSERT TO authenticated
  WITH CHECK (true);

-- CONSENT RECORDS
CREATE POLICY "consent_admin_read" ON consent_records FOR SELECT TO authenticated
  USING (get_user_role() IN ('super_admin', 'regional_admin'));
CREATE POLICY "consent_insert" ON consent_records FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "consent_anon_insert" ON consent_records FOR INSERT TO anon
  WITH CHECK (true);

-- ============================================
-- REALTIME
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE voters;

-- ============================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'canvasser')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
