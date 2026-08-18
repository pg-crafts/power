/**
 * build-content.js
 * 
 * Parses the 48 Laws markdown files into structured JSON data.
 * Run with: node build-content.js
 * Output: src/laws-data.js
 */

import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LAWS_DIR = join(__dirname, '..', 'Laws');
const OUTPUT = join(__dirname, 'laws-data.js');

// Roman numeral conversion
function toRoman(num) {
  const lookup = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let result = '';
  for (const [value, numeral] of lookup) {
    while (num >= value) {
      result += numeral;
      num -= value;
    }
  }
  return result;
}

/**
 * Parse a markdown law file into structured sections.
 */
function parseLawFile(content, filename) {
  const lines = content.split('\n');
  
  // Extract title from first heading
  const titleMatch = lines[0]?.match(/^#\s+(.+)/);
  const fullTitle = titleMatch ? titleMatch[1].trim() : filename;
  
  // Parse law number and short title
  const lawNumMatch = fullTitle.match(/Law\s+(\d+)\s*[—–-]\s*(.+)/);
  let number = 0;
  let title = fullTitle;
  
  if (lawNumMatch) {
    number = parseInt(lawNumMatch[1], 10);
    title = lawNumMatch[2].trim();
  }
  
  // Extract the opening quote (first blockquote)
  let quote = '';
  const quoteMatch = content.match(/>\s*\*"(.+?)"\*/s);
  if (quoteMatch) {
    quote = quoteMatch[1].trim();
  }
  
  // Split content into sections by ## headings
  const sections = {};
  const sectionRegex = /^##\s+(.+)/gm;
  let match;
  const sectionPositions = [];
  
  while ((match = sectionRegex.exec(content)) !== null) {
    sectionPositions.push({
      name: match[1].trim(),
      start: match.index + match[0].length
    });
  }
  
  for (let i = 0; i < sectionPositions.length; i++) {
    const start = sectionPositions[i].start;
    const end = i + 1 < sectionPositions.length ? sectionPositions[i + 1].start - sectionPositions[i + 1].name.length - 3 : content.length;
    let sectionContent = content.slice(start, end).trim();
    
    // Remove leading/trailing --- dividers
    sectionContent = sectionContent.replace(/^---\s*/g, '').replace(/\s*---$/g, '').trim();
    
    // Remove trailing navigation lines (← Law XX | Law YY →)
    sectionContent = sectionContent.replace(/\n*\*?←.*→\*?\s*$/g, '').trim();
    sectionContent = sectionContent.replace(/\n*\*?←.*\*?\s*$/g, '').trim();
    sectionContent = sectionContent.replace(/\n*\*Begin with Law.*→\*\s*$/g, '').trim();
    sectionContent = sectionContent.replace(/\n*\*← .+ \| .+ →\*\s*$/g, '').trim();
    
    const sectionName = sectionPositions[i].name;
    const key = normalizeSectionKey(sectionName);
    if (key) {
      sections[key] = {
        heading: sectionName,
        content: sectionContent
      };
    }
  }
  
  return {
    number,
    roman: number > 0 ? toRoman(number) : '',
    title,
    fullTitle,
    quote,
    sections
  };
}

function normalizeSectionKey(heading) {
  const h = heading.toLowerCase();
  if (h.includes('the law') && !h.includes('danger')) return 'law';
  if (h.includes('essence') && !h.includes('practice')) return 'essence';
  if (h.includes('essence in practice')) return 'essencePractice';
  if (h.includes('danger')) return 'danger';
  if (h.includes('in practice') && !h.includes('essence')) return 'practice';
  if (h.includes('historical') || h.includes('example')) return 'example';
  if (h.includes('reversal')) return 'reversal';
  if (h.includes('defense')) return 'defense';
  if (h.includes('one-line') || h.includes('reminder')) return 'reminder';
  if (h.includes('final word')) return 'finalWord';
  // For introduction sections
  if (h.includes('what this')) return 'whatIs';
  if (h.includes('nature')) return 'nature';
  if (h.includes('how to use')) return 'howToUse';
  if (h.includes('at a glance')) return 'atAGlance';
  if (h.includes('word before')) return 'wordBefore';
  return heading.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

/**
 * Parse the introduction file separately.
 */
function parseIntroduction(content) {
  const lines = content.split('\n');
  const titleMatch = lines[0]?.match(/^#\s+(.+)/);
  const title = titleMatch ? titleMatch[1].trim() : 'Introduction';
  
  let quote = '';
  const quoteMatch = content.match(/>\s*\*"(.+?)"\*/s);
  if (quoteMatch) {
    quote = quoteMatch[1].trim();
  }
  
  // Get subtitle
  let subtitle = '';
  const subtitleMatch = content.match(/^###\s+(.+)/m);
  if (subtitleMatch) {
    subtitle = subtitleMatch[1].trim();
  }
  
  // Parse sections
  const sections = {};
  const sectionRegex = /^##\s+(.+)/gm;
  let match;
  const sectionPositions = [];
  
  while ((match = sectionRegex.exec(content)) !== null) {
    sectionPositions.push({
      name: match[1].trim(),
      start: match.index + match[0].length
    });
  }
  
  for (let i = 0; i < sectionPositions.length; i++) {
    const start = sectionPositions[i].start;
    const end = i + 1 < sectionPositions.length ? sectionPositions[i + 1].start - sectionPositions[i + 1].name.length - 3 : content.length;
    let sectionContent = content.slice(start, end).trim();
    sectionContent = sectionContent.replace(/^---\s*/g, '').replace(/\s*---$/g, '').trim();
    sectionContent = sectionContent.replace(/\n*\*?←.*→\*?\s*$/g, '').trim();
    sectionContent = sectionContent.replace(/\n*\*Begin with Law.*→\*\s*$/g, '').trim();
    
    const key = normalizeSectionKey(sectionPositions[i].name);
    if (key) {
      sections[key] = {
        heading: sectionPositions[i].name,
        content: sectionContent
      };
    }
  }
  
  return {
    title,
    subtitle,
    quote,
    sections
  };
}

// Main execution
function main() {
  const files = readdirSync(LAWS_DIR).filter(f => f.endsWith('.md')).sort();
  
  let introduction = null;
  const laws = [];
  
  for (const file of files) {
    const content = readFileSync(join(LAWS_DIR, file), 'utf-8');
    
    if (file.startsWith('00_')) {
      introduction = parseIntroduction(content);
      console.log(`✓ Parsed introduction`);
    } else {
      const law = parseLawFile(content, file);
      laws.push(law);
      console.log(`✓ Parsed Law ${law.number}: ${law.title}`);
    }
  }
  
  // Sort by law number
  laws.sort((a, b) => a.number - b.number);
  
  // Build the output module
  const output = `// Auto-generated by build-content.js — do not edit manually
// Generated: ${new Date().toISOString()}

export const introduction = ${JSON.stringify(introduction, null, 2)};

export const laws = ${JSON.stringify(laws, null, 2)};

export const lawTitles = [
${laws.map(l => `  { number: ${l.number}, roman: "${l.roman}", title: ${JSON.stringify(l.title)} }`).join(',\n')}
];
`;
  
  writeFileSync(OUTPUT, output, 'utf-8');
  console.log(`\n✅ Generated ${OUTPUT}`);
  console.log(`   ${laws.length} laws + introduction`);
}

main();
