#!/usr/bin/env node
// 博客文章风格检查：node check-post.mjs <file.md> [...]
// 无依赖。输出 error / warn 两类，统计项仅供参考。

import { readFileSync } from 'node:fs';

const FILES = process.argv.slice(2);
if (FILES.length === 0) {
  console.error('用法: node check-post.mjs <文章路径> [更多路径]');
  process.exit(2);
}

const BANNED = [
  '赋能', '抓手', '闭环', '护城河', '范式', '生态位', '深度剖析', '全方位', '系统性',
  '颗粒度', '组合拳', '顶层设计', '降本增效', '值得注意的是', '不难发现', '众所周知',
  '显而易见', '毋庸置疑', '总而言之', '综上所述', '归根结底', '一言以蔽之',
  '在当今', '扮演着重要角色', '发挥着重要作用', '具有深远意义',
  '干货', '保姆级', '一文读懂', '深入浅出', '庖丁解牛', '如虎添翼', '游刃有余',
  '恰到好处', '相得益彰', '不可或缺', '举足轻重', '至关重要',
  '极大地', '显著地', '有效地', '完美地',
];

const PARAGRAPH_OPENERS = ['首先', '其次', '再次', '最后，', '此外', '同时，', '总的来说', '接下来'];
const ENDING_CLICHES = ['希望本文', '希望对你有帮助', '以上就是', '总结与展望', '本文到此'];
const HYPE = ['强大', '灵活', '高效', '便捷', '优雅', '极佳', '优异'];
const FAKE_METRIC = /(提升|提高|降低|减少|缩短)[了]?\s*\d+\s*(%|倍|毫秒|秒|倍以上)/g;
const HEADING_CLICHE = /(详解|深入理解|一文搞懂|浅谈|初探|全解析|完全指南|从入门到精通)/;

const RE_CJK = /[\u4e00-\u9fff]/;
const RE_EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function stripCodeAndInline(text) {
  const blank = (m) => '\n'.repeat((m.match(/\n/g) || []).length);
  return text
    .replace(/```[\s\S]*?```/g, blank)
    .replace(/`[^`\n]*`/g, '')
    .replace(/\{%[\s\S]*?%\}/g, blank);
}

function lines(text) {
  return text.split(/\r?\n/);
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { fm: null, body: raw, offset: 0 };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return { fm, body: raw.slice(m[0].length), offset: m[0].split('\n').length - 1 };
}

function count(text, needle) {
  let n = 0;
  let i = 0;
  while ((i = text.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
  return n;
}

let totalErrors = 0;
let totalWarnings = 0;

for (const file of FILES) {
  let raw;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (e) {
    console.error(`无法读取 ${file}: ${e.message}`);
    process.exitCode = 1;
    continue;
  }

  const errors = [];
  const warnings = [];
  const err = (line, msg) => errors.push({ line, msg });
  const warn = (line, msg) => warnings.push({ line, msg });

  const { fm, body, offset } = parseFrontmatter(raw);
  const bodyLines = lines(body);

  // ---------- frontmatter ----------
  if (!fm) {
    err(1, '缺少 frontmatter');
  } else {
    for (const key of ['title', 'date', 'updated', 'categories', 'tags']) {
      if (!(key in fm)) err(1, `frontmatter 缺少 ${key}`);
    }
    if (!('cover' in fm)) warn(1, 'frontmatter 缺少 cover（有封面资源时补上）');
    if (fm.update && !fm.updated) warn(1, '字段写成 update，应为 updated');
    for (const key of ['date', 'updated']) {
      if (fm[key] && !/^\d{4}-\d{2}-\d{2}$/.test(fm[key])) {
        warn(1, `${key} 未补零或格式异常: ${fm[key]}，应为 YYYY-MM-DD`);
      }
    }
    if (fm.cover && !/^\/images\/posts\//.test(fm.cover)) {
      warn(1, `cover 路径不符合 /images/posts/<slug>/cover.png: ${fm.cover}`);
    }
    const tagLines = raw.match(/^tags:\s*\n((?:\s+-\s*.+\n)+)/m);
    if (tagLines) {
      const n = tagLines[1].trim().split(/\n/).length;
      if (n < 3) warn(1, `tags 只有 ${n} 个，建议至少 3 个`);
      if (n > 10) warn(1, `tags 有 ${n} 个，偏多，只保留真正检索会用到的`);
    }
  }

  const prose = stripCodeAndInline(body);
  const proseLines = lines(prose);
  const chars = prose.replace(/\s/g, '').length;

  // ---------- 结构 ----------
  let seenH1 = false;
  let prevLevel = 0;
  let firstHrAfterIntro = false;
  let h1Count = 0;
  let listLines = 0;
  let numberedHeading = false;

  bodyLines.forEach((line, i) => {
    const ln = i + offset + 1;
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = h[2].trim();
      if (level === 1) h1Count++;
      if (!seenH1) {
        seenH1 = true;
        if (level !== 1) warn(ln, `首个标题是 H${level}，应为 #`);
        if (level === 1 && !firstHrAfterIntro) warn(ln, '开篇段后缺少 --- 分隔线');
      } else if (level > prevLevel + 1) {
        warn(ln, `标题层级跳跃: H${prevLevel} → H${level}`);
      }
      if (level === 1 && prevLevel === 0) prevLevel = 1;
      else prevLevel = level;
      if (/^#{1,2}\s+\d+[.、]/.test(line)) numberedHeading = true;
      if (HEADING_CLICHE.test(text)) warn(ln, `标题含套话: ${text}`);
      if (text.includes('`')) warn(ln, `标题含反引号，应去掉代码标记: ${text}`);
    } else if (line.trim() === '---' && !seenH1) {
      firstHrAfterIntro = true;
    }
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) listLines++;
  });

  if (!seenH1) err(1, '没有任何标题');
  if (h1Count < 3) warn(1, `一级小节只有 ${h1Count} 个，习惯是 4–10 个`);
  if (h1Count > 12) warn(1, `一级小节有 ${h1Count} 个，可能过于细碎`);

  // 总结章
  bodyLines.forEach((line, i) => {
    if (/^#{1,3}\s*(总结|小结|写在最后|结语)\s*$/.test(line.trim())) {
      warn(i + offset + 1, '出现总结章，本站文章默认不收尾总结');
    }
  });

  // 开篇长度
  const introEnd = bodyLines.findIndex((l) => l.trim() === '---');
  if (introEnd > 0) {
    const introChars = bodyLines
      .slice(0, introEnd)
      .filter((l) => !/^\s*\|/.test(l))
      .join('')
      .replace(/\s/g, '').length;
    if (introChars > 260) warn(1, `开篇 ${introChars} 字，偏长（建议 2–4 句）`);
    if (introChars === 0) err(1, '开篇为空');
  }

  // 列表占比
  const nonEmpty = bodyLines.filter((l) => l.trim()).length || 1;
  const listRatio = listLines / nonEmpty;
  if (listRatio > 0.5) warn(1, `列表占比 ${(listRatio * 100).toFixed(0)}%，超过 50%`);

  // ---------- 禁用词 ----------
  proseLines.forEach((line, i) => {
    const ln = i + offset + 1;
    for (const w of BANNED) {
      if (line.includes(w)) err(ln, `禁用词「${w}」`);
    }
    const open = line.match(/^\s*([^\s，。].{0,6}?)[，,]/);
    if (open) {
      for (const w of PARAGRAPH_OPENERS) {
        if (open[1].startsWith(w)) warn(ln, `段首过渡词「${w}」`);
      }
    }
    for (const w of ENDING_CLICHES) {
      if (line.includes(w)) err(ln, `结尾套话「${w}」`);
    }
    for (const w of HYPE) {
      if (new RegExp(`${w}的(特性|功能|机制|设计)`).test(line)) warn(ln, `空转形容词「${w}」`);
    }
    if (RE_EMOJI.test(line)) err(ln, '出现 emoji');
    const fm2 = line.match(FAKE_METRIC);
    if (fm2) warn(ln, `无来源量化「${fm2[0]}」，补测试条件或删除`);
    if (/([\u4e00-\u9fff])[!！]/.test(line)) {
      warn(ln, '中文句中用了感叹号');
    }
    // 中英文之间缺空格
    const badSpace = line.match(/[\u4e00-\u9fff][A-Za-z]{2,}|[A-Za-z]{2,}[\u4e00-\u9fff]/);
    if (badSpace && !/https?:\/\//.test(line)) {
      warn(ln, `中英文之间缺少空格: 「${badSpace[0]}」`);
    }
    // 半角标点紧跟中文
    const halfPunct = line.match(/[\u4e00-\u9fff][,;:?!]/);
    if (halfPunct) warn(ln, `中文后使用半角标点: 「${halfPunct[0]}」`);
  });

  // ---------- 风格指纹 ----------
  const marks = {
    '我们': count(prose, '我们'),
    '其实/实际上': count(prose, '其实') + count(prose, '实际上'),
    '简单来说': count(prose, '简单来说'),
    '需要注意的是': count(prose, '需要注意的是'),
    '本质': count(prose, '本质'),
    '——': count(prose, '——'),
    '==高亮': (prose.match(/==[^=\n]+==/g) || []).length,
    'note': (body.match(/\{%\s*note/g) || []).length,
    '表格': (body.match(/^\|\s*---/gm) || []).length,
    '引用': (prose.match(/^> /gm) || []).length,
  };

  if (marks['我们'] > Math.max(8, Math.ceil(chars / 200))) {
    warn(1, `「我们」${marks['我们']} 次，密度偏高，检查是否在替代具体主语（如调用方、业务代码）`);
  }
  if (marks['其实/实际上'] > 2) warn(1, '「其实/实际上」超过 2 次');
  if (marks['简单来说'] > 2) warn(1, '「简单来说」超过 2 次');
  if (marks['需要注意的是'] > 2) warn(1, '「需要注意的是」超过 2 次');
  if (marks['本质'] > 4) warn(1, '「本质」超过 4 次');
  if (marks['——'] > 1) warn(1, `破折号 ${marks['——']} 处，建议 ≤1`);
  if (marks['==高亮'] > 8) warn(1, `==高亮== ${marks['==高亮']} 处，建议 3–8 处`);
  if (marks['note'] > Math.max(6, Math.ceil(chars / 600))) {
    warn(1, `note 组件 ${marks['note']} 处，密度偏高，检查是否在套模板`);
  }

  // 整段高亮
  bodyLines.forEach((line, i) => {
    if (/^\s*==.+=+\s*$/.test(line)) warn(i + offset + 1, '整段高亮，应只标句中承重从句');
  });

  // 代码块语言（只查开合围栏中的开始行）
  let inFence = false;
  bodyLines.forEach((line, i) => {
    if (!/^\s*```/.test(line)) return;
    if (!inFence) {
      inFence = true;
      if (/^```\s*$/.test(line.trim())) warn(i + offset + 1, '代码块未标注语言');
    } else {
      inFence = false;
    }
  });

  // 无来源量化（中文表述）
  const vague = prose.match(/(大幅|显著|极大|数倍|成倍)(提升|提高|降低|减少|加快|优化)/g);
  if (vague) warn(1, `模糊量化 ${[...new Set(vague)].join('、')}，补具体数值或删除`);

  // ---------- 输出 ----------
  totalErrors += errors.length;
  totalWarnings += warnings.length;

  console.log(`\n=== ${file} ===`);
  console.log(`字数 ${chars} ｜ H1 ${h1Count} ｜ 表格 ${marks['表格']} ｜ note ${marks['note']} ｜ 引用 ${marks['引用']} ｜ 高亮 ${marks['==高亮']} ｜ 列表占比 ${(listRatio * 100).toFixed(0)}%`);
  if (numberedHeading) console.log('提示: 标题带序号，确认是有意沿用旧系列编号');
  if (errors.length) {
    console.log(`\nERROR (${errors.length})`);
    for (const e of errors) console.log(`  ✗ ${e.line === 1 ? '全文' : 'L' + e.line} ${e.msg}`);
  }
  if (warnings.length) {
    console.log(`\nWARN (${warnings.length})`);
    const groups = new Map();
    for (const w of warnings) {
      const rule = w.msg.split(/[:：]/)[0];
      if (!groups.has(rule)) groups.set(rule, []);
      groups.get(rule).push(w);
    }
    for (const [rule, ws] of groups) {
      const ls = [...new Set(ws.map((w) => w.line))];
      const where = ls.includes(1) ? '全文' : ls.slice(0, 6).map((l) => 'L' + l).join(', ');
      const more = ls.length > 6 ? ` …共 ${ls.length} 处` : '';
      const samples = [...new Set(ws.map((w) => w.msg.replace(/^[^:：]+[:：]\s*/, '')).filter((m) => m && m !== rule))].slice(0, 3);
      const detail = samples.length ? ` — ${samples.join(' / ')}` : '';
      console.log(`  ! ${rule}${detail} （${where}${more}）`);
    }
  }
  if (!errors.length && !warnings.length) console.log('\n全部通过');
}

console.log(`\n合计: ${totalErrors} error, ${totalWarnings} warn`);
process.exitCode = totalErrors > 0 ? 1 : 0;
