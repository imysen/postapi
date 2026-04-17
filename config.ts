export const config = {
  // 每页返回的文章数量
  pageSize: 20,
  // 列表返回时的摘要截取长度
  excerptLength: 150,
  // 文章内容返回格式: 'html' 或 'markdown'
  returnFormat: 'html' as 'html' | 'markdown',
  // 在本地存放 Markdown 文件的文件夹名
  postsDir: 'posts',
};
