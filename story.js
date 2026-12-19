import { IDOLS } from './data.js';

export class StoryPlayer {
  constructor(rootEl) {
    this.root = rootEl;
    this.lines = [];
    this.index = 0;
    this.onDone = null;
    this.chusiSpriteOverride = null;
    this.badgeEl = rootEl.querySelector('#story-chapter-tag');
    this.portraitEl = rootEl.querySelector('#story-portrait');
    this.avatarFallbackEl = rootEl.querySelector('#story-avatar-fallback');
    this.speakerEl = rootEl.querySelector('#story-speaker');
    this.textEl = rootEl.querySelector('#story-text');
    this.progressEl = rootEl.querySelector('#story-progress');
    this.nextBtn = rootEl.querySelector('#story-next-btn');
    this.skipBtn = rootEl.querySelector('#story-skip-btn');
    this.cardEl = rootEl.querySelector('#story-dialogue-box');

    this.nextBtn.addEventListener('click', () => this.advance());
    this.cardEl.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      this.advance();
    });
    this.skipBtn.addEventListener('click', () => this.finish());
  }

  setChusiSprite(src) {
    this.chusiSpriteOverride = src || null;
  }

  play(tag, lines, onDone) {
    this.lines = Array.isArray(lines) ? lines : [];
    this.index = 0;
    this.onDone = onDone;
    if (!this.lines.length) {
      this.finish();
      return;
    }
    this.badgeEl.textContent = tag || 'STORY';
    this.root.hidden = false;
    this.renderCurrent();
    this.nextBtn.focus({ preventScroll: true });
  }

  renderCurrent() {
    const line = this.lines[this.index];
    if (!line) {
      this.finish();
      return;
    }
    const idol = IDOLS[line.speaker];
    if (idol) {
      this.portraitEl.src = line.speaker === 'chusi' && this.chusiSpriteOverride ? this.chusiSpriteOverride : idol.sprite;
      this.portraitEl.alt = line.name || idol.name;
      this.portraitEl.hidden = false;
      this.avatarFallbackEl.hidden = true;
      this.speakerEl.textContent = `${line.name || idol.name} · ${idol.colorName}`;
      this.speakerEl.style.setProperty('--speaker-color', idol.color);
    } else if (line.speaker === 'neka') {
      this.portraitEl.src = './assets/otaku_neka.png';
      this.portraitEl.alt = '전설의 오타 네카';
      this.portraitEl.hidden = false;
      this.avatarFallbackEl.hidden = true;
      this.speakerEl.textContent = line.name || '전설의 오타 「네카」 · VIP';
      this.speakerEl.style.setProperty('--speaker-color', '#ffdf4d');
    } else {
      this.portraitEl.hidden = true;
      this.avatarFallbackEl.hidden = false;
      this.avatarFallbackEl.textContent = line.speaker === 'otaku' ? '🔦' : '🎧';
      this.speakerEl.textContent = line.name || (line.speaker === 'otaku' ? '라이브 관객' : '스태프');
      this.speakerEl.style.setProperty('--speaker-color', line.speaker === 'otaku' ? '#ffd83b' : '#94a3b8');
    }

    this.textEl.textContent = line.text;
    this.progressEl.textContent = `${this.index + 1} / ${this.lines.length}`;
    this.nextBtn.textContent = this.index === this.lines.length - 1 ? '무대로!' : '다음 ▸';
  }

  advance() {
    if (this.root.hidden) return;
    this.index++;
    if (this.index >= this.lines.length) {
      this.finish();
    } else {
      this.renderCurrent();
    }
  }

  finish() {
    this.root.hidden = true;
    const cb = this.onDone;
    this.onDone = null;
    if (typeof cb === 'function') cb();
  }
}
