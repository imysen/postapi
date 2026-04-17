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
  coverImage: string | null;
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

    // 提取文章中的第一张图片作为封面图 (coverImage) 返回给列表 API
    const imageMatches = Array.from(mdContent.matchAll(/!\[.*?\]\((.*?)\)/g));
    const coverImage = imageMatches.length > 0 ? imageMatches[0][1] : null;

    // Create a plain text excerpt (preserving newlines)
    const plainText = mdContent
      // 1. 将图片语法: ![alt](url) 替换为 "[图片]"，保留一点占位提示
      .replace(/!\[.*?\]\(.*?\)/g, '[图片]')
      // 2. 移除链接语法并保留链接文字: [text](url) -> text
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      // 3. 移除其它 Markdown 标记符号 (标题、加粗、斜体、列表、引用)
      .replace(/[#*>_\-`]/g, '')
      // 4. 将连续的空格变为空格 (保留换行符)
      .replace(/[ \t]+/g, ' ')
      // 5. 压缩多余的空行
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
      excerpt,
      coverImage
    });
  }
}

// Sort posts by date, descending
posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

fs.writeFileSync(outputFilePath, JSON.stringify(posts, null, 2));
console.log(`✅ Build successful! Processed ${posts.length} posts.`);
