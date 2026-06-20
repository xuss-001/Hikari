'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PlusCircle, Edit, Trash, FileText, Crown, AlertTriangle } from 'lucide-react'
import { api } from "@/trpc/react"
import { useToast } from "@/components/ui/use-toast"
import { User } from '@supabase/supabase-js'
import Link from 'next/link'

interface Post {
  id: number;
  title: string;
  content: string | null;
}

interface PostsProps {
  user: User;
}

export default function Posts({ user }: PostsProps) {
  const [newPost, setNewPost] = useState({ title: '', content: '' })
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const { toast } = useToast()

  const utils = api.useUtils()

  const { data: posts, isLoading, error: fetchError } = api.posts.getAll.useQuery()
  const { data: subscriptionPlan, isLoading: planLoading } = api.subscription.getPlan.useQuery()

  useEffect(() => {
    if (fetchError) {
      console.error("Error fetching posts:", fetchError);
      toast({
        title: "Error",
        description: fetchError.message,
        variant: "destructive",
      });
    }
  }, [fetchError, toast]);

  const createPost = api.posts.create.useMutation({
    onSuccess: async () => {
      await utils.posts.getAll.invalidate()
      setNewPost({ title: '', content: '' })
      toast({
        title: "Success",
        description: "Post created successfully!",
      })
    },
    onError: (error) => {
      console.error("Error creating post:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    },
  })

  const updatePost = api.posts.update.useMutation({
    onSuccess: async () => {
      await utils.posts.getAll.invalidate()
      setEditingPost(null)
      toast({
        title: "Success",
        description: "Post updated successfully!",
      })
    },
    onError: (error) => {
      console.error("Error updating post:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    },
  })

  const deletePost = api.posts.delete.useMutation({
    onMutate: async (deletedPost) => {
      await utils.posts.getAll.cancel()
      const previousPosts = utils.posts.getAll.getData()
      if (previousPosts) {
        utils.posts.getAll.setData(
          undefined,
          previousPosts.filter((post) => post.id !== deletedPost.id)
        )
      }
      return { previousPosts }
    },
    onSuccess: async () => {
      await utils.posts.getAll.invalidate()
      toast({
        title: "Success",
        description: "Post deleted successfully!",
      })
    },
    onError: (error, _, context) => {
      if (context?.previousPosts) {
        utils.posts.getAll.setData(undefined, context.previousPosts)
      }
      console.error("Error deleting post:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    },
    onSettled: async () => {
      await utils.posts.getAll.invalidate()
    },
  })

  const handleCreatePost = () => {
    if (newPost.title && newPost.content) {
      createPost.mutate({ title: newPost.title, content: newPost.content })
    }
  }

  const handleUpdatePost = () => {
    if (editingPost) {
      updatePost.mutate({ id: editingPost.id, title: editingPost.title, content: editingPost.content })
    }
  }

  const handleDeletePost = (id: number) => {
    deletePost.mutate({ id })
  }

  const postCount = posts?.length ?? 0;
  const maxPosts = subscriptionPlan?.maxPosts ?? Infinity;
  const hasReachedLimit = !subscriptionPlan?.isPro && postCount >= maxPosts;

  if (isLoading || planLoading) {
    return <div>Loading posts...</div>
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Post Dashboard</h1>
        <div className="flex items-center gap-2">
          {subscriptionPlan?.isPro ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-100 to-amber-200 text-amber-800 text-sm font-medium">
              <Crown className="h-4 w-4" />
              <span>Pro Plan</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{postCount} / {maxPosts} posts</span>
              <Link href="/pricing">
                <Button variant="outline" size="sm" className="ml-2">
                  <Crown className="mr-2 h-4 w-4" /> Upgrade
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
      
      {hasReachedLimit && !editingPost && (
        <Card className="mb-6 border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-800">Post limit reached</h3>
                <p className="text-sm text-amber-700 mt-1">
                  You've reached your limit of {maxPosts} posts. 
                  <Link href="/pricing" className="underline font-medium ml-1">
                    Upgrade to Pro
                  </Link> for unlimited posts!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{editingPost ? 'Edit Post' : 'Create New Post'}</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Post Title"
            value={editingPost ? editingPost.title : newPost.title}
            onChange={(e) => editingPost 
              ? setEditingPost({...editingPost, title: e.target.value})
              : setNewPost({...newPost, title: e.target.value})
            }
            className="mb-4"
            disabled={hasReachedLimit && !editingPost}
          />
          <Textarea
            placeholder="Post Content"
            value={editingPost ? editingPost.content || '' : newPost.content}
            onChange={(e) => editingPost
              ? setEditingPost({...editingPost, content: e.target.value})
              : setNewPost({...newPost, content: e.target.value})
            }
            className="mb-4"
            disabled={hasReachedLimit && !editingPost}
          />
        </CardContent>
        <CardFooter>
          {editingPost ? (
            <Button onClick={handleUpdatePost}>Update Post</Button>
          ) : (
            <Button 
              onClick={handleCreatePost} 
              disabled={hasReachedLimit}
            >
              <PlusCircle className="mr-2 h-4 w-4" /> 
              {hasReachedLimit ? 'Upgrade to Create More' : 'Create Post'}
            </Button>
          )}
        </CardFooter>
      </Card>

      {!posts || posts.length === 0 ? (
      <Card className="text-center p-6">
        <CardContent>
          <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">No Posts Yet</h2>
          <p className="text-muted-foreground mb-4">
            {hasReachedLimit 
              ? "You've reached your post limit. Upgrade to Pro to create more posts!"
              : "Create your first post to get started!"
            }
          </p>
          {hasReachedLimit ? (
            <Link href="/pricing">
              <Button>
                <Crown className="mr-2 h-4 w-4" /> Upgrade to Create Posts
              </Button>
            </Link>
          ) : (
            <Button onClick={() => document.querySelector('input')?.focus()}>
              <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Post
            </Button>
          )}
        </CardContent>
      </Card>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map(post => (
          <Card key={post.id}>
              <CardHeader>
                <CardTitle>{post.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{post.content}</p>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setEditingPost(post)}>
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button variant="destructive" onClick={() => handleDeletePost(post.id)}>
                  <Trash className="mr-2 h-4 w-4" /> Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}