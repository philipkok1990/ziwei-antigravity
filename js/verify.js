/* 三盘详细逻辑核验表控制器：100% 离线实时动态从本系统引擎捞取数据，零 Hardcode。 */
(() => {
  const $ = id => document.getElementById(id);
  const RANK_SCORE = { 庙: '+3', 旺: '+2', 得: '+1', 利: '0', 平: '-1', 不: '-2', 陷: '-3' };
  const HUA_CLS = { 禄: 'b-lu', 权: 'b-quan', 科: 'b-ke', 忌: 'b-ji' };

  function esc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function badge(text, cls = '') {
    return `<span class="audit-badge ${cls}">${esc(text)}</span>`;
  }

  function huaBadge(prefix, star, hua) {
    return badge(`${prefix}${star}${hua}`, HUA_CLS[hua] || 'b-warn');
  }

  function renderDictTables() {
    const stemRows = ZiweiDict.stems
      .map((stem, idx) => {
        const list = ZiweiDict.transformations[stem] || [];
        return `<tr>
          <td><strong>${esc(stem)}</strong></td>
          <td>${idx % 2 === 0 ? '阳' : '阴'}</td>
          <td>${esc(list[0] || '')}</td>
          <td>${esc(list[1] || '')}</td>
          <td>${esc(list[2] || '')}</td>
          <td>${esc(list[3] || '')}</td>
        </tr>`;
      })
      .join('');
    $('tbl-stems').innerHTML = `
      <thead><tr><th>天干</th><th>阴阳</th><th>化禄</th><th>化权</th><th>化科</th><th>化忌</th></tr></thead>
      <tbody>${stemRows}</tbody>
    `;

    const branchRows = ZiweiDict.branches
      .map((b, i) => {
        const opp = ZiweiDict.branches[(i + 6) % 12];
        const tri1 = ZiweiDict.branches[(i + 4) % 12];
        const tri2 = ZiweiDict.branches[(i + 8) % 12];
        const sixHe = ZiweiDict.branches[(1 - i + 12) % 12];
        const timeStr = i === 0 ? `${ZiweiDict.timeLabels[0]} / ${ZiweiDict.timeLabels[12]}` : ZiweiDict.timeLabels[i] || '';
        return `<tr>
          <td>${i}</td>
          <td><strong>${esc(b)}</strong></td>
          <td>${esc(opp)}（${esc(b)}${esc(opp)}冲）</td>
          <td>${esc(b)} · ${esc(tri1)} · ${esc(tri2)}</td>
          <td>${esc(b)}${esc(sixHe)}合</td>
          <td>${esc(timeStr)}</td>
        </tr>`;
      })
      .join('');
    $('tbl-branches').innerHTML = `
      <thead><tr><th>序号</th><th>地支</th><th>对宫（六冲）</th><th>三合宫</th><th>六合</th><th>对应时辰</th></tr></thead>
      <tbody>${branchRows}</tbody>
    `;

    const allScopes = Object.values(window.ZiweiDescData || {});
    const ruleRows = allScopes
      .flatMap(sc => (sc.rules || []).map(r => ({ scopeTitle: sc.title || sc.scope, rule: r })))
      .map(
        ({ scopeTitle, rule }) => `<tr>
          <td class="audit-code">${esc(rule.id || '')}</td>
          <td>${esc(scopeTitle)}</td>
          <td><strong>${esc(rule.result?.title || '')}</strong><br><span class="muted">${esc(rule.result?.text || '')}</span></td>
          <td class="audit-code">${esc(JSON.stringify(rule.when || {}))}</td>
          <td>${esc(rule.source ? `${rule.source.book || ''} · ${rule.source.section || ''} (p.${rule.source.page || '-'})` : '内置')}</td>
        </tr>`
      )
      .join('');
    $('tbl-rules').innerHTML = `
      <thead><tr><th>规则 ID</th><th>层级</th><th>标题与断语</th><th>触发条件 (when JSON)</th><th>典籍来源</th></tr></thead>
      <tbody>${ruleRows || '<tr><td colspan="5">暂无规则</td></tr>'}</tbody>
    `;
  }

  function renderChartAudit() {
    const input = {
      name: $('v-name').value.trim(),
      gender: $('v-gender').value,
      calendarType: 'solar',
      date: $('v-date').value,
      time: $('v-time').value
    };
    const year = Number($('v-year').value) || 2027;
    const monthVal = $('v-month').value;
    const explicitMonth = monthVal !== '';
    const month = explicitMonth ? Number(monthVal) : 6;
    const sortMode = $('v-sort').value;

    document.querySelectorAll('.yr-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.year) === year));

    let chart;
    try {
      chart = Ziwei.createChart(input);
    } catch (err) {
      $('verify-status').textContent = `错误：${err.message}`;
      return;
    }

    const yr = ZiweiAnalysis.analyzeYearFull(chart, year, month, 15, 0, explicitMonth);
    const { decMap, yrMap, moMap } = yr.layers;

    const birthMutagens = ZiweiAnalysis.stemMutagens(chart, chart.yearStem);
    const lifePalace = chart.palaces.find(p => p.baseName === '命宫') || chart.palaces[0];
    const decMingPalace = decMap.byName['命宫'];
    const yrMingPalace = yrMap.byName['命宫'];
    const moMingPalace = explicitMonth ? moMap.byName['命宫'] : null;

    const fmtMuts = list =>
      (list || [])
        .map(m => {
          const toN = m.palace?.baseName || '-';
          const toD = m.palace ? decMap.byBranch[m.palace.branch] || '' : '';
          const toY = m.palace ? yrMap.byBranch[m.palace.branch] || '' : '';
          const clash = m.hua === '忌' && m.clashPalace ? ` 冲[本${m.clashPalace.baseName}/年${yrMap.byBranch[m.clashPalace.branch] || ''}]` : '';
          return `<div class="cell-block">${huaBadge('', m.star, m.hua)} → 本${esc(toN)} / 大${esc(toD)} / 年${esc(toY)}${esc(clash)}</div>`;
        })
        .join('');

    // 表一：三盘核心参数并列对比
    $('title-3layer').textContent = `表一、三盘核心参数并列对比：本命盘 vs 大运(${decMingPalace?.majorAge || ''}岁) vs ${year}年流年${explicitMonth ? ` ＋ ${month}月流月` : ''}（虚岁 ${yr.virtualAge} 岁）`;
    $('tbl-3layer').innerHTML = `
      <thead>
        <tr>
          <th>对比层级</th>
          <th>命宫落点（地支/本命宫名）</th>
          <th>起四化天干</th>
          <th>命宫主星与庙旺</th>
          <th>四化落宫与冲宫（同步对照 本/大/年）</th>
          <th>补充状态</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>1. 本命盘（体）</strong><br>${esc(chart.input.name || '未命名')} · ${chart.input.gender === 'male' ? '男' : '女'}</td>
          <td><strong>${esc(lifePalace.stemBranch)}</strong> · 命宫${lifePalace.isBodyPalace ? badge('身宫', 'b-major') : ''}<br>来因宫：${chart.laiyinPalace ? `${esc(chart.laiyinPalace.baseName)}(${esc(chart.laiyinPalace.stemBranch)})` : '无'}</td>
          <td>生年干 <strong>${esc(chart.yearStem)}</strong></td>
          <td>${esc(lifePalace.stars.filter(s => s.type === 'major').map(s => `${s.name}${s.brightness || ''}`).join('、') || '空宫')}</td>
          <td>${fmtMuts(birthMutagens)}</td>
          <td>阳历：${esc(chart.solarDate)} ${esc(chart.input.time)}<br>农历：${esc(chart.lunarDate)}<br>四柱：${esc(chart.pillars)}<br>五行局：${esc(chart.bureau)} ｜ 命主${esc(chart.lifeMaster)} / 身主${esc(chart.bodyMaster)}</td>
        </tr>
        <tr>
          <td><strong>2. 当前大运盘</strong><br>${esc(decMingPalace?.majorAge || '')}岁大限</td>
          <td><strong>${esc(decMap.stem)}${esc(decMap.anchorBranch)}</strong> · 叠本命「${esc(decMingPalace?.baseName || '')}」</td>
          <td>大限干 <strong>${esc(decMap.stem)}</strong></td>
          <td>${esc((decMingPalace?.stars || []).filter(s => s.type === 'major').map(s => `${s.name}${s.brightness || ''}`).join('、') || '空宫')}</td>
          <td>${fmtMuts(decMap.mutagens)}</td>
          <td>大限主十年大方向（北斗主前5年，南斗主后5年）</td>
        </tr>
        <tr class="row-year-ming">
          <td><strong>3. ${year} 年流年盘（年命）</strong><br>虚岁 ${yr.virtualAge} 岁</td>
          <td><strong>${esc(yrMap.stem)}${esc(yrMap.anchorBranch)}</strong> · 叠大限「${esc(decMap.byBranch[yrMap.anchorBranch] || '')}」/ 本命「${esc(yrMingPalace?.baseName || '')}」</td>
          <td>流年干 <strong>${esc(yrMap.stem)}</strong></td>
          <td>${esc((yrMingPalace?.stars || []).filter(s => s.type === 'major').map(s => `${s.name}${s.brightness || ''}`).join('、') || '空宫')}</td>
          <td>${fmtMuts(yrMap.mutagens)}</td>
          <td>小限落宫：<strong>${esc(yr.ageBranch || '-')}</strong><br>${yr.isFanYin ? badge('⚠ 反吟冲小限', 'b-ji') : yr.isFuYin ? badge('同途伏吟', 'b-warn') : badge('流年小限平和', 'b-good')}</td>
        </tr>
        ${
          explicitMonth
            ? `<tr>
          <td><strong>4. ${year}年${month}月流月盘</strong></td>
          <td><strong>${esc(moMap.stem)}${esc(moMap.anchorBranch)}</strong> · 叠年「${esc(yrMap.byBranch[moMap.anchorBranch] || '')}」/ 本命「${esc(moMingPalace?.baseName || '')}」</td>
          <td>流月干 <strong>${esc(moMap.stem)}</strong></td>
          <td>${esc((moMingPalace?.stars || []).filter(s => s.type === 'major').map(s => `${s.name}${s.brightness || ''}`).join('、') || '空宫')}</td>
          <td>${fmtMuts(moMap.mutagens)}</td>
          <td>点击上方流月可切换整年或单月对比</td>
        </tr>`
            : ''
        }
      </tbody>
    `;

    // 预先计算每宫宫干飞星 & 按星名索引大限/流年四化
    const allOutMap = new Map();
    chart.palaces.forEach(p => allOutMap.set(p.stemBranch, ZiweiAnalysis.stemMutagens(chart, p.stem)));

    const decStarHua = new Map();
    decMap.mutagens.forEach(m => decStarHua.set(m.star, m.hua));
    const yrStarHua = new Map();
    yrMap.mutagens.forEach(m => yrStarHua.set(m.star, m.hua));
    const moStarHua = new Map();
    if (explicitMonth) moMap.mutagens.forEach(m => moStarHua.set(m.star, m.hua));

    // 排序十二宫
    let orderedPalaces;
    if (sortMode === 'yearly') {
      orderedPalaces = ZiweiAnalysis.PALACE_ORDER.map(name => yrMap.byName[name]).filter(Boolean);
    } else if (sortMode === 'natal') {
      orderedPalaces = ZiweiAnalysis.PALACE_ORDER.map(name => chart.palaces.find(p => p.baseName === name || (name === '交友' && p.baseName === '仆役'))).filter(Boolean);
    } else {
      orderedPalaces = [...chart.palaces];
    }

    // 表二：本命 + 大运 + 流年 十二宫超详细对照表
    $('title-palaces').textContent = `表二、${year} 年「本命 ＋ 大运 ＋ 流年${explicitMonth ? ' ＋ 流月' : ''}」十二宫超详细对照表`;
    const palaceRows = orderedPalaces
      .map(p => {
        const yrName = yrMap.byBranch[p.branch] || '';
        const decName = decMap.byBranch[p.branch] || '';
        const moName = explicitMonth ? moMap.byBranch[p.branch] || '' : '';
        const ovRow = yr.overlay12.find(x => x.natal?.branch === p.branch);
        const isYearMing = yrName === '命宫';

        const formatRichStar = s => {
          const scoreStr = s.brightness && RANK_SCORE[s.brightness] ? `(${RANK_SCORE[s.brightness]})` : '';
          const parts = [`${s.name}${s.brightness || ''}${scoreStr}`];
          let extra = '';
          if (s.mutagen) extra += huaBadge('生', '', s.mutagen);
          if (decStarHua.has(s.name)) extra += huaBadge('大', '', decStarHua.get(s.name));
          if (yrStarHua.has(s.name)) extra += huaBadge('年', '', yrStarHua.get(s.name));
          if (moStarHua.has(s.name)) extra += huaBadge('月', '', moStarHua.get(s.name));
          return `<div class="cell-block">${badge(parts.join(''), s.type === 'major' ? 'b-major' : s.type === 'tough' ? 'b-warn' : '')}${extra}</div>`;
        };

        const majors = p.stars.filter(s => s.type === 'major');
        const aux = p.stars.filter(s => s.type === 'soft' || s.type === 'tough');
        const others = p.stars.filter(s => s.type !== 'major' && s.type !== 'soft' && s.type !== 'tough');

        // 三方四正（带三盘宫名 + 主星 + 四化）
        const oppB = ZiweiAnalysis.oppositeBranch(p.branch);
        const trines = ZiweiDesc.trinePalaces(chart, p);
        const trineHtml = trines
          .map(tp => {
            const role = tp.branch === oppB ? '对宫' : '三合';
            const tYr = yrMap.byBranch[tp.branch] || '';
            const tDec = decMap.byBranch[tp.branch] || '';
            const tStars = tp.stars
              .filter(s => s.type === 'major' || s.type === 'soft' || s.type === 'tough')
              .map(s => `${s.name}${s.brightness || ''}${s.mutagen ? `[生${s.mutagen}]` : ''}${yrStarHua.has(s.name) ? `[年${yrStarHua.get(s.name)}]` : ''}`)
              .join('、');
            return `<div class="cell-block"><strong>[${role}]</strong> ${esc(tp.stemBranch)} 本${esc(tp.baseName)}/大${esc(tDec)}/年${esc(tYr)}：<br><span class="muted">${esc(tStars || '空')}</span></div>`;
          })
          .join('');

        // 左右夹宫详细（含星曜与吉煞夹判定）
        const clamp = ZiweiDesc.clampPalaces(chart, p);
        const cStars = cp => (cp ? cp.stars.filter(s => s.type === 'soft' || s.type === 'tough' || s.type === 'major').map(s => s.name).join('、') : '-');
        const clampHtml = `
          <div class="cell-block"><strong>左：</strong>${clamp.left ? `${esc(clamp.left.stemBranch)} ${esc(clamp.left.baseName)}` : '-'}<br><span class="muted">${esc(cStars(clamp.left))}</span></div>
          <div class="cell-block"><strong>右：</strong>${clamp.right ? `${esc(clamp.right.stemBranch)} ${esc(clamp.right.baseName)}` : '-'}<br><span class="muted">${esc(cStars(clamp.right))}</span></div>
        `;

        // 本宫干四化飞出 + 禄转忌 / 忌转忌
        const outs = allOutMap.get(p.stemBranch) || [];
        const luOut = outs.find(m => m.hua === '禄');
        const jiOut = outs.find(m => m.hua === '忌');
        const luTurn = luOut?.palace ? (allOutMap.get(luOut.palace.stemBranch) || []).find(m => m.hua === '忌') : null;
        const jiTurn = jiOut?.palace ? (allOutMap.get(jiOut.palace.stemBranch) || []).find(m => m.hua === '忌') : null;

        const outHtml =
          outs
            .map(m => {
              const isSelf = m.palace?.branch === p.branch;
              const destSelf = m.palace ? ZiweiAnalysis.selfMutagens(m.palace) : [];
              let clashWarn = '';
              if (!isSelf && m.hua === '禄' && destSelf.some(x => x.star === m.star && x.hua === '忌')) clashWarn = badge('禄随忌走双忌', 'b-ji');
              if (!isSelf && m.hua === '忌' && destSelf.some(x => x.star === m.star && x.hua === '禄')) clashWarn = badge('忌逢自禄双忌', 'b-ji');
              return `<div class="cell-block">${huaBadge('', m.star, m.hua)}→本${esc(m.palace?.baseName || '')}/年${esc(m.palace ? yrMap.byBranch[m.palace.branch] : '')}${isSelf ? badge('自化', 'b-warn') : ''}${m.hua === '忌' && m.clashPalace ? `(冲${esc(m.clashPalace.baseName)})` : ''}${clashWarn}</div>`;
            })
            .join('') +
          `<div class="cell-block muted">禄转忌→${esc(luTurn?.palace?.baseName || '-')} ｜ 忌转忌→${esc(jiTurn?.palace?.baseName || '-')}</div>`;

        // 他宫飞入 + 本宫自化 + 本年大限/流年四化打中或冲破
        const inList = [];
        chart.palaces.forEach(src => {
          if (src.branch === p.branch) return;
          (allOutMap.get(src.stemBranch) || []).forEach(m => {
            if (m.palace?.branch === p.branch) inList.push(`${src.baseName}(${src.stem})${m.star}${m.hua}`);
          });
        });
        const selfList = ZiweiAnalysis.selfMutagens(p).map(x => `${x.star}自化${x.hua}`);
        const dynamicHits = [
          ...(ovRow?.hits.inGood || []).map(t => badge(t, 'b-good')),
          ...(ovRow?.hits.inJi || []).map(t => badge(t, 'b-warn')),
          ...(ovRow?.hits.clashJi || []).map(t => badge(t, 'b-ji'))
        ].join('');

        const inSelfHtml = `
          <div class="cell-block"><strong>自化：</strong>${selfList.length ? esc(selfList.join('、')) : '无'}</div>
          <div class="cell-block"><strong>当年四化引动：</strong><br>${dynamicHits || '<span class="muted">无直接飞入/冲破</span>'}</div>
          <div class="cell-block"><strong>十二宫飞入：</strong><span class="muted">${inList.length ? esc(inList.join('；')) : '无'}</span></div>
        `;

        // 命中规则 + 当年叠宫评语
        const matchedRules = ZiweiDesc.explainPalace(chart, p).filter(x => x.kind === 'combination');
        const rulesHtml = `
          <div class="cell-block">${matchedRules.length ? matchedRules.map(r => badge(r.title, 'b-good')).join('<br>') : '<span class="muted">无特定古格规则</span>'}</div>
          <div class="cell-block"><strong>${year}年叠宫：</strong>${esc(ovRow?.summary || '')}</div>
        `;

        const flags = [p.isBodyPalace ? badge('身宫', 'b-major') : '', p.isLaiyin ? badge('来因', 'b-good') : ''].join('');

        return `<tr class="${isYearMing ? 'row-year-ming' : ''}">
          <td><strong>${esc(p.stemBranch)}</strong><br><span class="muted">大限 ${esc(p.majorAge)}<br>小限 ${esc(p.minorAges)}</span></td>
          <td><strong>本命 ${esc(p.baseName)}</strong><br>${flags}</td>
          <td>${badge(`大限 ${decName}`, 'b-good')}</td>
          <td>${badge(`流年 ${yrName}`, isYearMing ? 'b-ji' : 'b-major')}${moName ? `<br>${badge(`流月 ${moName}`, 'b-warn')}` : ''}</td>
          <td>${majors.map(formatRichStar).join('') || '<span class="muted">空宫</span>'}</td>
          <td>${aux.map(formatRichStar).join('') || '<span class="muted">无</span>'}</td>
          <td><span class="muted">${others.map(s => esc(s.name)).join('、') || '无'}</span></td>
          <td>${trineHtml}</td>
          <td>${clampHtml}</td>
          <td>${outHtml}</td>
          <td>${inSelfHtml}</td>
          <td>${rulesHtml}</td>
        </tr>`;
      })
      .join('');

    $('tbl-palaces').innerHTML = `
      <thead>
        <tr>
          <th>干支/岁限</th><th>本命宫</th><th>大运宫</th><th>流年(月)宫</th><th>主星(庙旺分/三层四化)</th>
          <th>六吉/禄马/六煞</th><th>杂曜与十二神</th><th>三方四正（三盘对照）</th><th>左右夹宫</th>
          <th>本宫飞出 ＋ 转忌</th><th>自化 / 当年引动 / 飞入</th><th>命中规则与当年叠宫</th>
        </tr>
      </thead>
      <tbody>${palaceRows}</tbody>
    `;

    // 表三：顾客 9 大高频问题离线推演核验表
    $('title-qa').textContent = `表三、${year} 年顾客 9 大高频问题离线推演核验表（以「年命 ${yrMap.stem}${yrMap.anchorBranch}」为核心）`;
    const qaRows = ZiweiConsult.QUESTIONS.map(q => {
      const ans = ZiweiConsult.answerQuestion(chart, q.id, year);
      return `<tr>
        <td><strong>${q.icon} ${esc(q.title)}</strong><br><span class="muted">${esc(q.category)}</span></td>
        <td><strong>${esc(ans.verdict)}</strong></td>
        <td>${esc(ans.advice)}</td>
        <td>${ans.reasons.map(r => `<div class="cell-block">• ${esc(r)}</div>`).join('')}</td>
      </tr>`;
    }).join('');
    $('tbl-qa').innerHTML = `
      <thead><tr><th>顾客常见问题</th><th>核心结论</th><th>可直接对顾客讲的建议</th><th>盘理依据（宫位 / 星曜 / 四化）</th></tr></thead>
      <tbody>${qaRows}</tbody>
    `;

    $('verify-status').textContent = `已实时核验「${chart.input.name || '未命名'}」· 本命 + ${decMingPalace?.majorAge || ''}岁大运 + ${year}年流年(虚岁${yr.virtualAge}岁)`;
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

  initTheme();
  renderDictTables();

  const personSel = $('v-person');
  const people = PersonStore.all();
  personSel.innerHTML = people.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${p.gender === 'male' ? '男' : '女'})</option>`).join('');

  function applyPerson(id) {
    const p = people.find(x => x.id === id) || people[0];
    if (!p) return;
    personSel.value = p.id;
    $('v-name').value = p.name || '';
    $('v-gender').value = p.gender === 'male' ? 'male' : 'female';
    $('v-date').value = p.solarDate || p.date || '';
    $('v-time').value = p.time || '12:00';
    renderChartAudit();
  }

  personSel.addEventListener('change', e => applyPerson(e.target.value));
  $('v-sort').addEventListener('change', renderChartAudit);
  $('v-month').addEventListener('change', renderChartAudit);
  $('v-quick-years').addEventListener('click', e => {
    const btn = e.target.closest('button[data-year]');
    if (!btn) return;
    $('v-year').value = btn.dataset.year;
    renderChartAudit();
  });
  $('verify-form').addEventListener('submit', e => {
    e.preventDefault();
    renderChartAudit();
  });

  const def = people.find(p => p.id === 'guofulong') || people[0];
  if (def) applyPerson(def.id);
})();
