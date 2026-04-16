'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Loader2,
  Plus,
  Share2,
  Users,
  Send,
  Globe,
  Info,
} from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import { socialPostSchema, type SocialPostFormData } from '@/lib/validations';
import type {
  SocialPost,
  SocialPostStatus,
  SocialPlatform,
  SocialAccount,
  Branch,
} from '@/types/database';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
} from '@/components/ui/card';

const postStatusConfig: Record<
  SocialPostStatus,
  { label: string; className: string }
> = {
  draft: { label: 'Draft', className: 'bg-gray-100 text-gray-800' },
  scheduled: { label: 'Scheduled', className: 'bg-blue-100 text-blue-800' },
  published: { label: 'Published', className: 'bg-green-100 text-green-800' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800' },
};

const platformConfig: Record<
  SocialPlatform,
  { label: string; className: string }
> = {
  facebook: { label: 'Facebook', className: 'bg-blue-100 text-blue-800' },
  instagram: { label: 'Instagram', className: 'bg-pink-100 text-pink-800' },
  both: { label: 'Both', className: 'bg-purple-100 text-purple-800' },
};

export default function SocialMediaPage() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [postDialogOpen, setPostDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SocialPostFormData>({
    resolver: zodResolver(socialPostSchema),
    defaultValues: {
      platform: 'facebook',
      content: '',
      image_url: '',
      scheduled_at: '',
    },
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        const [postsRes, accountsRes, branchesRes] = await Promise.all([
          supabase
            .from('social_posts')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('social_accounts')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('branches').select('*').order('name'),
        ]);

        if (postsRes.error) {
          console.error('Error fetching posts:', postsRes.error);
          toast.error('Failed to load social posts');
        } else {
          setPosts(postsRes.data ?? []);
        }

        if (!accountsRes.error) setAccounts(accountsRes.data ?? []);
        if (!branchesRes.error) setBranches(branchesRes.data ?? []);
      } catch {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  async function onSubmitPost(data: SocialPostFormData) {
    setSubmitting(true);
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const insertData: Record<string, unknown> = {
        platform: data.platform,
        content: data.content,
        image_url: data.image_url || null,
        status: data.scheduled_at ? 'scheduled' : 'draft',
        scheduled_at: data.scheduled_at || null,
        created_by: user?.id ?? null,
      };

      const { data: newPost, error } = await supabase
        .from('social_posts')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating post:', error);
        toast.error('Failed to create post');
        return;
      }

      setPosts((prev) => [newPost as SocialPost, ...prev]);
      toast.success('Post created successfully');
      setPostDialogOpen(false);
      reset();
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Social Media</h1>
        <p className="text-sm text-muted-foreground">
          Manage social media posts and connected accounts
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="posts">
        <TabsList>
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
        </TabsList>

        {/* Posts Tab */}
        <TabsContent value="posts" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={postDialogOpen} onOpenChange={setPostDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-[#007A4D] text-white hover:bg-[#005c3a]">
                  <Plus className="mr-1.5 h-4 w-4" />
                  New Post
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create Social Post</DialogTitle>
                  <DialogDescription>
                    Compose a post for your social media channels.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={handleSubmit(onSubmitPost)}
                  className="space-y-4"
                >
                  {/* Platform */}
                  <div className="space-y-2">
                    <Label htmlFor="platform">
                      Platform <span className="text-red-500">*</span>
                    </Label>
                    <select
                      id="platform"
                      disabled={submitting}
                      className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
                      {...register('platform')}
                    >
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="both">Both</option>
                    </select>
                    {errors.platform && (
                      <p className="text-xs text-red-600">
                        {errors.platform.message}
                      </p>
                    )}
                  </div>

                  {/* Content */}
                  <div className="space-y-2">
                    <Label htmlFor="content">
                      Content <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="content"
                      placeholder="Write your post content..."
                      rows={4}
                      disabled={submitting}
                      aria-invalid={!!errors.content}
                      {...register('content')}
                    />
                    {errors.content && (
                      <p className="text-xs text-red-600">
                        {errors.content.message}
                      </p>
                    )}
                  </div>

                  {/* Image URL */}
                  <div className="space-y-2">
                    <Label htmlFor="image_url">Image URL (optional)</Label>
                    <Input
                      id="image_url"
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      disabled={submitting}
                      aria-invalid={!!errors.image_url}
                      {...register('image_url')}
                    />
                    {errors.image_url && (
                      <p className="text-xs text-red-600">
                        {errors.image_url.message}
                      </p>
                    )}
                  </div>

                  {/* Schedule */}
                  <div className="space-y-2">
                    <Label htmlFor="scheduled_at">
                      Schedule (leave blank for draft)
                    </Label>
                    <Input
                      id="scheduled_at"
                      type="datetime-local"
                      disabled={submitting}
                      {...register('scheduled_at')}
                    />
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPostDialogOpen(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="bg-[#007A4D] text-white hover:bg-[#005c3a]"
                    >
                      {submitting ? (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="mr-1.5 h-4 w-4" />
                      )}
                      Create Post
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
            </div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
              <Share2 className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium text-muted-foreground">
                No posts yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create your first social media post
              </p>
            </div>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Platform</TableHead>
                    <TableHead>Content</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Scheduled At</TableHead>
                    <TableHead className="text-right">Reach</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {posts.map((post) => {
                    const platform = platformConfig[post.platform];
                    const status = postStatusConfig[post.status];
                    return (
                      <TableRow key={post.id}>
                        <TableCell>
                          <span
                            className={`inline-flex h-5 items-center rounded-full px-2 text-xs font-medium ${platform.className}`}
                          >
                            {platform.label}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate">
                          {post.content}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex h-5 items-center rounded-full px-2 text-xs font-medium ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </TableCell>
                        <TableCell>
                          {post.scheduled_at
                            ? format(
                                new Date(post.scheduled_at),
                                'dd MMM yyyy HH:mm'
                              )
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {post.reach ?? 0}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Accounts Tab */}
        <TabsContent value="accounts" className="space-y-4">
          <div className="flex justify-end">
            <Dialog
              open={accountDialogOpen}
              onOpenChange={setAccountDialogOpen}
            >
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="mr-1.5 h-4 w-4" />
                  Connect Account
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Connect Social Account</DialogTitle>
                  <DialogDescription>
                    Follow these steps to connect your social media account.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB81C]" />
                        <div className="space-y-2 text-sm">
                          <p className="font-medium">Setup Instructions</p>
                          <ol className="list-decimal space-y-1.5 pl-4 text-muted-foreground">
                            <li>
                              Go to{' '}
                              <a
                                href="https://developers.facebook.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#007A4D] underline"
                              >
                                Facebook for Developers
                              </a>
                            </li>
                            <li>Create a new app or select your existing app</li>
                            <li>
                              Add the Facebook Login and Instagram Graph API
                              products
                            </li>
                            <li>
                              Generate a Page Access Token with{' '}
                              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                pages_manage_posts
                              </code>{' '}
                              permission
                            </li>
                            <li>
                              Contact your administrator to securely store the
                              access token
                            </li>
                          </ol>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setAccountDialogOpen(false)}
                  >
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
            </div>
          ) : accounts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
              <Users className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium text-muted-foreground">
                No connected accounts
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Connect a Facebook or Instagram account to get started
              </p>
            </div>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Platform</TableHead>
                    <TableHead>Page Name</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Connected At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => {
                    const platform = platformConfig[account.platform];
                    const branch = branches.find(
                      (b) => b.id === account.branch_id
                    );
                    return (
                      <TableRow key={account.id}>
                        <TableCell>
                          <span
                            className={`inline-flex h-5 items-center gap-1 rounded-full px-2 text-xs font-medium ${platform.className}`}
                          >
                            {account.platform === 'facebook' ||
                            account.platform === 'both' ? (
                              <Globe className="h-3 w-3" />
                            ) : (
                              <Globe className="h-3 w-3" />
                            )}
                            {platform.label}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">
                          {account.page_name ?? '-'}
                        </TableCell>
                        <TableCell>{branch?.name ?? '-'}</TableCell>
                        <TableCell>
                          {format(
                            new Date(account.created_at),
                            'dd MMM yyyy'
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
