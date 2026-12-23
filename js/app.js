/* 页面交互、命盘联动高亮、人生总览、十年大运、七大专题与流年12宫叠宫控制器。 */
(() => {
  const $ = id => document.getElementById(id);
  const positions = [[1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [1, 3], [1, 2]];
  const brightnessClass = { 庙: 'rank-temple', 旺: 'rank-prosper', 得: 'rank-gain', 利: 'rank-benefit', 平: 'rank-even', 不: 'rank-weak', 陷: 'rank-fall' };
  const huaClassMap = { 禄: 'lu', 祿: 'lu', 权: 'quan', 權: 'quan', 科: 'ke', 忌: 'ji' };

  let currentChart = null;
  let focusBranch = '';
  let decadeBranch = '';
  let calendarType = 'solar';
  let activeTopic = 'wealth';
  let consultMode = 'flow';
  let activeQuestionId = 'job-change';

  function setStatus(msg, duration = 3000) {
    const el = $('app-status');
    el.textContent = msg;
    if (duration > 0) {
      clearTimeout(setStatus._timer);
      setStatus._timer = setTimeout(() => {
        if (el.textContent === msg) el.textContent = '';
      }, duration);
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function trineBranches(branch) {
    const i = ZiweiDict.branches.indexOf(branch);
    return new Set([i, (i + 4) % 12, (i + 8) % 12, (i + 6) % 12].map(n => ZiweiDict.branches[n]));
  }

  function paintHighlights() {
    if (!currentChart) return;
    const targetBranch = focusBranch.slice(-1);
    const trineSet = targetBranch ? trineBranches(targetBranch) : new Set();

    document.querySelectorAll('.palace').forEach(cell => {
      const branch = cell.dataset.branch;
      cell.classList.remove('highlight-focus', 'highlight-trine', 'highlight-decade');
      if (targetBranch && branch === targetBranch) {
        cell.classList.add('highlight-focus');
      } else if (targetBranch && trineSet.has(branch)) {
        cell.classList.add('highlight-trine');
      }
      if (decadeBranch && branch === decadeBranch.slice(-1)) {
        cell.classList.add('highlight-decade');
      }
    });

    const activePalace = currentChart.palaces.find(p => p.branch === targetBranch);
    $('active-palace-badge').textContent = activePalace ? `${activePalace.name} · ${activePalace.stemBranch}` : '未选宫位';
  }

  function starNode(star) {
    const token = typeof star === 'string' ? { name: star, type: 'other' } : star;
    const chip = document.createElement('span');
    chip.className = `star star-${token.type || 'other'} ${brightnessClass[token.brightness] || ''}`;

    const name = document.createElement('span');
    name.textContent = token.name;
    chip.append(name);

    if (token.brightness) {
      const rank = document.createElement('span');
      rank.className = 'star-brightness';
      rank.textContent = token.brightness;
      chip.append(rank);
    }
    if (token.mutagen) {
      const hua = document.createElement('span');
      hua.className = `mutagen mutagen-${huaClassMap[token.mutagen] || 'ji'}`;
      hua.textContent = token.mutagen;
      chip.append(hua);
    }
    return chip;
  }

  function makeStarsLine(stars) {
    const line = document.createElement('div');
    line.className = 'table-stars';
    (stars || []).forEach(s => line.append(starNode(s)));
    return line;
  }

  function palaceSelectOptions(select, placeholder) {
    select.innerHTML = `<option value="">${placeholder}</option>`;
    currentChart.palaces.forEach((p, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = `${p.name}（${p.stemBranch}）`;
      select.append(o);
    });
  }

  function fourHuaFor(target) {
    const rulesFor = palace =>
      (ZiweiDict.transformations[palace.stem] || [])
        .map(text => {
          const match = /^(.*?)化(禄|祿|权|權|科|忌)$/.exec(text);
          return match ? { star: match[1], hua: match[2] } : null;
        })
        .filter(Boolean);

    const where = star => currentChart.palaces.find(p => p.stars.some(s => s.name === star));
    const out = rulesFor(target).map(r => {
      const dest = where(r.star);
      const destSelf = dest ? rulesFor(dest).filter(dr => dest.stars.some(s => s.name === dr.star)) : [];
      let note = '';
      if (dest && dest.stemBranch !== target.stemBranch) {
        if (r.hua === '禄' && destSelf.some(d => d.hua === '忌')) note = '（⚠ 禄入逢自化忌，防禄随忌走成双忌）';
        if (r.hua === '忌' && destSelf.some(d => d.hua === '禄')) note = '（⚠ 忌入逢自化禄，成双忌易生波折）';
      }
      return `${r.star}化${r.hua} → ${dest?.name || '未安置'}${note}`;
    });
    const into = currentChart.palaces.flatMap(source =>
      rulesFor(source)
        .filter(r => target.stars.some(s => s.name === r.star))
        .map(r => `${source.name}（${source.stemBranch}）：${r.star}化${r.hua}`)
    );
    const self = rulesFor(target)
      .filter(r => target.stars.some(s => s.name === r.star))
      .map(r => `${r.star}自化${r.hua}`);

    return { out, into, self };
  }

  function activateTab(tabName) {
    document.querySelectorAll('.tab-button').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.hidden = panel.id !== `analysis-${tabName}`;
      panel.classList.toggle('active', !panel.hidden);
    });
  }

  function selectPalaceByIndex(index, switchToBasic = false) {
    if (!currentChart || index < 0 || index >= currentChart.palaces.length) return;
    const palace = currentChart.palaces[index];
    focusBranch = palace.stemBranch;
    paintHighlights();

    if ($('basic-palace')) {
      $('basic-palace').value = String(index);
      renderPalaceDetails(index);
    }
    if ($('transform-palace')) {
      $('transform-palace').value = String(index);
      renderTransforms(index);
    }
    if (switchToBasic) activateTab('basic');
  }

  /* =========================================================
   * TAB 0: 师父三步解盘 ＋ 离线顾客高频问答
   * ========================================================= */
  function renderConsult() {
    const root = $('consult-content');
    if (!root || !currentChart) return;
    root.innerHTML = '';

    const year = Number($('consult-year')?.value) || new Date().getFullYear();

    if (consultMode === 'qa') {
      const qaGrid = document.createElement('div');
      qaGrid.className = 'qa-grid';
      ZiweiConsult.QUESTIONS.forEach(q => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `topic-pill ${q.id === activeQuestionId ? 'active' : ''}`;
        btn.textContent = `${q.icon} ${q.title}`;
        btn.addEventListener('click', () => {
          activeQuestionId = q.id;
          renderConsult();
        });
        qaGrid.append(btn);
      });
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `topic-pill ${activeQuestionId === '__all__' ? 'active' : ''}`;
      allBtn.textContent = '📋 全部 9 题一次展开';
      allBtn.addEventListener('click', () => {
        activeQuestionId = '__all__';
        renderConsult();
      });
      qaGrid.append(allBtn);
      root.append(qaGrid);

      const list = activeQuestionId === '__all__' ? ZiweiConsult.QUESTIONS : ZiweiConsult.QUESTIONS.filter(q => q.id === activeQuestionId);
      list.forEach(q => {
        const ans = ZiweiConsult.answerQuestion(currentChart, q.id, year);
        const box = document.createElement('div');
        box.className = 'qa-answer-box';
        box.innerHTML = `
          <h4>${q.icon} ${escapeHtml(q.title)}（${year} 年参考）</h4>
          <p><strong>核心意见：</strong>${escapeHtml(ans.verdict)}</p>
          <p>${escapeHtml(ans.advice)}</p>
          <ul class="qa-reasons">${ans.reasons.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        `;
        root.append(box);
      });
      return;
    }

    // 三步看盘法
    const flow = ZiweiConsult.buildMasterFlow(currentChart, year);

    // 第三步（流年焦点）放在最容易切换核对的位置，还是按 1->2->3 顺序展示？按用户习惯严格 1 -> 2 -> 3！
    // 第一步：总盘 12 宫逐宫人物解说
    const s1 = document.createElement('div');
    s1.className = 'step-box';
    s1.innerHTML = `
      <div class="step-box-head">
        <h3>第一步：看完总盘 — 十二宫逐宫人物解说（点击任意宫位联动左侧命盘）</h3>
        <span class="muted">本命四柱：${escapeHtml(currentChart.pillars)} · ${escapeHtml(currentChart.bureau)}</span>
      </div>
    `;
    const g1 = document.createElement('div');
    g1.className = 'natal12-grid';
    flow.step1_natal12.forEach(item => {
      const card = document.createElement('div');
      card.className = 'natal12-item';
      const tags = [item.isBody ? '<span class="tag-body">身</span>' : '', item.isLaiyin ? '<span class="tag-laiyin">来因</span>' : ''].join(' ');
      card.innerHTML = `
        <div><strong>${escapeHtml(item.name)}（${escapeHtml(item.stemBranch)}）</strong> ${tags}</div>
        <div class="muted" style="margin:2px 0;">主星：${escapeHtml(item.majorStr)}</div>
        <div class="muted" style="margin-bottom:4px;">三方四正：${escapeHtml(item.trineText)}</div>
        <div>${escapeHtml(item.spoken)}</div>
      `;
      card.addEventListener('click', () => {
        const idx = currentChart.palaces.findIndex(p => p.branch === item.palace.branch);
        if (idx >= 0) selectPalaceByIndex(idx);
      });
      g1.append(card);
    });
    s1.append(g1);
    root.append(s1);

    // 第二步：大运五大方向（事业、健康、房地产、爱情、孩子）
    const s2 = document.createElement('div');
    s2.className = 'step-box';
    s2.innerHTML = `
      <div class="step-box-head">
        <h3>第二步：看大运方向 — ${escapeHtml(flow.decadeMeta.ageRange)} 大运（走本命「${escapeHtml(flow.decadeMeta.palaceName)} ${escapeHtml(flow.decadeMeta.stemBranch)}」）</h3>
        <span class="muted">大限四化：${escapeHtml(flow.decadeMeta.fourHua)}</span>
      </div>
    `;
    const g2 = document.createElement('div');
    g2.className = 'overview-grid';
    flow.step2_decade5.forEach(item => {
      const card = document.createElement('div');
      card.className = 'overview-card';
      card.innerHTML = `
        <h4>${item.icon} 大运${escapeHtml(item.key)} · ${escapeHtml(item.palaceLabel)}</h4>
        <p class="muted" style="margin-bottom:4px;">主星：${escapeHtml(item.stars)} ｜ 辅煞：${escapeHtml(item.aux)} ｜ 四化：${escapeHtml(item.fourHua)}</p>
        <p>${escapeHtml(item.reading)}</p>
      `;
      g2.append(card);
    });
    s2.append(g2);
    root.append(s2);

    // 第三步：看年运（以「年命」为核心：换工原因、结婚与怀孕、买屋与买车、必留意事项）
    const ym = flow.yearMeta;
    const f3 = flow.step3_yearlyFocus;
    const s3 = document.createElement('div');
    s3.className = 'step-box';
    s3.innerHTML = `
      <div class="step-box-head">
        <h3>第三步：看 ${year} 年流年（虚岁 ${flow.virtualAge} 岁）— 以「年命 ${escapeHtml(ym.stemBranch)}（叠本命${escapeHtml(ym.yrMingPalace)} / 大限${escapeHtml(ym.yrMingDecade)}）」为核心</h3>
        <span class="pill-current">流年四化：${escapeHtml(ym.fourHua)}</span>
      </div>
      <div class="narrative-list">
        <div class="narrative-card">
          <div class="narrative-head">
            <strong>🔄 换工迹象与原因拆解：${escapeHtml(f3.jobChange.verdict)}</strong>
            <span class="muted">办公室问题 / 更想发挥 / 升职加薪</span>
          </div>
          <p>${escapeHtml(f3.jobChange.advice)}</p>
          <ul class="qa-reasons">
            ${
              f3.jobChange.reasons.length
                ? f3.jobChange.reasons.map(r => `<li><strong>【${escapeHtml(r.type)} · ${escapeHtml(r.signal)}】</strong>${escapeHtml(r.detail)}</li>`).join('')
                : '<li>今年年命与流官无明显冲动，职场以稳中求进为主。</li>'
            }
          </ul>
        </div>

        <div class="narrative-card">
          <div class="narrative-head">
            <strong>💍 结婚意向 ＋ 同步怀孕迹象</strong>
            <span class="muted">流夫＋流子＋红鸾天喜合看</span>
          </div>
          <p><strong>结婚：</strong>${escapeHtml(f3.marriageBaby.marryVerdict)}</p>
          <p><strong>怀孕/添丁：</strong>${escapeHtml(f3.marriageBaby.babyVerdict)}</p>
          <ul class="qa-reasons">
            ${[...f3.marriageBaby.marryReasons.map(x => `【婚】${x}`), ...f3.marriageBaby.babyReasons.map(x => `【孕】${x}`)].map(x => `<li>${escapeHtml(x)}</li>`).join('') || '<li>今年夫妻与子女宫整体平稳。</li>'}
          </ul>
        </div>

        <div class="narrative-card">
          <div class="narrative-head">
            <strong>🏠 买屋子与买车评估</strong>
            <span class="muted">流田(房) ＋ 流迁(车) ＋ 流父(合约)</span>
          </div>
          <p><strong>买屋子：</strong>${escapeHtml(f3.houseCar.houseVerdict)}（${escapeHtml(f3.houseCar.houseNotes.join('；'))}）</p>
          <p><strong>买车：</strong>${escapeHtml(f3.houseCar.carVerdict)}（${escapeHtml(f3.houseCar.carNotes.join('；'))}）</p>
        </div>

        <div class="narrative-card">
          <div class="narrative-head">
            <strong>⚠️ ${year} 年最该留意的事项</strong>
            <span class="muted">${ym.isFanYin ? '⚠ 反吟冲小限' : ym.isFuYin ? '同途伏吟' : '年命重点提醒'}</span>
          </div>
          <p>${escapeHtml(f3.watchout.advice)}</p>
          <ul class="qa-reasons">${f3.watchout.reasons.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        </div>
      </div>
    `;

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'btn-secondary';
    detailBtn.textContent = `查看 ${year} 年 1–12 月逐月详批与完整 12 宫叠宫 →`;
    detailBtn.addEventListener('click', () => jumpToYear(year));
    s3.append(detailBtn);
    root.append(s3);
  }

  /* =========================================================
   * TAB 1: 人生总览 + 十年大运 & 当前大运
   * ========================================================= */
  function renderOverview() {
    const root = $('analysis-overview');
    root.innerHTML = '';
    const data = ZiweiAnalysis.analyzeLifeOverview(currentChart);

    // 当前大运醒目卡片
    if (data.currentDecade) {
      const cd = data.currentDecade;
      decadeBranch = cd.palace.stemBranch;
      const huaSummary = [
        cd.mutagens.lu ? `禄入${cd.mutagens.lu.palace?.baseName || ''}` : '',
        cd.mutagens.quan ? `权入${cd.mutagens.quan.palace?.baseName || ''}` : '',
        cd.mutagens.ke ? `科入${cd.mutagens.ke.palace?.baseName || ''}` : '',
        cd.mutagens.ji ? `忌入${cd.mutagens.ji.palace?.baseName || ''}(冲${cd.mutagens.ji.clashPalace?.baseName || ''})` : ''
      ]
        .filter(Boolean)
        .join(' · ');

      const hero = document.createElement('div');
      hero.className = 'hero-banner';
      hero.innerHTML = `
        <div class="hero-banner-head">
          <h3>当前大运：${cd.startAge}–${cd.endAge}岁（${cd.startYear}~${cd.endYear}）· 走本命「${escapeHtml(cd.palace.baseName)}（${cd.palace.stemBranch}）」</h3>
          <span class="pill-current">当前虚岁 ${data.currentAge} 岁</span>
        </div>
        <p><strong>本运核心主题：</strong>${escapeHtml(cd.theme)}（${escapeHtml(cd.rhythm)}）</p>
        <p><strong>大限四化（${cd.palace.stem}干）：</strong>${escapeHtml(huaSummary)}</p>
      `;
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'btn-xs';
      jumpBtn.style.marginTop = '8px';
      jumpBtn.textContent = `查看 ${data.nowYear} 年（今年）12 宫叠宫与大事 →`;
      jumpBtn.addEventListener('click', () => jumpToYear(data.nowYear));
      hero.append(jumpBtn);

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-xs';
      nextBtn.style.marginTop = '8px';
      nextBtn.style.marginLeft = '6px';
      nextBtn.textContent = `查看 ${data.nowYear + 1} 年运势 →`;
      nextBtn.addEventListener('click', () => jumpToYear(data.nowYear + 1));
      hero.append(nextBtn);

      root.append(hero);
    }

    // 人生情况四维分析
    const secTitle = document.createElement('p');
    secTitle.className = 'data-label';
    secTitle.textContent = '一、人物人生情况深度解析';
    root.append(secTitle);

    const grid = document.createElement('div');
    grid.className = 'overview-grid';
    data.sections.forEach(sec => {
      const card = document.createElement('div');
      card.className = 'overview-card';
      card.innerHTML = `<h4>${escapeHtml(sec.title)}</h4><p>${escapeHtml(sec.text)}</p>`;
      grid.append(card);
    });
    root.append(grid);

    // 经典格局摘要
    const patTitle = document.createElement('p');
    patTitle.className = 'data-label';
    patTitle.textContent = '二、本命先天格局与特质';
    root.append(patTitle);

    const patGrid = document.createElement('div');
    patGrid.className = 'pattern-grid';
    data.patterns.forEach(pat => {
      const card = document.createElement('div');
      card.className = 'pattern-card';
      card.innerHTML = `<h4>${escapeHtml(pat.title)}</h4><p>${escapeHtml(pat.desc)}</p>`;
      patGrid.append(card);
    });
    root.append(patGrid);

    // 全部十年大运时间轴
    const decTitle = document.createElement('p');
    decTitle.className = 'data-label';
    decTitle.textContent = '三、十年大运全周期（点击任意大运查看对应年份叠宫）';
    root.append(decTitle);

    const timeline = document.createElement('div');
    timeline.className = 'decade-timeline';
    data.decades.slice(0, 9).forEach(d => {
      const card = document.createElement('div');
      card.className = `decade-card ${d.isCurrent ? 'is-current' : ''}`;
      const starIcons = '★'.repeat(d.stars) + '☆'.repeat(5 - d.stars);
      const luText = d.mutagens.lu?.palace ? `大禄→${d.mutagens.lu.palace.baseName}` : '';
      const jiText = d.mutagens.ji?.palace ? `大忌→${d.mutagens.ji.palace.baseName}` : '';
      card.innerHTML = `
        <div class="decade-card-top">
          <span class="decade-age">${d.startAge}–${d.endAge}岁 (${d.startYear}~${d.endYear})</span>
          <span class="decade-stars" title="运势综合热度">${starIcons}</span>
        </div>
        <div class="decade-palace">${escapeHtml(d.palace.baseName)} · ${d.palace.stemBranch}${d.isCurrent ? ' <span class="pill-current">现在大运</span>' : ''}</div>
        <div class="decade-desc">${escapeHtml(d.theme)}</div>
        <div class="decade-hua">${escapeHtml([luText, jiText].filter(Boolean).join(' ｜ '))}</div>
      `;
      card.addEventListener('click', () => {
        decadeBranch = d.palace.stemBranch;
        focusBranch = d.palace.stemBranch;
        paintHighlights();
        const targetYear = d.isCurrent ? data.nowYear : d.startYear;
        jumpToYear(targetYear);
      });
      timeline.append(card);
    });
    root.append(timeline);
  }

  /* =========================================================
   * TAB 2: 专题查询（财富、房地产、情人、老婆、孩子、事业、健康）
   * ========================================================= */
  function renderTopicPills() {
    const wrap = $('topic-pills');
    wrap.innerHTML = '';
    Object.entries(ZiweiAnalysis.TOPIC_META).forEach(([key, meta]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `topic-pill ${key === activeTopic ? 'active' : ''}`;
      btn.textContent = `${meta.icon} ${meta.label}`;
      btn.addEventListener('click', () => {
        activeTopic = key;
        renderTopicPills();
        renderTopicResult();
      });
      wrap.append(btn);
    });
  }

  function renderTopicResult() {
    const root = $('topic-result');
    root.innerHTML = '';
    const data = ZiweiAnalysis.analyzeTopic(currentChart, activeTopic);

    const hero = document.createElement('div');
    hero.className = 'hero-banner';
    hero.innerHTML = `
      <div class="hero-banner-head">
        <h3>${data.meta.icon} ${escapeHtml(data.meta.label)}专题：${escapeHtml(data.headline)}</h3>
      </div>
      <p class="muted">${escapeHtml(data.meta.question)}</p>
      <p style="margin-top:6px;">${escapeHtml(data.natalReport)}</p>
      <p style="margin-top:6px;"><strong>实用建议：</strong>${escapeHtml(data.advice)}</p>
    `;
    root.append(hero);

    // 黄金大运
    const dTitle = document.createElement('p');
    dTitle.className = 'data-label';
    dTitle.textContent = activeTopic === 'health' ? '一、重点留意保养的十年大运' : '一、该专题最旺的黄金十年大运';
    root.append(dTitle);

    const dGrid = document.createElement('div');
    dGrid.className = 'decade-timeline';
    data.topDecades.forEach(d => {
      const card = document.createElement('div');
      card.className = `decade-card ${d.isCurrent ? 'is-current' : ''}`;
      card.innerHTML = `
        <div class="decade-card-top">
          <span class="decade-age">${d.startAge}–${d.endAge}岁 (${d.startYear}~${d.endYear})</span>
          <span class="year-chip-tag">${d.isCurrent ? '当前大运' : '重点大运'}</span>
        </div>
        <div class="decade-palace">走本命「${escapeHtml(d.palace.baseName)}（${d.palace.stemBranch}）」</div>
        <div class="decade-desc">${escapeHtml(d.topicReasons.join('；') || d.theme)}</div>
      `;
      card.addEventListener('click', () => jumpToYear(d.isCurrent ? new Date().getFullYear() : d.startYear));
      dGrid.append(card);
    });
    root.append(dGrid);

    // 关键岁数与年份清单
    const yTitle = document.createElement('p');
    yTitle.className = 'data-label';
    yTitle.textContent =
      activeTopic === 'health'
        ? '二、重点留意健康/安全的具体岁数与年份（点击查看当年 12 宫叠宫）'
        : '二、关键岁数与高机会年份清单（点击任意年份直达当年 12 宫叠宫）';
    root.append(yTitle);

    if (!data.topYears.length) {
      const p = document.createElement('p');
      p.className = 'modal-note';
      p.textContent = '扫描区间内走势较为均匀平稳，可直接在「流年与叠宫」中选择具体年份查看细节。';
      root.append(p);
      return;
    }

    const yGrid = document.createElement('div');
    yGrid.className = 'year-chip-grid';
    data.topYears.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'year-chip';
      btn.innerHTML = `
        <div class="year-chip-head">
          <span>${item.year} 年（虚岁 ${item.age} 岁）</span>
          <span class="year-chip-tag">${item.isFutureOrNow ? '近期/未来' : '过往复盘'}</span>
        </div>
        <span class="year-chip-reason">${escapeHtml(item.reason)}</span>
      `;
      btn.addEventListener('click', () => jumpToYear(item.year));
      yGrid.append(btn);
    });
    root.append(yGrid);
  }

  /* =========================================================
   * TAB 3: 流年、月运、日运、时运 + 12 宫完整叠宫 + 12 项大事雷达
   * ========================================================= */
  function populateFortuneControls() {
    const decade = $('fortune-decade');
    decade.innerHTML = '<option value="">选择大运</option>';
    const birthYear = Number(currentChart.solarDate.slice(0, 4));

    const sortedByAge = currentChart.palaces
      .map((p, idx) => ({ p, idx, start: p.decadalRange[0] }))
      .sort((a, b) => a.start - b.start);

    sortedByAge.forEach(({ p, idx }) => {
      const [start, end] = p.decadalRange;
      const o = document.createElement('option');
      o.value = String(idx);
      o.textContent = `${start}-${end}岁（${birthYear + start - 1}~${birthYear + end - 1}）· ${p.name}`;
      decade.append(o);
    });

    decade.onchange = () => {
      const has = decade.value !== '';
      const i = Number(decade.value);
      const year = $('fortune-year');
      year.disabled = !has;
      year.innerHTML = has ? '<option value="">选择流年</option>' : '<option value="">先选择大运</option>';
      $('fortune-month').disabled = $('fortune-day').disabled = $('fortune-hour').disabled = true;
      $('fortune-month').innerHTML = '<option value="">全年整年看</option>';

      if (has) {
        const [start, end] = currentChart.palaces[i].decadalRange;
        for (let age = start; age <= end; age++) {
          const o = document.createElement('option');
          o.value = String(birthYear + age - 1);
          o.textContent = `${birthYear + age - 1}年（虚岁${age}）`;
          year.append(o);
        }
        decadeBranch = currentChart.palaces[i].stemBranch;
        focusBranch = decadeBranch;
        $('fortune-summary').textContent = `已选大运：${currentChart.palaces[i].name}（${currentChart.palaces[i].majorAge}岁）`;
      } else {
        decadeBranch = '';
        $('fortune-summary').textContent = '选择大运与流年开始查看。';
      }
      paintHighlights();
    };

    $('fortune-year').onchange = () => {
      const active = $('fortune-year').value !== '';
      const sel = $('fortune-month');
      sel.disabled = !active;
      sel.innerHTML = '<option value="">全年整年看</option>';
      $('fortune-day').disabled = $('fortune-hour').disabled = true;
      for (let m = 1; active && m <= 12; m++) {
        const o = document.createElement('option');
        o.value = String(m);
        o.textContent = `${m}月`;
        sel.append(o);
      }
    };

    $('fortune-month').onchange = () => {
      const active = $('fortune-month').value !== '';
      const sel = $('fortune-day');
      sel.disabled = !active;
      sel.innerHTML = active ? '<option value="">整月看</option>' : '<option value="">先选择流月</option>';
      $('fortune-hour').disabled = true;
      if (active) {
        const max = new Date(Number($('fortune-year').value), Number($('fortune-month').value), 0).getDate();
        for (let d = 1; d <= max; d++) {
          const o = document.createElement('option');
          o.value = String(d);
          o.textContent = `${d}日`;
          sel.append(o);
        }
      }
    };

    $('fortune-day').onchange = () => {
      const active = $('fortune-day').value !== '';
      const sel = $('fortune-hour');
      sel.disabled = !active;
      sel.innerHTML = active ? '<option value="">整日看</option>' : '<option value="">先选择流日</option>';
      for (let n = 0; active && n <= 12; n++) {
        const o = document.createElement('option');
        o.value = String(n);
        o.textContent = ZiweiDict.timeLabels[n] || `${n}时`;
        sel.append(o);
      }
    };

    palaceSelectOptions($('transform-palace'), '选择宫位');
    $('transform-palace').onchange = e => {
      if (e.target.value !== '') selectPalaceByIndex(Number(e.target.value));
    };
  }

  function jumpToYear(targetYear, targetMonth = '') {
    if (!currentChart) return;
    const birthYear = Number(currentChart.solarDate.slice(0, 4));
    const virtualAge = targetYear - birthYear + 1;
    const decadeIndex = currentChart.palaces.findIndex(
      p => virtualAge >= p.decadalRange[0] && virtualAge <= p.decadalRange[1]
    );
    if (decadeIndex < 0) {
      setStatus(`${targetYear}年（虚岁${virtualAge}岁）超出大运岁数范围`);
      return;
    }
    activateTab('fortune');
    $('fortune-decade').value = String(decadeIndex);
    $('fortune-decade').dispatchEvent(new Event('change'));
    $('fortune-year').value = String(targetYear);
    $('fortune-year').dispatchEvent(new Event('change'));
    if (targetMonth) {
      $('fortune-month').value = String(targetMonth);
      $('fortune-month').dispatchEvent(new Event('change'));
    }
    viewSelectedFortune();
  }

  function formatMutagenLine(mutagens) {
    return mutagens
      .map(m => `${m.star}化${m.hua}→${m.palace?.baseName || '未定'}${m.hua === '忌' && m.clashPalace ? `(冲${m.clashPalace.baseName})` : ''}`)
      .join(' · ');
  }

  function viewSelectedFortune() {
    const yearStr = $('fortune-year').value;
    if (!yearStr) {
      $('fortune-summary').textContent = '请先选择大运与流年，或点击上方「看 2027 年」快捷按钮。';
      return;
    }
    const year = Number(yearStr);
    const monthVal = $('fortune-month').value;
    const dayVal = $('fortune-day').value;
    const hourVal = $('fortune-hour').value;
    const explicitMonth = monthVal !== '';
    const month = explicitMonth ? Number(monthVal) : 6;
    const day = dayVal !== '' ? Number(dayVal) : 15;
    const hourIndex = hourVal !== '' ? Number(hourVal) : 0;

    let report;
    try {
      report = ZiweiAnalysis.analyzeYearFull(currentChart, year, month, day, hourIndex, explicitMonth);
    } catch (error) {
      $('fortune-summary').textContent = `无法计算此日期：${error.message}`;
      return;
    }

    const { decMap, yrMap, moMap, dayMap, hrMap } = report.layers;
    decadeBranch = decMap.anchorBranch || '';
    focusBranch = (explicitMonth ? moMap.anchorBranch : yrMap.anchorBranch) || '';
    paintHighlights();

    const result = $('fortune-result');
    result.innerHTML = '';
    result.hidden = false;

    const scopeLabel =
      hourVal !== ''
        ? `${year}年${month}月${day}日 ${ZiweiDict.timeLabels[hourIndex]}`
        : dayVal !== ''
        ? `${year}年${month}月${day}日`
        : explicitMonth
        ? `${year}年${month}月`
        : `${year}年（全年）`;

    // 1. 运限总览头部
    const hero = document.createElement('div');
    hero.className = 'hero-banner';
    const fanFuNotice = report.isFanYin
      ? '<p style="color:var(--accent);font-weight:700;">⚠ 流年与小限形成「反吟六冲」：变动大，出行交通与重大决策务必谨慎！</p>'
      : report.isFuYin
      ? '<p style="color:var(--gold);font-weight:700;">ℹ 流年与小限「同途伏吟」：今年宜安排全面体检与稳健蓄力。</p>'
      : '';

    const subLayersHtml = [
      `<strong>大限（${decMap.stem}${decMap.anchorBranch}）：</strong>${escapeHtml(formatMutagenLine(decMap.mutagens))}`,
      `<strong>流年（${yrMap.stem}${yrMap.anchorBranch}）：</strong>${escapeHtml(formatMutagenLine(yrMap.mutagens))}`,
      explicitMonth ? `<strong>流月（${moMap.stem}${moMap.anchorBranch}，叠本命${escapeHtml(moMap.byName['命宫']?.baseName || '')}）：</strong>${escapeHtml(formatMutagenLine(moMap.mutagens))}` : '',
      dayVal !== '' ? `<strong>流日（${dayMap.stem}${dayMap.anchorBranch}，叠本命${escapeHtml(dayMap.byName['命宫']?.baseName || '')}）：</strong>${escapeHtml(formatMutagenLine(dayMap.mutagens))}` : '',
      hourVal !== '' ? `<strong>流时（${hrMap.stem}${hrMap.anchorBranch}，叠本命${escapeHtml(hrMap.byName['命宫']?.baseName || '')}）：</strong>${escapeHtml(formatMutagenLine(hrMap.mutagens))}` : ''
    ]
      .filter(Boolean)
      .map(line => `<p>${line}</p>`)
      .join('');

    hero.innerHTML = `
      <div class="hero-banner-head">
        <h3>${escapeHtml(scopeLabel)} · 虚岁 ${report.virtualAge} 岁</h3>
        <span class="pill-current">流年命宫：${yrMap.stem}${yrMap.anchorBranch}（叠本命${escapeHtml(yrMap.byName['命宫']?.baseName || '')}）</span>
      </div>
      ${fanFuNotice}
      ${subLayersHtml}
    `;
    result.append(hero);

    // 1.5 大师口语化年运详批（含未来 1–3 年联动预警）
    const narrative = ZiweiAnalysis.generateNarrativeYearReport(currentChart, year);
    const narTitle = document.createElement('p');
    narTitle.className = 'data-label';
    narTitle.textContent = `一、${year} 年口语化年运详批（含跨年预警）`;
    result.append(narTitle);

    const narList = document.createElement('div');
    narList.className = 'narrative-list';
    narrative.highlights.forEach(item => {
      const card = document.createElement('div');
      card.className = 'narrative-card';
      card.innerHTML = `
        <div class="narrative-head">
          <strong>${item.icon} ${escapeHtml(item.topic)}</strong>
          <span class="muted">${escapeHtml(item.basis)}</span>
        </div>
        <p>${escapeHtml(item.text)}</p>
      `;
      narList.append(card);
    });
    result.append(narList);

    // 2. 12 项人性化人生大事雷达（高引动排在最前）
    const radarTitle = document.createElement('p');
    radarTitle.className = 'data-label';
    radarTitle.textContent = `二、${year} 年 12 项人生大事雷达（换工 / 升职 / 加薪 / 买屋子 / 结婚 / 生孩子 / 外遇 / 车祸等）`;
    result.append(radarTitle);

    const radarGrid = document.createElement('div');
    radarGrid.className = 'event-radar-grid';
    const sortedEvents = [...report.events].sort((a, b) => b.score - a.score);
    sortedEvents.forEach(ev => {
      const card = document.createElement('div');
      card.className = `event-card level-${ev.level}`;
      card.innerHTML = `
        <div class="event-head">
          <span class="event-title">${ev.icon} ${escapeHtml(ev.name)}</span>
          <span class="event-badge">${escapeHtml(ev.badge)}</span>
        </div>
        <p class="event-body">${escapeHtml(ev.summary)}</p>
      `;
      radarGrid.append(card);
    });
    result.append(radarGrid);

    // 3. 12 个流月逐月详批（点击任意月份可继续下钻流日/流时）
    const mTitle = document.createElement('p');
    mTitle.className = 'data-label';
    mTitle.textContent = `三、${year} 年 1–12 月逐月详批（点击任意月份展开该月叠宫与流日/流时）`;
    result.append(mTitle);

    const mReportList = document.createElement('div');
    mReportList.className = 'monthly-report-list';
    narrative.monthlyReports.forEach(mr => {
      const item = document.createElement('div');
      item.className = `monthly-report-card ${explicitMonth && month === mr.month ? 'active' : ''}`;
      const tagsHtml = mr.tags.map(t => `<span class="month-tag">${escapeHtml(t)}</span>`).join('');
      item.innerHTML = `
        <div class="monthly-report-head">
          <strong>${mr.month} 月（${mr.stemBranch} · 叠本命${escapeHtml(mr.natalName)}）</strong>
          <div class="month-tags">${tagsHtml}</div>
        </div>
        <p class="monthly-report-body">${escapeHtml(mr.narrative)}</p>
        <small class="muted">流月四化：${escapeHtml(mr.mutagenText)}</small>
      `;
      item.addEventListener('click', () => {
        $('fortune-month').value = String(mr.month);
        $('fortune-month').dispatchEvent(new Event('change'));
        viewSelectedFortune();
      });
      mReportList.append(item);
    });
    result.append(mReportList);

    // 4. 12 宫完整叠宫矩阵表
    const tTitle = document.createElement('p');
    tTitle.className = 'data-label';
    tTitle.textContent = `四、${year} 年十二宫完整叠宫影响表（点击任意行在左侧命盘高亮三方四正）`;
    result.append(tTitle);

    const wrap = document.createElement('div');
    wrap.className = 'palace-table-wrap';
    const table = document.createElement('table');
    table.className = 'overlay12-table';
    table.innerHTML = '<thead><tr><th>叠宫（流年 / 大限 / 本命）</th><th>干支与主星</th><th>本年具体影响</th></tr></thead>';
    const tbody = document.createElement('tbody');

    report.overlay12.forEach(row => {
      const tr = document.createElement('tr');
      const stackHtml = [
        `<span class="overlay-stack-tag tag-yr">流年${escapeHtml(row.yrName)}</span>`,
        row.decName ? `<span class="overlay-stack-tag tag-dec">大限${escapeHtml(row.decName)}</span>` : '',
        row.moName ? `<span class="overlay-stack-tag">流月${escapeHtml(row.moName)}</span>` : '',
        `<span class="overlay-stack-tag">本命${escapeHtml(row.natalName)}</span>`
      ]
        .filter(Boolean)
        .join('');

      tr.innerHTML = `
        <td>${stackHtml}</td>
        <td><strong>${escapeHtml(row.stemBranch)}</strong><br><span class="muted">${escapeHtml(row.majors.join('、') || '空宫')}</span></td>
        <td>${escapeHtml(row.summary)}</td>
      `;
      tr.addEventListener('click', () => {
        if (row.natal) {
          focusBranch = row.natal.stemBranch;
          paintHighlights();
        }
      });
      tbody.append(tr);
    });
    table.append(tbody);
    wrap.append(table);
    result.append(wrap);

    // 5. 触发规则库叠宫解说
    const stackForDesc = [
      { label: '流月命宫', palace: moMap.byName['命宫']?.name || '', stemBranch: moMap.anchorBranch },
      { label: '流年命宫', palace: yrMap.byName['命宫']?.name || '', stemBranch: yrMap.anchorBranch },
      { label: '流年官禄', palace: yrMap.byName['官禄']?.name || '', stemBranch: yrMap.byName['官禄']?.branch || '' },
      { label: '大限命宫', palace: decMap.byName['命宫']?.name || '', stemBranch: decMap.anchorBranch },
      { label: '大限财帛', palace: decMap.byName['财帛']?.name || '', stemBranch: decMap.byName['财帛']?.branch || '' }
    ];
    const matched = ZiweiDesc.explainOverlay({ stack: stackForDesc, fourHua: [], chart: currentChart });
    if (matched.length) {
      const expTitle = document.createElement('p');
      expTitle.className = 'data-label';
      expTitle.textContent = '四、规则引擎叠宫命中';
      result.append(expTitle);
      matched.forEach(item => {
        const card = document.createElement('section');
        card.className = 'explanation-entry';
        card.innerHTML = `<h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.body)}</p>`;
        result.append(card);
      });
    }

    $('fortune-summary').textContent = `已生成 ${scopeLabel} 完整 12 宫叠宫与 12 项人生大事分析。`;
  }

  /* =========================================================
   * TAB 4 / 5 / 6: 宫位详解、四化飞星、十二宫表
   * ========================================================= */
  function renderBasic() {
    const root = $('analysis-basic');
    root.innerHTML = '';

    const pickerLabel = document.createElement('label');
    pickerLabel.className = 'field-inline';
    pickerLabel.textContent = '查看宫位';

    const picker = document.createElement('select');
    picker.id = 'basic-palace';
    pickerLabel.append(picker);
    root.append(pickerLabel);

    const details = document.createElement('div');
    details.id = 'basic-palace-details';
    root.append(details);

    palaceSelectOptions(picker, '选择宫位');
    picker.addEventListener('change', () => {
      if (picker.value !== '') selectPalaceByIndex(Number(picker.value));
    });

    const defaultIndex = currentChart.palaces.findIndex(p => p.baseName === '命宫' || p.name.startsWith('命宫'));
    picker.value = String(defaultIndex);
    renderPalaceDetails(defaultIndex);
  }

  function renderPalaceDetails(index) {
    if (!Number.isInteger(index) || index < 0) return;
    const palace = currentChart.palaces[index];
    const trine = ZiweiDesc.trinePalaces(currentChart, palace);
    const neighbors = ZiweiDesc.clampPalaces(currentChart, palace);

    const box = $('basic-palace-details');
    box.innerHTML = '';

    const heading = document.createElement('h3');
    heading.textContent = `${palace.name} · ${palace.stemBranch}（大限 ${palace.majorAge} 岁）`;
    box.append(heading);

    if (palace.isLaiyin) {
      const note = document.createElement('p');
      note.className = 'status-pill';
      note.textContent = '此宫为本命「来因宫」（年干所落之宫），主一生因果与能量源头';
      box.append(note);
    }

    const own = document.createElement('p');
    own.className = 'data-label';
    own.textContent = '本宫星曜';
    box.append(own);

    const ownStars = document.createElement('div');
    ownStars.className = 'detail-stars';
    palace.stars.forEach(s => ownStars.append(starNode(s)));
    box.append(ownStars);

    const clampLabel = document.createElement('p');
    clampLabel.className = 'data-label';
    clampLabel.textContent = '左右夹宫';
    box.append(clampLabel);

    const clampInfo = document.createElement('p');
    clampInfo.className = 'muted';
    clampInfo.textContent = `左邻：${neighbors.left ? `${neighbors.left.name}（${neighbors.left.stemBranch}）` : '无'} ｜ 右邻：${neighbors.right ? `${neighbors.right.name}（${neighbors.right.stemBranch}）` : '无'}`;
    box.append(clampInfo);

    const trineHeading = document.createElement('p');
    trineHeading.className = 'data-label';
    trineHeading.textContent = '三方四正星曜（对宫与三合宫）';
    box.append(trineHeading);

    trine.forEach(p => {
      const row = document.createElement('div');
      row.className = 'trine-row';
      const label = document.createElement('strong');
      label.textContent = `${p.name}（${p.stemBranch}）`;
      row.append(label);
      const stars = document.createElement('div');
      stars.className = 'detail-stars';
      p.stars.filter(s => s.type !== 'other').forEach(s => stars.append(starNode(s)));
      row.append(stars);
      box.append(row);
    });

    const expLabel = document.createElement('p');
    expLabel.className = 'data-label';
    expLabel.textContent = '宫位、主星与规则组合命中';
    box.append(expLabel);

    ZiweiDesc.explainPalace(currentChart, palace).forEach(item => {
      const card = document.createElement('section');
      card.className = `explanation-entry entry-${item.kind}`;
      const h = document.createElement('h4');
      h.textContent = item.title;
      const p = document.createElement('p');
      p.textContent = item.body;
      card.append(h, p);
      box.append(card);
    });
  }

  function renderTransforms(index) {
    const root = $('transform-details');
    root.innerHTML = '';
    if (!currentChart || index < 0) return;

    const target = currentChart.palaces[index];
    $('transform-stem-hint').textContent = `${target.name}宫干为「${target.stem}」：${(ZiweiDict.transformations[target.stem] || []).join('、')}`;

    const hua = fourHuaFor(target);
    const makeCard = (title, items) => {
      const card = document.createElement('div');
      card.className = 'transform-card';
      const h = document.createElement('h3');
      h.textContent = title;
      card.append(h);

      const list = document.createElement('div');
      list.className = 'transform-list';
      if (!items.length) {
        const empty = document.createElement('span');
        empty.className = 'muted';
        empty.textContent = '无';
        list.append(empty);
      } else {
        items.forEach(text => {
          const item = document.createElement('span');
          item.textContent = text;
          list.append(item);
        });
      }
      card.append(list);
      root.append(card);
    };

    makeCard('本宫宫干飞出（化禄/权/科/忌）', hua.out);
    makeCard('他宫飞入本宫', hua.into);
    makeCard('本宫自化', hua.self);

    const rulesFor = palace =>
      (ZiweiDict.transformations[palace.stem] || [])
        .map(text => {
          const match = /^(.*?)化(禄|祿|权|權|科|忌)$/.exec(text);
          return match ? { star: match[1], hua: match[2] } : null;
        })
        .filter(Boolean);
    const where = star => currentChart.palaces.find(p => p.stars.some(s => s.name === star));
    const traceItems = [];
    const targetRules = rulesFor(target);
    const luRule = targetRules.find(r => r.hua === '禄');
    const jiRule = targetRules.find(r => r.hua === '忌');
    if (luRule) {
      const luPalace = where(luRule.star);
      const luTurnJi = luPalace ? rulesFor(luPalace).find(r => r.hua === '忌') : null;
      const luEnd = luTurnJi ? where(luTurnJi.star) : null;
      if (luPalace && luEnd) {
        traceItems.push(`禄转忌：${target.name}化禄(${luRule.star}) → ${luPalace.name} → 转忌(${luTurnJi.star}) → ${luEnd.name}`);
      }
    }
    if (jiRule) {
      const jiPalace = where(jiRule.star);
      const jiTurnJi = jiPalace ? rulesFor(jiPalace).find(r => r.hua === '忌') : null;
      const jiEnd = jiTurnJi ? where(jiTurnJi.star) : null;
      if (jiPalace && jiEnd) {
        traceItems.push(`忌转忌：${target.name}化忌(${jiRule.star}) → ${jiPalace.name} → 转忌(${jiTurnJi.star}) → ${jiEnd.name}`);
      }
    }

    let selfLuCount = 0;
    let selfJiCount = 0;
    currentChart.palaces.forEach(p => {
      const selfRules = rulesFor(p).filter(r => p.stars.some(s => s.name === r.star));
      if (selfRules.some(r => r.hua === '禄')) selfLuCount += 1;
      if (selfRules.some(r => r.hua === '忌')) selfJiCount += 1;
    });
    traceItems.push(`全盘自化统计：自化禄 ${selfLuCount} 宫、自化忌 ${selfJiCount} 宫${selfLuCount + selfJiCount >= 6 ? '（⚠ 自化偏多，宜定心守原则）' : ''}`);
    makeCard('飞星转忌追踪与全盘自化', traceItems);
  }

  function renderPalaceTable() {
    const panel = $('analysis-palace-data');
    panel.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'palace-table-wrap';
    const table = document.createElement('table');
    table.className = 'palace-table';
    table.innerHTML = '<thead><tr><th>干支</th><th>宫位</th><th>大限</th><th>主辅星曜</th><th>三方四正</th><th>四化</th><th>详解</th></tr></thead>';

    const body = document.createElement('tbody');
    currentChart.palaces.forEach((palace, i) => {
      const row = document.createElement('tr');
      row.className = 'palace-data-row';
      row.dataset.palaceIndex = String(i);

      const stem = document.createElement('td');
      stem.textContent = palace.stemBranch;

      const palaceName = document.createElement('td');
      palaceName.textContent = palace.name + (palace.isLaiyin ? ' [来因]' : '');

      const decade = document.createElement('td');
      decade.textContent = palace.majorAge;

      const stars = document.createElement('td');
      stars.append(makeStarsLine(palace.stars.filter(s => s.type !== 'other')));

      const trineCell = document.createElement('td');
      const trineButton = document.createElement('button');
      trineButton.className = 'table-action';
      trineButton.dataset.action = 'trine';
      trineButton.textContent = '三方四正';
      trineCell.append(trineButton);

      const huaCell = document.createElement('td');
      const huaButton = document.createElement('button');
      huaButton.className = 'table-action';
      huaButton.dataset.action = 'four-hua';
      huaButton.textContent = '飞星四化';
      huaCell.append(huaButton);

      const explainCell = document.createElement('td');
      const explainButton = document.createElement('button');
      explainButton.className = 'table-action';
      explainButton.dataset.action = 'explain';
      explainButton.textContent = '弹窗解说';
      explainCell.append(explainButton);

      row.append(stem, palaceName, decade, stars, trineCell, huaCell, explainCell);
      body.append(row);

      const trineDetail = document.createElement('tr');
      trineDetail.className = 'table-detail-row';
      trineDetail.dataset.detail = 'trine';
      trineDetail.dataset.for = String(i);
      trineDetail.hidden = true;
      const trineContent = document.createElement('td');
      trineContent.colSpan = 7;
      ZiweiDesc.trinePalaces(currentChart, palace).forEach(p => {
        const line = document.createElement('div');
        line.className = 'related-palace';
        const label = document.createElement('strong');
        label.textContent = `${p.stemBranch} ${p.name}`;
        line.append(label, makeStarsLine(p.stars.filter(s => s.type !== 'other')));
        trineContent.append(line);
      });
      trineDetail.append(trineContent);
      body.append(trineDetail);

      const huaDetail = document.createElement('tr');
      huaDetail.className = 'table-detail-row';
      huaDetail.dataset.detail = 'four-hua';
      huaDetail.dataset.for = String(i);
      huaDetail.hidden = true;
      const huaContent = document.createElement('td');
      huaContent.colSpan = 7;
      const hua = fourHuaFor(palace);
      [['飞出', hua.out], ['飞入', hua.into], ['自化', hua.self]].forEach(([title, items]) => {
        const box = document.createElement('div');
        box.className = 'hua-line';
        const strong = document.createElement('strong');
        strong.textContent = `${title}：`;
        const value = document.createElement('span');
        value.textContent = items.length ? items.join('；') : '无';
        box.append(strong, value);
        huaContent.append(box);
      });
      huaDetail.append(huaContent);
      body.append(huaDetail);
    });

    table.append(body);
    wrap.append(table);
    panel.append(wrap);

    table.addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const row = button.closest('.palace-data-row');
      const i = row.dataset.palaceIndex;
      const action = button.dataset.action;
      if (action === 'explain') {
        showPalaceModal(Number(i));
        return;
      }
      const type = action === 'trine' ? 'trine' : 'four-hua';
      const detail = table.querySelector(`tr[data-detail="${type}"][data-for="${i}"]`);
      detail.hidden = !detail.hidden;
      button.textContent = detail.hidden ? (type === 'trine' ? '三方四正' : '飞星四化') : '收起';
    });
  }

  function showPalaceModal(index) {
    const palace = currentChart.palaces[index];
    $('modal-title').textContent = `${palace.name} · ${palace.stemBranch}`;
    const content = $('modal-content');
    content.innerHTML = '';

    ZiweiDesc.explainPalace(currentChart, palace).forEach(item => {
      const section = document.createElement('section');
      section.className = `explanation-entry entry-${item.kind}`;
      const title = document.createElement('h3');
      title.textContent = item.title;
      const body = document.createElement('p');
      body.textContent = item.body;
      section.append(title, body);
      content.append(section);
    });

    const stars = document.createElement('div');
    stars.className = 'modal-star-list';
    palace.stars.forEach(s => stars.append(starNode(s)));
    content.append(stars);

    const hua = fourHuaFor(palace);
    [
      ['三方四正', ZiweiDesc.trinePalaces(currentChart, palace).map(p => `${p.name}（${p.stemBranch}）`)],
      ['飞出', hua.out],
      ['飞入', hua.into],
      ['自化', hua.self]
    ].forEach(([label, items]) => {
      const p = document.createElement('p');
      const b = document.createElement('strong');
      b.textContent = `${label}：`;
      p.append(b, document.createTextNode(items.length ? items.join('；') : '无'));
      content.append(p);
    });

    $('palace-modal').showModal();
  }

  /* =========================================================
   * 命盘总渲染
   * ========================================================= */
  function render(chart) {
    currentChart = chart;
    decadeBranch = '';
    $('chart-meta').textContent = `${chart.input.name || '未命名'} · 阳历 ${chart.solarDate} ${chart.input.time}`;
    const chartEl = $('chart');
    chartEl.className = 'chart-grid';
    if (!$('toggle-minor-stars').checked) chartEl.classList.add('hide-minor-stars');
    chartEl.innerHTML = '';

    chart.palaces.forEach((palace, i) => {
      const cell = document.createElement('article');
      cell.className = 'palace';
      cell.dataset.branch = palace.branch;
      cell.dataset.index = String(i);
      cell.style.gridColumn = positions[i][0];
      cell.style.gridRow = positions[i][1];

      const header = document.createElement('div');
      header.className = 'palace-header';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'palace-title-group';

      const nameRow = document.createElement('div');
      nameRow.className = 'palace-name';
      nameRow.textContent = palace.baseName;
      if (palace.isBodyPalace) {
        const bodyTag = document.createElement('span');
        bodyTag.className = 'tag-body';
        bodyTag.textContent = '身';
        nameRow.append(bodyTag);
      }
      if (palace.isLaiyin) {
        const lyTag = document.createElement('span');
        lyTag.className = 'tag-laiyin';
        lyTag.textContent = '来因';
        nameRow.append(lyTag);
      }

      const decRow = document.createElement('span');
      decRow.className = 'palace-decade';
      decRow.textContent = `大限 ${palace.majorAge}`;

      titleGroup.append(nameRow, decRow);

      const sb = document.createElement('span');
      sb.className = 'palace-stem-branch';
      sb.textContent = palace.stemBranch;

      header.append(titleGroup, sb);
      cell.append(header);

      const stars = document.createElement('div');
      stars.className = 'stars-inline';
      palace.stars.forEach(s => stars.append(starNode(s)));
      cell.append(stars);

      const footer = document.createElement('div');
      footer.className = 'palace-footer';
      const minorAges = document.createElement('small');
      minorAges.textContent = `小限 ${palace.minorAges}`;
      footer.append(minorAges);
      cell.append(footer);

      cell.addEventListener('click', () => selectPalaceByIndex(i));
      chartEl.append(cell);
    });

    const center = document.createElement('div');
    center.className = 'palace-center';
    center.innerHTML = `
      <div class="center-title">
        <strong>${escapeHtml(chart.input.name || '紫微斗数命盘')}</strong>
        <span class="muted">${chart.input.gender === 'male' ? '乾造（男）' : '坤造（女）'} · ${escapeHtml(chart.bureau)}</span>
      </div>
      <div class="center-meta-grid">
        <div class="center-meta-item"><span>阳历</span><strong>${escapeHtml(chart.solarDate)} ${escapeHtml(chart.input.time)}</strong></div>
        <div class="center-meta-item"><span>农历</span><strong>${escapeHtml(chart.lunarDate)}</strong></div>
        <div class="center-meta-item"><span>四柱干支</span><strong>${escapeHtml(chart.pillars)}</strong></div>
        <div class="center-meta-item"><span>命主 / 身主</span><strong>${escapeHtml(chart.lifeMaster)} / ${escapeHtml(chart.bodyMaster)}</strong></div>
      </div>
      <div class="center-four-hua">
        <span class="muted">生年四化：</span>
        <span>${escapeHtml(chart.birthTransformations.join(' · '))}</span>
      </div>
    `;
    chartEl.append(center);

    renderConsult();
    renderOverview();
    renderTopicPills();
    renderTopicResult();
    renderBasic();
    renderPalaceTable();
    populateFortuneControls();
    $('fortune-result').hidden = true;

    const lifeIndex = currentChart.palaces.findIndex(p => p.baseName === '命宫' || p.name.startsWith('命宫'));
    selectPalaceByIndex(lifeIndex >= 0 ? lifeIndex : 0);
  }

  /* =========================================================
   * 基础表单与主题初始化
   * ========================================================= */
  function refreshPeople(selectedId = '') {
    const select = $('person-select');
    select.innerHTML = '<option value="">选择人物或新增...</option>';
    PersonStore.all().forEach(p => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = `${p.name || '未命名'} (${p.gender === 'male' ? '男' : '女'})`;
      select.append(o);
    });
    if (selectedId) select.value = selectedId;
  }

  function getInput() {
    return {
      name: $('person-name').value.trim(),
      gender: $('person-gender').value,
      calendarType,
      date: $('birth-date').value,
      lunarYear: $('lunar-year').value,
      lunarMonth: $('lunar-month').value,
      lunarDay: $('lunar-day').value,
      isLeapMonth: $('lunar-leap').checked,
      time: $('birth-time').value
    };
  }

  function switchCalendar(type) {
    calendarType = type;
    document.querySelectorAll('.cal-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.cal === type));
    const isLunar = type === 'lunar';
    $('solar-date-field').hidden = isLunar;
    $('lunar-date-field').hidden = !isLunar;
    $('birth-date').required = !isLunar;
  }

  function initTheme() {
    const saved = localStorage.getItem('ziwei.theme') || 'light';
    document.documentElement.dataset.theme = saved;
    $('theme-toggle').textContent = saved === 'dark' ? '宣纸浅色' : '玄夜模式';
    $('theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('ziwei.theme', next);
      $('theme-toggle').textContent = next === 'dark' ? '宣纸浅色' : '玄夜模式';
    });
  }

  // 事件绑定
  initTheme();
  document.querySelectorAll('.tab-button').forEach(button => {
    button.addEventListener('click', () => activateTab(button.dataset.tab));
  });

  document.querySelectorAll('.cal-btn').forEach(btn => {
    btn.addEventListener('click', () => switchCalendar(btn.dataset.cal));
  });

  $('toggle-minor-stars').addEventListener('change', e => {
    $('chart').classList.toggle('hide-minor-stars', !e.target.checked);
  });

  $('focus-life-palace').addEventListener('click', () => {
    if (!currentChart) return;
    const idx = currentChart.palaces.findIndex(p => p.baseName === '命宫' || p.name.startsWith('命宫'));
    if (idx >= 0) selectPalaceByIndex(idx);
  });

  $('fortune-quick-years').addEventListener('click', e => {
    const btn = e.target.closest('button[data-quick-year]');
    if (!btn || !currentChart) return;
    const mode = btn.dataset.quickYear;
    const now = new Date();
    if (mode === 'now') jumpToYear(now.getFullYear());
    else if (mode === 'now-month') jumpToYear(now.getFullYear(), now.getMonth() + 1);
    else jumpToYear(Number(mode));
  });

  if ($('consult-year')) {
    $('consult-year').value = String(new Date().getFullYear());
    $('consult-year').addEventListener('change', () => renderConsult());
  }
  if ($('consult-quick-years')) {
    $('consult-quick-years').addEventListener('click', e => {
      const btn = e.target.closest('button[data-cyear]');
      if (!btn) return;
      $('consult-year').value = btn.dataset.cyear;
      renderConsult();
    });
  }
  if ($('consult-mode-switch')) {
    $('consult-mode-switch').addEventListener('click', e => {
      const btn = e.target.closest('button[data-cmode]');
      if (!btn) return;
      consultMode = btn.dataset.cmode;
      $('consult-mode-switch').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      renderConsult();
    });
  }

  $('person-select').addEventListener('change', e => {
    const person = PersonStore.all().find(x => x.id === e.target.value);
    $('delete-person').hidden = !person || person.isPreset;
    if (!person) return;
    switchCalendar('solar');
    $('person-name').value = person.name || '';
    $('person-gender').value = person.gender === 'male' ? 'male' : 'female';
    $('birth-date').value = person.solarDate || person.date || '';
    $('birth-time').value = person.time || '12:00';
    try {
      render(Ziwei.createChart(getInput()));
    } catch (err) {
      setStatus(err.message);
    }
  });

  $('save-person').addEventListener('click', () => {
    const v = getInput();
    try {
      const chart = Ziwei.createChart(v);
      const currentId = $('person-select').value;
      const saved = PersonStore.save({
        id: currentId || undefined,
        name: v.name || '未命名',
        gender: v.gender,
        solarDate: chart.solarDate,
        time: v.time
      });
      refreshPeople(saved.id);
      $('delete-person').hidden = Boolean(saved.isPreset);
      setStatus(`已保存「${saved.name}」`);
    } catch (err) {
      alert(err.message);
    }
  });

  $('delete-person').addEventListener('click', () => {
    const id = $('person-select').value;
    if (!id) return;
    PersonStore.remove(id);
    refreshPeople();
    $('delete-person').hidden = true;
    setStatus('已删除人物档案');
  });

  $('export-people').addEventListener('click', () => {
    const blob = new Blob([PersonStore.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ziwei-profiles-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('已导出 JSON 档案');
  });

  $('import-people').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      PersonStore.importJson(await file.text());
      refreshPeople();
      setStatus('导入档案成功');
    } catch (err) {
      alert(err.message);
    } finally {
      e.target.value = '';
    }
  });

  $('chart-form').addEventListener('submit', e => {
    e.preventDefault();
    try {
      render(Ziwei.createChart(getInput()));
      setStatus('排盘完成');
    } catch (error) {
      alert(error.message);
    }
  });

  $('modal-close').addEventListener('click', () => $('palace-modal').close());
  $('palace-modal').addEventListener('click', event => {
    if (event.target === $('palace-modal')) $('palace-modal').close();
  });

  $('fortune-view').addEventListener('click', viewSelectedFortune);

  // 初始化加载默认人物
  refreshPeople();
  const initial = PersonStore.all().find(p => p.id === 'guofulong') || PersonStore.all()[0];
  if (initial) {
    $('person-select').value = initial.id;
    $('person-select').dispatchEvent(new Event('change'));
  }
})();
