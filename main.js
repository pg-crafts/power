/**
 * main.js — 48 Laws of Power
 * 
 * Hash-based router, law index rendering, law detail view,
 * introduction view, keyboard navigation.
 */

import { introduction, laws, lawTitles } from './laws-data.js';

// ── DOM References ──────────────────────────────────────────────

const heroSection = document.getElementById('hero-section');
const lawsIndex = document.getElementById('laws-index');
const lawsGrid = document.getElementById('laws-grid');
const lawDetail = document.getElementById('law-detail');
const lawDetailInner = document.getElementById('law-detail-inner');
const introView = document.getElementById('intro-view');
const introViewInner = document.getElementById('intro-view-inner');
const siteFooter = document.getElementById('site-footer');
const navLinks = document.querySelectorAll('.nav-link');

// ── State ───────────────────────────────────────────────────────

let currentView = 'home'; // 'home' | 'law' | 'introduction'
let currentLawNumber = null;


// ── Markdown to HTML (lightweight) ──────────────────────────────

function mdToHtml(text) {
  if (!text) return '';
  
  let html = text;
  
  // Remove trailing navigation lines (e.g., "← Introduction | Law 02 →")
  html = html.replace(/\n*\*?←.*→\*?\s*$/g, '');
  html = html.replace(/\n*\*?←.*\*?\s*$/g, '');
  
  // Remove horizontal rules
  html = html.replace(/^---+\s*$/gm, '');
  
  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  
  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  
  // Blockquotes
  html = html.replace(/^>\s*(.+)/gm, '<blockquote>$1</blockquote>');
  // Merge consecutive blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '\n');
  
  // Unordered lists
  html = html.replace(/^- (.+)/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);
  
  // Paragraphs — wrap non-tag lines
  const lines = html.split('\n\n');
  html = lines.map(block => {
    block = block.trim();
    if (!block) return '';
    if (block.startsWith('<')) return block;
    return `<p>${block.replace(/\n/g, ' ')}</p>`;
  }).join('\n');
  
  return html;
}


// ── Extract excerpt from law data ───────────────────────────────

function getExcerpt(law) {
  // Use the quote if available, otherwise first section content
  if (law.quote) {
    return law.quote.length > 140 ? law.quote.substring(0, 140) + '…' : law.quote;
  }
  if (law.sections.law) {
    const text = law.sections.law.content;
    return text.length > 140 ? text.substring(0, 140) + '…' : text;
  }
  return '';
}


// ── Render Law Index ────────────────────────────────────────────

function renderLawsGrid() {
  lawsGrid.innerHTML = '';
  
  laws.forEach((law, index) => {
    const card = document.createElement('a');
    card.className = 'law-card';
    card.href = `#/law/${law.number}`;
    card.setAttribute('role', 'article');
    card.setAttribute('tabindex', '0');
    card.style.animationDelay = `${index * 30}ms`;
    
    card.innerHTML = `
      <span class="law-card-number">${String(law.number).padStart(2, '0')}</span>
      <div class="law-card-content">
        <h3 class="law-card-title">${law.title}</h3>
        <p class="law-card-excerpt">${getExcerpt(law)}</p>
      </div>
    `;
    
    lawsGrid.appendChild(card);
  });
}


// ── Render Law Detail ───────────────────────────────────────────

function renderLawDetail(lawNumber) {
  const law = laws.find(l => l.number === lawNumber);
  if (!law) return;
  
  currentLawNumber = lawNumber;
  
  // Section order
  const sectionOrder = [
    'law', 'essence', 'essencePractice', 'danger', 
    'practice', 'example', 'reversal', 'defense', 
    'finalWord', 'reminder'
  ];
  
  let sectionsHtml = '';
  
  for (const key of sectionOrder) {
    const section = law.sections[key];
    if (!section) continue;
    
    const isReminder = key === 'reminder';
    const extraClass = isReminder ? ' reminder' : '';
    
    sectionsHtml += `
      <div class="law-section${extraClass}">
        <h3 class="law-section-heading">${section.heading}</h3>
        <div class="law-section-content">${mdToHtml(section.content)}</div>
      </div>
    `;
  }
  
  // Navigation
  const prevLaw = laws.find(l => l.number === lawNumber - 1);
  const nextLaw = laws.find(l => l.number === lawNumber + 1);
  
  let navHtml = '<nav class="law-nav" aria-label="Law navigation">';
  
  if (prevLaw) {
    navHtml += `
      <a href="#/law/${prevLaw.number}" class="law-nav-link prev">
        <span class="law-nav-label">← Previous</span>
        <span class="law-nav-title">Law ${prevLaw.number} — ${prevLaw.title}</span>
      </a>
    `;
  } else {
    navHtml += '<div></div>';
  }
  
  navHtml += `<a href="#/" class="law-nav-back">Index</a>`;
  
  if (nextLaw) {
    navHtml += `
      <a href="#/law/${nextLaw.number}" class="law-nav-link next">
        <span class="law-nav-label">Next →</span>
        <span class="law-nav-title">Law ${nextLaw.number} — ${nextLaw.title}</span>
      </a>
    `;
  } else {
    navHtml += '<div></div>';
  }
  
  navHtml += '</nav>';
  
  lawDetailInner.innerHTML = `
    <header class="law-header">
      <span class="law-header-number">Law ${law.number}</span>
      <h1 class="law-header-title">${law.title}</h1>
      ${law.quote ? `
        <div class="law-header-quote">
          <p>${law.quote}</p>
        </div>
      ` : ''}
    </header>
    ${sectionsHtml}
    ${navHtml}
  `;
  
  // Update page title
  document.title = `Law ${law.number} — ${law.title} | 48 Laws of Power`;
}


// ── Render Introduction ─────────────────────────────────────────

function renderIntroduction() {
  if (!introduction) return;
  
  const sectionOrder = ['whatIs', 'nature', 'howToUse', 'atAGlance', 'wordBefore'];
  let sectionsHtml = '';
  
  for (const key of sectionOrder) {
    const section = introduction.sections[key];
    if (!section) continue;
    
    // Skip the "at a glance" table — we have the full index
    if (key === 'atAGlance') continue;
    
    sectionsHtml += `
      <div class="intro-section">
        <h3 class="intro-section-heading">${section.heading}</h3>
        <div class="intro-section-content">${mdToHtml(section.content)}</div>
      </div>
    `;
  }
  
  introViewInner.innerHTML = `
    <header class="intro-header">
      <div class="section-ornament" aria-hidden="true">
        <span class="ornament-line"></span>
        <span class="ornament-diamond">◆</span>
        <span class="ornament-line"></span>
      </div>
      <h1 class="intro-header-title">${introduction.title}</h1>
      ${introduction.subtitle ? `<p class="intro-header-subtitle">${introduction.subtitle}</p>` : ''}
      ${introduction.quote ? `
        <div class="law-header-quote" style="margin-top: var(--space-2xl);">
          <p>${introduction.quote}</p>
        </div>
      ` : ''}
    </header>
    ${sectionsHtml}
    <div style="text-align: center; margin-top: var(--space-4xl);">
      <a href="#/" class="hero-cta">
        <span>View All 48 Laws</span>
        <span class="hero-cta-arrow" aria-hidden="true">→</span>
      </a>
    </div>
  `;
  
  document.title = 'Introduction — The 48 Laws of Power';
}


// ── Router ──────────────────────────────────────────────────────

function showView(view) {
  // Hide everything
  heroSection.style.display = 'none';
  lawsIndex.style.display = 'none';
  lawDetail.classList.remove('active');
  lawDetail.setAttribute('aria-hidden', 'true');
  introView.classList.remove('active');
  introView.setAttribute('aria-hidden', 'true');
  siteFooter.style.display = 'none';
  
  // Update nav active state
  navLinks.forEach(link => link.classList.remove('active'));
  
  switch (view) {
    case 'home':
      heroSection.style.display = '';
      lawsIndex.style.display = '';
      siteFooter.style.display = '';
      document.querySelector('[data-nav="home"]')?.classList.add('active');
      document.title = 'The 48 Laws of Power';
      currentView = 'home';
      currentLawNumber = null;
      break;
      
    case 'law':
      lawDetail.classList.add('active');
      lawDetail.setAttribute('aria-hidden', 'false');
      siteFooter.style.display = '';
      currentView = 'law';
      break;
      
    case 'introduction':
      introView.classList.add('active');
      introView.setAttribute('aria-hidden', 'false');
      siteFooter.style.display = '';
      document.querySelector('[data-nav="introduction"]')?.classList.add('active');
      currentView = 'introduction';
      currentLawNumber = null;
      break;
  }
}

function handleRoute() {
  const hash = window.location.hash || '#/';
  
  // Law detail: #/law/1
  const lawMatch = hash.match(/^#\/law\/(\d+)$/);
  if (lawMatch) {
    const num = parseInt(lawMatch[1], 10);
    if (num >= 1 && num <= 48) {
      showView('law');
      renderLawDetail(num);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
  }
  
  // Introduction: #/introduction
  if (hash === '#/introduction') {
    showView('introduction');
    renderIntroduction();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  
  // Default: home
  showView('home');
  
  // If hash points to laws-index, scroll there
  if (hash === '#laws-index') {
    setTimeout(() => {
      document.getElementById('laws-index')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }
}


// ── Keyboard Navigation ─────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (currentView !== 'law' || !currentLawNumber) return;
  
  // Don't intercept if user is typing in an input
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  
  if (e.key === 'ArrowLeft' && currentLawNumber > 1) {
    e.preventDefault();
    window.location.hash = `#/law/${currentLawNumber - 1}`;
  } else if (e.key === 'ArrowRight' && currentLawNumber < 48) {
    e.preventDefault();
    window.location.hash = `#/law/${currentLawNumber + 1}`;
  } else if (e.key === 'Escape') {
    e.preventDefault();
    window.location.hash = '#/';
  }
});


// ── Nav scroll behavior ─────────────────────────────────────────

let lastScrollY = window.scrollY;
const nav = document.getElementById('site-nav');

window.addEventListener('scroll', () => {
  const currentScrollY = window.scrollY;
  
  if (currentView === 'home') {
    // On home, hide nav when scrolling down past hero, show when scrolling up
    if (currentScrollY > window.innerHeight && currentScrollY > lastScrollY) {
      nav.classList.add('nav-hidden');
    } else {
      nav.classList.remove('nav-hidden');
    }
  } else {
    // On other views, always show nav
    nav.classList.remove('nav-hidden');
  }
  
  lastScrollY = currentScrollY;
}, { passive: true });


// ── Initialize ──────────────────────────────────────────────────

function init() {
  renderLawsGrid();
  handleRoute();
  window.addEventListener('hashchange', handleRoute);
}

// Wait for DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
