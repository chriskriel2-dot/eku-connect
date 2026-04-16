'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import {
  Settings,
  Users,
  MapPin,
  Plus,
  Pencil,
  Loader2,
  Building,
} from 'lucide-react'

interface Profile {
  id: string
  full_name: string
  role: string
  phone: string | null
  branch_id: string | null
  ward_id: string | null
  zone_id: string | null
  created_at: string
}

interface Branch {
  id: string
  name: string
  ward_id: string
  created_at: string
  wards?: { name: string; ward_number: number } | null
}

interface Ward {
  id: string
  name: string
  ward_number: number
  zone_id: string
}

interface Zone {
  id: string
  name: string
  region_id: string
}

const userFormSchema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email required'),
  role: z.enum(['super_admin', 'regional_admin', 'zone_admin', 'branch_admin', 'canvasser']),
  phone: z.string().optional(),
  branch_id: z.string().optional(),
  ward_id: z.string().optional(),
  zone_id: z.string().optional(),
})

type UserFormData = z.infer<typeof userFormSchema>

const branchFormSchema = z.object({
  name: z.string().min(2, 'Branch name is required'),
  ward_id: z.string().min(1, 'Ward is required'),
})

type BranchFormData = z.infer<typeof branchFormSchema>

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  regional_admin: 'Regional Admin',
  zone_admin: 'Zone Admin',
  branch_admin: 'Branch Admin',
  canvasser: 'Canvasser',
}

const roleColors: Record<string, string> = {
  super_admin: 'bg-red-100 text-red-800',
  regional_admin: 'bg-purple-100 text-purple-800',
  zone_admin: 'bg-blue-100 text-blue-800',
  branch_admin: 'bg-green-100 text-green-800',
  canvasser: 'bg-gray-100 text-gray-800',
}

export default function SettingsPage() {
  const supabase = createClient()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [wards, setWards] = useState<Ward[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [loading, setLoading] = useState(true)
  const [showUserDialog, setShowUserDialog] = useState(false)
  const [showBranchDialog, setShowBranchDialog] = useState(false)
  const [editingUser, setEditingUser] = useState<Profile | null>(null)
  const [savingUser, setSavingUser] = useState(false)
  const [savingBranch, setSavingBranch] = useState(false)

  const userForm = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: { full_name: '', email: '', role: 'canvasser', phone: '' },
  })

  const branchForm = useForm<BranchFormData>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: { name: '', ward_id: '' },
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [profilesRes, branchesRes, wardsRes, zonesRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('branches').select('*, wards(name, ward_number)').order('name'),
      supabase.from('wards').select('*').order('ward_number'),
      supabase.from('zones').select('*').order('name'),
    ])

    if (profilesRes.data) setProfiles(profilesRes.data)
    if (branchesRes.data) setBranches(branchesRes.data)
    if (wardsRes.data) setWards(wardsRes.data)
    if (zonesRes.data) setZones(zonesRes.data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const openEditUser = (profile: Profile) => {
    setEditingUser(profile)
    userForm.reset({
      full_name: profile.full_name,
      email: '',
      role: profile.role as UserFormData['role'],
      phone: profile.phone || '',
      branch_id: profile.branch_id || undefined,
      ward_id: profile.ward_id || undefined,
      zone_id: profile.zone_id || undefined,
    })
    setShowUserDialog(true)
  }

  const onSubmitUser = async (data: UserFormData) => {
    setSavingUser(true)
    if (editingUser) {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: data.full_name,
          role: data.role,
          phone: data.phone || null,
          branch_id: data.branch_id || null,
          ward_id: data.ward_id || null,
          zone_id: data.zone_id || null,
        })
        .eq('id', editingUser.id)

      if (error) {
        toast.error('Failed to update user')
      } else {
        toast.success('User updated successfully')
        setShowUserDialog(false)
        setEditingUser(null)
        fetchData()
      }
    }
    setSavingUser(false)
  }

  const onSubmitBranch = async (data: BranchFormData) => {
    setSavingBranch(true)
    const { error } = await supabase.from('branches').insert({
      name: data.name,
      ward_id: data.ward_id,
    })

    if (error) {
      toast.error('Failed to create branch')
    } else {
      toast.success('Branch created successfully')
      setShowBranchDialog(false)
      branchForm.reset()
      fetchData()
    }
    setSavingBranch(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-8 w-8 text-anc-green" />
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">User management and branch configuration</p>
        </div>
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">
            <Users className="h-4 w-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="branches">
            <Building className="h-4 w-4 mr-2" />
            Branches
          </TabsTrigger>
          <TabsTrigger value="geography">
            <MapPin className="h-4 w-4 mr-2" />
            Geographic Structure
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>User Management</CardTitle>
                  <CardDescription>Manage user roles and assignments</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : profiles.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3" />
                  <p>No users found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profiles.map((profile) => (
                      <TableRow key={profile.id}>
                        <TableCell className="font-medium">{profile.full_name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={roleColors[profile.role] || ''}>
                            {roleLabels[profile.role] || profile.role}
                          </Badge>
                        </TableCell>
                        <TableCell>{profile.phone || '—'}</TableCell>
                        <TableCell>
                          {format(new Date(profile.created_at), 'dd MMM yyyy')}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditUser(profile)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Branches Tab */}
        <TabsContent value="branches" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Branch Configuration</CardTitle>
                  <CardDescription>Manage ANC branches within wards</CardDescription>
                </div>
                <Button
                  className="bg-anc-green hover:bg-anc-green/90"
                  onClick={() => setShowBranchDialog(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Branch
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : branches.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Building className="h-12 w-12 mx-auto mb-3" />
                  <p>No branches configured</p>
                  <p className="text-sm">Add your first branch to get started</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Branch Name</TableHead>
                      <TableHead>Ward</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {branches.map((branch) => (
                      <TableRow key={branch.id}>
                        <TableCell className="font-medium">{branch.name}</TableCell>
                        <TableCell>
                          {branch.wards
                            ? `Ward ${(branch.wards as { ward_number: number; name: string }).ward_number} - ${(branch.wards as { ward_number: number; name: string }).name}`
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {format(new Date(branch.created_at), 'dd MMM yyyy')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Geographic Structure Tab */}
        <TabsContent value="geography" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Zones</CardTitle>
                <CardDescription>{zones.length} zones configured</CardDescription>
              </CardHeader>
              <CardContent>
                {zones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No zones configured</p>
                ) : (
                  <div className="space-y-2">
                    {zones.map((zone) => (
                      <div
                        key={zone.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                      >
                        <span className="text-sm font-medium">{zone.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {wards.filter(w => w.zone_id === zone.id).length} wards
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Wards</CardTitle>
                <CardDescription>{wards.length} wards configured</CardDescription>
              </CardHeader>
              <CardContent>
                {wards.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No wards configured</p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {wards.map((ward) => (
                      <div
                        key={ward.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                      >
                        <span className="text-sm font-medium">
                          Ward {ward.ward_number} — {ward.name}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {branches.filter(b => b.ward_id === ward.id).length} branches
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit User Dialog */}
      <Dialog open={showUserDialog} onOpenChange={(open) => { setShowUserDialog(open); if (!open) setEditingUser(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Add User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={userForm.handleSubmit(onSubmitUser)} className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input {...userForm.register('full_name')} />
              {userForm.formState.errors.full_name && (
                <p className="text-sm text-red-500">{userForm.formState.errors.full_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={userForm.watch('role')}
                onValueChange={(v) => userForm.setValue('role', v as UserFormData['role'])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                  <SelectItem value="regional_admin">Regional Admin</SelectItem>
                  <SelectItem value="zone_admin">Zone Admin</SelectItem>
                  <SelectItem value="branch_admin">Branch Admin</SelectItem>
                  <SelectItem value="canvasser">Canvasser</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...userForm.register('phone')} placeholder="+27..." />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>Zone Assignment</Label>
              <Select
                value={userForm.watch('zone_id') || 'none'}
                onValueChange={(v) => userForm.setValue('zone_id', v === 'none' ? undefined : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select zone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {zones.map((zone) => (
                    <SelectItem key={zone.id} value={zone.id}>{zone.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ward Assignment</Label>
              <Select
                value={userForm.watch('ward_id') || 'none'}
                onValueChange={(v) => userForm.setValue('ward_id', v === 'none' ? undefined : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select ward" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {wards.map((ward) => (
                    <SelectItem key={ward.id} value={ward.id}>
                      Ward {ward.ward_number} — {ward.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Branch Assignment</Label>
              <Select
                value={userForm.watch('branch_id') || 'none'}
                onValueChange={(v) => userForm.setValue('branch_id', v === 'none' ? undefined : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => { setShowUserDialog(false); setEditingUser(null) }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-anc-green hover:bg-anc-green/90"
                disabled={savingUser}
              >
                {savingUser && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Branch Dialog */}
      <Dialog open={showBranchDialog} onOpenChange={setShowBranchDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Branch</DialogTitle>
          </DialogHeader>
          <form onSubmit={branchForm.handleSubmit(onSubmitBranch)} className="space-y-4">
            <div className="space-y-2">
              <Label>Branch Name</Label>
              <Input {...branchForm.register('name')} placeholder="e.g. Ward 1 Branch" />
              {branchForm.formState.errors.name && (
                <p className="text-sm text-red-500">{branchForm.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Ward</Label>
              <Select
                value={branchForm.watch('ward_id')}
                onValueChange={(v) => branchForm.setValue('ward_id', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select ward" />
                </SelectTrigger>
                <SelectContent>
                  {wards.map((ward) => (
                    <SelectItem key={ward.id} value={ward.id}>
                      Ward {ward.ward_number} — {ward.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {branchForm.formState.errors.ward_id && (
                <p className="text-sm text-red-500">{branchForm.formState.errors.ward_id.message}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowBranchDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-anc-green hover:bg-anc-green/90"
                disabled={savingBranch}
              >
                {savingBranch && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Branch
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
