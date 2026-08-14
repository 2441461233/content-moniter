/**
 * AI 领域词库:用于「AI 雷达」过滤与词云加权
 * 纯拉丁词按词边界匹配,中文词按包含匹配
 */
export const AI_TERMS = [
  // 模型与厂商
  'AI', 'AIGC', 'AGI', 'GPT', 'ChatGPT', 'OpenAI', 'o3', 'o4', 'DeepSeek', 'Claude', 'Anthropic',
  'Gemini', 'Gemma', 'Grok', 'xAI', 'Llama', 'Mistral', 'Kimi', '月之暗面', '豆包', '通义', '千问', 'Qwen',
  '文心', '混元', '智谱', 'GLM', 'MiniMax', '阶跃星辰', '面壁', '百川', '零一万物', '讯飞', '星火',
  'Manus', 'Copilot', 'Cursor', 'Windsurf', 'Perplexity',
  // 生成式工具
  'Sora', 'Veo', '可灵', 'Kling', '即梦', 'Runway', 'Pika', 'Luma', '海螺', 'Hailuo', 'Vidu', 'PixVerse',
  'Midjourney', 'MJ', 'Stable Diffusion', 'SD', 'ComfyUI', 'Flux', 'HeyGen', 'Synthesia',
  'Suno', 'Udio', 'Mureka', 'Riffusion',
  // 技术概念
  '大模型', 'LLM', '多模态', 'Agent', '智能体', 'RAG', 'MCP', '微调', '蒸馏', '推理模型', '开源模型',
  '具身智能', '人形机器人', '机器人', '自动驾驶', 'FSD', '提示词', '工作流', '数字人',
  '文生图', '文生视频', '图生视频', '视频生成', '语音合成', 'TTS', 'Vibe Coding',
  'AI绘画', 'AI视频', 'AI音乐', 'AI短剧', 'AI搜索', 'AI眼镜', 'AI手机', 'AI编程', 'AI伴侣',
  // 算力与产业
  '英伟达', 'NVIDIA', '黄仁勋', '算力', 'H20', '昇腾', '寒武纪', '光刻', '芯片', '半导体',
  // 公司与人物
  '马斯克', '奥特曼', 'Altman', '扎克伯格', '谷歌', 'Google', '微软', 'Meta', '苹果', 'Apple',
  '阿里', '腾讯', '字节', '百度', '华为', 'DeepMind', 'Hugging Face',
  // 科研
  'arXiv', '论文', 'Transformer', '扩散模型', '神经',
]

/** AIMV / AI 音乐视频 专项追踪词 */
export const AIMV_TERMS = [
  'AIMV', 'AI MV', 'AI音乐', 'AI歌曲', 'AI歌手', '音乐生成', '音乐视频', 'AI翻唱', 'AI作曲',
  'Suno', 'Udio', 'Mureka', 'Riffusion', 'Stable Audio', '海绵音乐', '天工', '网易天音',
  'AI短剧', 'AI动画', 'AI电影',
]

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const latinRe = /^[\x20-\x7e]+$/
const boundaryCache = new Map<string, RegExp | null>()

function matcherFor(term: string): RegExp | null {
  if (boundaryCache.has(term)) return boundaryCache.get(term)!
  // 纯拉丁词需要词边界,避免 AI 命中 Said/Email 之类
  const re = latinRe.test(term)
    ? new RegExp(`(^|[^A-Za-z0-9])${escapeRe(term)}([^A-Za-z0-9]|$)`, 'i')
    : null
  boundaryCache.set(term, re)
  return re
}

export function matchTerm(title: string, term: string): boolean {
  const re = matcherFor(term)
  if (re) return re.test(title)
  return title.includes(term)
}

export function matchAny(title: string, terms: string[]): boolean {
  for (const t of terms) if (matchTerm(title, t)) return true
  return false
}

/** 返回标题命中的所有词库词(用于词云加权) */
export function matchedTerms(title: string, terms: string[]): string[] {
  return terms.filter((t) => matchTerm(title, t))
}
