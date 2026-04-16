'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Shield,
  Download,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Search,
} from 'lucide-react'

interface DeletionRequest {
  id: string
  voter_id: string
  requested_by_name: string
  requested_by_phone: string | null
  requested_by_email: string | null
  status: 'pending' | 'processing' | 'completed'
  notes: string | null
  requested_at: string
  completed_at: string | null
}

interface AuditLogEntry {
  id: string
  user_id: string | null
  action: string
  table_name: string | null
  record_id: string | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
  profiles?: { full_name: string } | null
}

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  processing: { label: 'Processing', color: 'bg-blue-100 text-blue-800', icon: Loader2 },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800', icon: CheckCircle },
}

const actionColors: Record<string, string> = {
  view: 'bg-gray-100 text-gray-800',
  create: 'bg-green-100 text-green-800',
  update: 'bg-blue-100 text-blue-800',
  delete: 'bg-red-100 text-red-800',
  export: 'bg-purple-100 text-purple-800',
  login: 'bg-cyan-100 text-cyan-800',
  logout: 'bg-orange-100 text-orange-800',
}

export default function CompliancePage() {
  const supabase = createClient()
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [auditLoading, setAuditLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<DeletionRequest | null>(null)
  const [auditPage, setAuditPage] = useState(0)
  const [auditTotal, setAuditTotal] = useState(0)
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const pageSize = 25

  const fetchDeletionRequests = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('data_deletion_requests')
      .select('*')
      .order('requested_at', { ascending: false })

    if (error) {
      toast.error('Failed to load deletion requests')
    } else {
      setDeletionRequests(data || [])
    }
    setLoading(false)
  }, [supabase])

  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true)
    let query = supabase
      .from('audit_logs')
      .select('*, profiles(full_name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(auditPage * pageSize, (auditPage + 1) * pageSize - 1)

    if (actionFilter !== 'all') {
      query = query.eq('action', actionFilter)
    }

    const { data, error, count } = await query

    if (error) {
      toast.error('Failed to load audit logs')
    } else {
      setAuditLogs(data || [])
      setAuditTotal(count || 0)
    }
    setAuditLoading(false)
  }, [supabase, auditPage, actionFilter])

  useEffect(() => {
    fetchDeletionRequests()
  }, [fetchDeletionRequests])

  useEffect(() => {
    fetchAuditLogs()
  }, [fetchAuditLogs])

  const updateRequestStatus = async (id: string, status: 'processing' | 'completed') => {
    const { error } = await supabase
      .from('data_deletion_requests')
      .update({
        status,
        ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
      })
      .eq('id', id)

    if (error) {
      toast.error('Failed to update request')
    } else {
      toast.success(`Request marked as ${status}`)
      fetchDeletionRequests()
      setSelectedRequest(null)
    }
  }

  const exportAuditCSV = async () => {
    let query = supabase
      .from('audit_logs')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(10000)

    if (actionFilter !== 'all') {
      query = query.eq('action', actionFilter)
    }

    const { data, error } = await query

    if (error) {
      toast.error('Failed to export audit logs')
      return
    }

    if (!data || data.length === 0) {
      toast.error('No audit logs to export')
      return
    }

    const headers = ['Date', 'User', 'Action', 'Table', 'Record ID', 'IP Address', 'User Agent']
    const rows = data.map((log: AuditLogEntry) => [
      format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss'),
      (log.profiles as { full_name: string } | null)?.full_name || log.user_id || 'System',
      log.action,
      log.table_name || '',
      log.record_id || '',
      log.ip_address || '',
      `"${(log.user_agent || '').replace(/"/g, '""')}"`,
    ])

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-log-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Audit log exported')
  }

  const totalPages = Math.ceil(auditTotal / pageSize)
  const pendingCount = deletionRequests.filter(r => r.status === 'pending').length

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-8 w-8 text-anc-green" />
        <div>
          <h1 className="text-2xl font-bold">POPIA Compliance</h1>
          <p className="text-muted-foreground">Data deletion requests and audit trail</p>
        </div>
      </div>

      <Tabs defaultValue="deletion-requests">
        <TabsList>
          <TabsTrigger value="deletion-requests" className="relative">
            Deletion Requests
            {pendingCount > 0 && (
              <span className="ml-2 inline-flex items-center justify-center rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="audit-log">Audit Log</TabsTrigger>
        </TabsList>

        <TabsContent value="deletion-requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Data Deletion Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : deletionRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mb-3" />
                  <p className="text-lg font-medium">No deletion requests</p>
                  <p className="text-sm">All clear — no pending POPIA requests</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Requested At</TableHead>
                      <TableHead>Completed At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deletionRequests.map((request) => {
                      const config = statusConfig[request.status]
                      const StatusIcon = config.icon
                      return (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">
                            {request.requested_by_name}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {request.requested_by_phone && <div>{request.requested_by_phone}</div>}
                              {request.requested_by_email && (
                                <div className="text-muted-foreground">{request.requested_by_email}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={config.color}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {format(new Date(request.requested_at), 'dd MMM yyyy HH:mm')}
                          </TableCell>
                          <TableCell>
                            {request.completed_at
                              ? format(new Date(request.completed_at), 'dd MMM yyyy HH:mm')
                              : '—'}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedRequest(request)}
                            >
                              Manage
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit-log" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>Audit Log</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search logs..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 w-48"
                    />
                  </div>
                  <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setAuditPage(0) }}>
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="All actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="view">View</SelectItem>
                      <SelectItem value="create">Create</SelectItem>
                      <SelectItem value="update">Update</SelectItem>
                      <SelectItem value="delete">Delete</SelectItem>
                      <SelectItem value="export">Export</SelectItem>
                      <SelectItem value="login">Login</SelectItem>
                      <SelectItem value="logout">Logout</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={exportAuditCSV}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {auditLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <AlertCircle className="h-12 w-12 mb-3" />
                  <p>No audit logs found</p>
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Table</TableHead>
                        <TableHead>Record ID</TableHead>
                        <TableHead>IP Address</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs
                        .filter(log => {
                          if (!searchQuery) return true
                          const q = searchQuery.toLowerCase()
                          return (
                            log.action.includes(q) ||
                            (log.table_name || '').toLowerCase().includes(q) ||
                            ((log.profiles as { full_name: string } | null)?.full_name || '').toLowerCase().includes(q) ||
                            (log.ip_address || '').includes(q)
                          )
                        })
                        .map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-sm whitespace-nowrap">
                              {format(new Date(log.created_at), 'dd MMM yyyy HH:mm:ss')}
                            </TableCell>
                            <TableCell className="text-sm">
                              {(log.profiles as { full_name: string } | null)?.full_name || 'System'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className={actionColors[log.action] || 'bg-gray-100 text-gray-800'}
                              >
                                {log.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm font-mono">
                              {log.table_name || '—'}
                            </TableCell>
                            <TableCell className="text-sm font-mono text-muted-foreground max-w-[120px] truncate">
                              {log.record_id || '—'}
                            </TableCell>
                            <TableCell className="text-sm font-mono">
                              {log.ip_address || '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>

                  <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-muted-foreground">
                      Showing {auditPage * pageSize + 1}–{Math.min((auditPage + 1) * pageSize, auditTotal)} of {auditTotal}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAuditPage(p => p - 1)}
                        disabled={auditPage === 0}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-sm">
                        Page {auditPage + 1} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAuditPage(p => p + 1)}
                        disabled={auditPage >= totalPages - 1}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Deletion Request Management Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Deletion Request</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Requested By</p>
                  <p className="font-medium">{selectedRequest.requested_by_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge
                    variant="secondary"
                    className={statusConfig[selectedRequest.status].color}
                  >
                    {statusConfig[selectedRequest.status].label}
                  </Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p>{selectedRequest.requested_by_phone || '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p>{selectedRequest.requested_by_email || '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Requested At</p>
                  <p>{format(new Date(selectedRequest.requested_at), 'dd MMM yyyy HH:mm')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Voter ID</p>
                  <p className="font-mono text-xs">{selectedRequest.voter_id}</p>
                </div>
              </div>
              {selectedRequest.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="text-sm">{selectedRequest.notes}</p>
                </div>
              )}
              <div className="flex gap-2 justify-end pt-2">
                {selectedRequest.status === 'pending' && (
                  <Button
                    variant="outline"
                    onClick={() => updateRequestStatus(selectedRequest.id, 'processing')}
                  >
                    <Loader2 className="h-4 w-4 mr-2" />
                    Mark Processing
                  </Button>
                )}
                {selectedRequest.status !== 'completed' && (
                  <Button
                    className="bg-anc-green hover:bg-anc-green/90"
                    onClick={() => updateRequestStatus(selectedRequest.id, 'completed')}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark Completed
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
