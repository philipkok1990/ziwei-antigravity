/* 逻辑核验表控制器：100% 实时从本系统 JS 模块动态捞取所有表格数据，零 Hardcode。 */
(() => {
  const $ = id => document.getElementById(id);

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

  function renderDictTables() {
    // 表四：十天干四化表（直接读取 ZiweiDict）
    const stemRows = ZiweiDict.stems
      .map((stem, idx) => {
        const list = ZiweiDict.transformations[stem] || [];
        const yinYang = idx % 2 === 0 ? '阳' : '阴';
        return `<tr>
          <td><strong>${esc(stem)}</strong></td>
          <td>${yinYang}</td>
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

    // 表五：十二地支、对宫（六冲）、三合与时辰（直接基于 ZiweiDict.branches 计算）
    const branchRows = ZiweiDict.branches
      .map((b, i) => {
        const opp = ZiweiDict.branches[(i + 6) % 12];
        const tri1 = ZiweiDict.branches[(i + 4) % 12];
        const tri2 = ZiweiDict.branches[(i + 8) % 12];
        const sixHeIdx = (1 - i + 12) % 12; // 子丑(0-1)、寅亥(2-11)...
        const sixHe = ZiweiDict.branches[sixHeIdx];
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

    // 表六：系统规则清单（直接遍历 window.ZiweiDescData）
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

    let chart;
    try {
      chart = Ziwei.createChart(input);
    } catch (err) {
      $('verify-status').textContent = `错误：${err.message}`;
      return;
    }

    // 表一：命盘基本参数
    $('tbl-summary').innerHTML = `
      <thead>
        <tr>
          <th>姓名</th><th>性别</th><th>阳历 / 时辰</th><th>农历</th><th>四柱干支</th>
          <th>五行局</th><th>命主 / 身主</th><th>来因宫</th><th>生年四化（${esc(chart.yearStem)}干）</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${esc(chart.input.name || '未命名')}</strong></td>
          <td>${chart.input.gender === 'male' ? '男' : '女'}</td>
          <td>${esc(chart.solarDate)} ${esc(chart.input.time)}<br><span class="muted">${esc(chart.input.timeLabel)}</span></td>
          <td>${esc(chart.lunarDate)}</td>
          <td><strong>${esc(chart.pillars)}</strong></td>
          <td>${esc(chart.bureau)}</td>
          <td>${esc(chart.lifeMaster)} / ${esc(chart.bodyMaster)}</td>
          <td>${chart.laiyinPalace ? `${esc(chart.laiyinPalace.baseName)}（${esc(chart.laiyinPalace.stemBranch)}）` : '无'}</td>
          <td>${esc(chart.birthTransformations.join('、'))}</td>
        </tr>
      </tbody>
    `;

    // 预先算好每宫的飞出、飞入、自化
    const allOutMap = new Map();
    chart.palaces.forEach(p => {
      allOutMap.set(p.stemBranch, ZiweiAnalysis.stemMutagens(chart, p.stem));
    });

    // 表二：十二宫核心核验表
    const palaceRows = chart.palaces
      .map(p => {
        const majors = p.stars.filter(s => s.type === 'major');
        const aux = p.stars.filter(s => s.type === 'soft' || s.type === 'tough');
        const others = p.stars.filter(s => s.type !== 'major' && s.type !== 'soft' && s.type !== 'tough');

        const formatStar = s =>
          badge(`${s.name}${s.brightness || ''}${s.mutagen ? `[${s.mutagen}]` : ''}`, s.type === 'major' ? 'b-major' : s.type === 'tough' ? 'b-warn' : '');

        // 三方四正（区分对宫与两三合宫）
        const oppB = ZiweiAnalysis.oppositeBranch(p.branch);
        const trines = ZiweiDesc.trinePalaces(chart, p);
        const trineHtml = trines
          .map(tp => {
            const role = tp.branch === oppB ? '对宫' : '三合';
            const tMajors = tp.stars.filter(s => s.type === 'major').map(s => `${s.name}${s.brightness || ''}`).join('、') || '空宫';
            return `<div><strong>[${role}]</strong> ${esc(tp.baseName)}(${esc(tp.stemBranch)})：${esc(tMajors)}</div>`;
          })
          .join('');

        // 左右夹宫
        const clamp = ZiweiDesc.clampPalaces(chart, p);
        const clampHtml = `左：${clamp.left ? `${esc(clamp.left.baseName)}(${esc(clamp.left.stemBranch)})` : '-'}<br>右：${clamp.right ? `${esc(clamp.right.baseName)}(${esc(clamp.right.stemBranch)})` : '-'}`;

        // 本宫干飞出（含冲宫）
        const outs = allOutMap.get(p.stemBranch) || [];
        const outHtml = outs
          .map(m => {
            const isSelf = m.palace?.branch === p.branch;
            return `<div>${esc(m.star)}化${esc(m.hua)} → ${esc(m.palace?.baseName || '无')}${isSelf ? badge('自化', 'b-warn') : ''}${m.hua === '忌' && m.clashPalace ? `（冲${esc(m.clashPalace.baseName)}）` : ''}</div>`;
          })
          .join('');

        // 他宫飞入与本宫自化
        const inList = [];
        chart.palaces.forEach(src => {
          if (src.branch === p.branch) return;
          (allOutMap.get(src.stemBranch) || []).forEach(m => {
            if (m.palace?.branch === p.branch) {
              inList.push(`${src.baseName}(${src.stem})：${m.star}化${m.hua}`);
            }
          });
        });
        const selfList = ZiweiAnalysis.selfMutagens(p).map(x => `${x.star}自化${x.hua}`);
        const inSelfHtml = `
          <div><strong>自化：</strong>${selfList.length ? esc(selfList.join('、')) : '无'}</div>
          <div><strong>飞入：</strong>${inList.length ? esc(inList.join('；')) : '无'}</div>
        `;

        // 命中规则
        const matchedRules = ZiweiDesc.explainPalace(chart, p).filter(x => x.kind === 'combination');
        const rulesHtml = matchedRules.length
          ? matchedRules.map(r => badge(r.title, 'b-good')).join('<br>')
          : '<span class="muted">无特定格局规则命中</span>';

        const flags = [p.isBodyPalace ? badge('身宫', 'b-major') : '', p.isLaiyin ? badge('来因宫', 'b-good') : ''].join('');

        return `<tr>
          <td><strong>${esc(p.stemBranch)}</strong></td>
          <td><strong>${esc(p.baseName)}</strong><br>${flags}</td>
          <td>大限 ${esc(p.majorAge)}<br><span class="muted">小限 ${esc(p.minorAges)}</span></td>
          <td>${majors.map(formatStar).join('') || '<span class="muted">空宫</span>'}</td>
          <td>${aux.map(formatStar).join('') || '<span class="muted">无</span>'}</td>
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
          <th>干支</th><th>宫位</th><th>大限/小限</th><th>主星（庙旺/生年四化）</th><th>辅煞星</th>
          <th>杂曜神煞</th><th>三方四正（对宫＋三合）</th><th>左右夹宫</th><th>本宫干四化飞出</th><th>本宫自化与他宫飞入</th><th>命中组合规则</th>
        </tr>
      </thead>
      <tbody>${palaceRows}</tbody>
    `;

    // 表三：指定年份 12 宫叠宫核验表
    $('title-overlay').textContent = `表三、${year} 年十二宫完整叠宫与四化飞冲核验表（来源：ZiweiAnalysis.analyzeYearFull）`;
    const yr = ZiweiAnalysis.analyzeYearFull(chart, year, 6, 15, 0, false);
    const ovRows = yr.overlay12
      .map(row => `<tr>
        <td><strong>流年${esc(row.yrName)}</strong></td>
        <td>大限${esc(row.decName)}</td>
        <td>本命${esc(row.natalName)}</td>
        <td><strong>${esc(row.stemBranch)}</strong></td>
        <td>${esc(row.majors.join('、') || '空宫')}</td>
        <td>${row.hits.inGood.length ? badge(row.hits.inGood.join('；'), 'b-good') : '<span class="muted">无</span>'}</td>
        <td>${[...row.hits.inJi, ...row.hits.clashJi].length ? badge([...row.hits.inJi, ...row.hits.clashJi].join('；'), 'b-warn') : '<span class="muted">无</span>'}</td>
        <td>${esc(row.summary)}</td>
      </tr>`)
      .join('');

    $('tbl-overlay').innerHTML = `
      <thead>
        <tr>
          <th>流年宫位</th><th>叠大限宫位</th><th>叠本命宫位</th><th>宫位干支</th><th>本宫主星</th>
          <th>吉化飞入（大限/流年）</th><th>化忌坐守与冲破</th><th>系统判定摘要</th>
        </tr>
      </thead>
      <tbody>${ovRows}</tbody>
    `;

    $('verify-status').textContent = `已实时捞取「${chart.input.name || '未命名'}」与 ${year} 年数据（虚岁 ${yr.virtualAge} 岁）`;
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
  $('verify-form').addEventListener('submit', e => {
    e.preventDefault();
    renderChartAudit();
  });

  const def = people.find(p => p.id === 'guofulong') || people[0];
  if (def) applyPerson(def.id);
})();
