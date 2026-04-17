import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { config } from '../config';

// Import the pre-built JSON directly. Wrangler will bundle this into the worker.
import postsData from './posts.json';

const app = new Hono();

// Enable CORS if you are calling it from a different origin domain front-end
app.use('/api/*', cors());

// Health check
app.get('/', (c) => c.text('Cloudflare Worker Post API is running!'));

// API 1: Get latest posts (pagination)
app.get('/api/posts', (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || config.pageSize.toString());
  
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  
  // Omit the main content for the list view to save bandwidth
  const paginatedPosts = postsData.slice(startIndex, endIndex).map(post => ({
    filename: post.filename,
    title: post.title,
    date: post.date,
    excerpt: post.excerpt,
    coverImage: post.coverImage
  }));

  return c.json({
    total: postsData.length,
    page,
    limit,
    totalPages: Math.ceil(postsData.length / limit),
    data: paginatedPosts
  });
});

// API 2: Get a single post by filename
app.get('/api/post/:filename', (c) => {
  const filename = c.req.param('filename');
  const post = postsData.find(p => p.filename === filename);
  
  if (!post) {
    return c.json({ error: 'Post not found', filename }, 404);
  }
  
  return c.json({
    filename: post.filename,
    title: post.title,
    date: post.date,
    content: post.content
  });
});

export default app;
