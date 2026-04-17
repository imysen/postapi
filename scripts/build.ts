import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { config } from '../config.js';

const postsDir = path.resolve(process.cwd(), config.postsDir);
const outputFilePath = path.resolve(process.cwd(), 'src', 'posts.json');

// Ensure output dir exists
if (!fs.existsSync(path.dirname(outputFilePath))) {
  fs.mkdirSync(path.dirname(outputFilePath), { recursive: true });
}

interface Post {
  filename: string;
  title: string;
  date: string;
  content: string;
  excerpt: string;
}

const posts: Post[] = [];

if (fs.existsSync(postsDir)) {
  const files = fs.readdirSync(postsDir).filter((f: string) => f.endsWith('.md'));
  
  for (const file of files) {
    const filePath = path.join(postsDir, file);
    const mdContent = fs.readFileSync(filePath, 'utf-8');
    
    // Extract title (first H1) or fallback to filename
    const titleMatch = mdContent.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : file.replace('.md', '');
    
    const stats = fs.statSync(filePath);
    const date = stats.mtime.toISOString();
    
    const content = config.returnFormat === 'html' 
      ? marked.parse(mdContent) as string
      : mdContent;

    // Create a plain text excerpt (preserving newlines)
    const plainText = mdContent
      .replace(/[#*>_\-\[\]()!]/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    // 如果超过设定的长度，则截断并补充省略号
    const excerpt = plainText.length > config.excerptLength 
      ? plainText.slice(0, config.excerptLength) + '...' 
      : plainText;
    
    posts.push({
      filename: file.replace('.md', ''),
      title,
      date,
      content,
      excerpt
    });
  }
}

// Sort posts by date, descending
posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

fs.writeFileSync(outputFilePath, JSON.stringify(posts, null, 2));
console.log(`✅ Build successful! Processed ${posts.length} posts.`);
