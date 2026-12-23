/*
 * 解说与格局匹配引擎。
 * 数据层（js/data/*Desc.js）只存放结构化规则与星曜/宫位释义，匹配逻辑集中于此。
 */
window.ZiweiDesc = (() => {
  const datasets = window.ZiweiDescData || {};
  const scopes = [datasets.main, datasets.ten, datasets.year, datasets.month, datasets.day, datasets.time].filter(Boolean);
  const branchRing = ZiweiDict.branchRing;

  const normalizeHua = value => ({ 祿: '禄', 權: '权' }[value] || value || '');

  function normalizePalace(value) {
    return String(value || '').replace(/-身宫/g, '').replace(/宫/g, '');
  }

  function palaceAliases(value) {
    const name = normalizePalace(value);
    const map = {
      命: ['命', '命宫'],
      兄弟: ['兄弟', '兄弟宫'],
      夫妻: ['夫妻', '夫妻宫'],
      子女: ['子女', '子女宫'],
      财帛: ['财帛', '财帛宫'],
      疾厄: ['疾厄', '疾厄宫'],
      迁移: ['迁移', '迁移宫'],
      交友: ['交友', '交友宫', '仆役', '仆役宫', '奴仆', '奴仆宫'],
      官禄: ['官禄', '官禄宫', '事业', '事业宫'],
      田宅: ['田宅', '田宅宫'],
      福德: ['福德', '福德宫'],
      父母: ['父母', '父母宫']
    };
    for (const aliases of Object.values(map)) {
      if (aliases.some(alias => normalizePalace(alias) === name)) return aliases;
    }
    return [name];
  }

  function starObjects(palace) {
    return (palace?.stars || []).filter(star => star && typeof star !== 'string' && star.name);
  }

  function branchOf(palace) {
    return String(palace?.stemBranch || '').slice(-1);
  }

  function trinePalaces(chart, palace) {
    const branch = branchOf(palace);
    const index = ZiweiDict.branches.indexOf(branch);
    if (index < 0) return [];
    const branches = new Set([index, (index + 4) % 12, (index + 8) % 12, (index + 6) % 12].map(i => ZiweiDict.branches[i]));
    return chart.palaces.filter(candidate => candidate.stemBranch !== palace.stemBranch && branches.has(branchOf(candidate)));
  }

  function parseMutations(chart) {
    const records = [];
    (chart.palaces || []).forEach(source => {
      const stem = String(source.stemBranch || '').slice(0, 1);
      (ZiweiDict.transformations[stem] || []).forEach(text => {
        const match = /^(.*?)化(禄|祿|权|權|科|忌)$/.exec(text);
        if (!match) return;
        const destination = (chart.palaces || []).find(candidate => starObjects(candidate).some(star => star.name === match[1]));
        if (!destination) return;
        const from = branchOf(source);
        const to = branchOf(destination);
        records.push({
          source,
          destination,
          star: match[1],
          hua: normalizeHua(match[2]),
          flow: from === to ? 'self' : 'other'
        });
      });
    });
    return records;
  }

  function starHasSelfHua(chart, palace, starName, hua) {
    return parseMutations(chart).some(
      record =>
        record.source.stemBranch === palace.stemBranch &&
        record.destination.stemBranch === palace.stemBranch &&
        record.star === starName &&
        normalizeHua(record.hua) === normalizeHua(hua)
    );
  }

  function matchOneStar(star, requirement, chart, palace) {
    if (typeof requirement === 'string') return star.name === requirement;
    if (!requirement) return false;
    if (requirement.name && star.name !== requirement.name) return false;
    if (requirement.type && star.type !== requirement.type) return false;
    if (requirement.brightness?.length && !requirement.brightness.includes(star.brightness || '')) return false;
    if (requirement.mutagen?.length && !requirement.mutagen.map(normalizeHua).includes(normalizeHua(star.mutagen))) return false;
    if (requirement.selfHua?.length && !requirement.selfHua.some(hua => starHasSelfHua(chart, palace, star.name, hua))) return false;
    return true;
  }

  function matchStarGroup(palaces, group, chart) {
    if (!group) return true;
    const candidates = (palaces || []).flatMap(palace => starObjects(palace).map(star => ({ star, palace })));
    const has = requirement => candidates.some(({ star, palace }) => matchOneStar(star, requirement, chart, palace));
    const all = group.all || [];
    const any = group.any || [];
    const none = group.none || [];
    return all.every(has) && (!any.length || any.some(has)) && none.every(requirement => !has(requirement));
  }

  function matchPalaceCondition(condition, palace) {
    if (!condition) return true;
    const names = condition.names || (typeof condition === 'string' ? [condition] : []);
    const branches = condition.branches || [];
    const nameMatches =
      !names.length ||
      names.some(name => palaceAliases(name).some(alias => palaceAliases(palace.name).includes(normalizePalace(alias))));
    const branchMatches = !branches.length || branches.includes(branchOf(palace));
    return nameMatches && branchMatches;
  }

  function matchFourHuaGroup(chart, palace, group) {
    if (!group) return true;
    const records = parseMutations(chart);
    const branch = branchOf(palace);
    const matches = requirement => {
      const flow = requirement.flow;
      const needHua = requirement.hua ? normalizeHua(requirement.hua) : '';
      if (flow === 'birth') {
        return starObjects(palace).some(
          star =>
            (!requirement.star || star.name === requirement.star) &&
            (!needHua || normalizeHua(star.mutagen) === needHua)
        );
      }
      return records.some(record => {
        if (requirement.star && record.star !== requirement.star) return false;
        if (needHua && record.hua !== needHua) return false;
        const from = branchOf(record.source);
        const to = branchOf(record.destination);
        if (flow === 'self' && !(from === branch && to === branch)) return false;
        if (flow === 'out' && !(from === branch && to !== branch)) return false;
        if (flow === 'in' && !(to === branch && from !== branch)) return false;
        if (!flow && !(from === branch || to === branch)) return false;
        if (requirement.destPalaces?.length) {
          const destOk = requirement.destPalaces.some(name =>
            palaceAliases(name).some(alias => palaceAliases(record.destination.name).includes(normalizePalace(alias)))
          );
          if (!destOk) return false;
        }
        if (requirement.sourcePalaces?.length) {
          const srcOk = requirement.sourcePalaces.some(name =>
            palaceAliases(name).some(alias => palaceAliases(record.source.name).includes(normalizePalace(alias)))
          );
          if (!srcOk) return false;
        }
        if (requirement.destSelfHua?.length) {
          const hasDestSelf = requirement.destSelfHua.some(h =>
            records.some(
              r =>
                r.flow === 'self' &&
                r.source.stemBranch === record.destination.stemBranch &&
                r.hua === normalizeHua(h) &&
                (!requirement.sameStarDestSelf || r.star === record.star)
            )
          );
          if (!hasDestSelf) return false;
        }
        return true;
      });
    };
    const all = group.all || [];
    const any = group.any || [];
    const none = group.none || [];
    return all.every(matches) && (!any.length || any.some(matches)) && none.every(requirement => !matches(requirement));
  }

  function clampPalaces(chart, palace) {
    const branch = branchOf(palace);
    const index = branchRing.indexOf(branch);
    if (index < 0) return { left: null, right: null };
    const branchAt = i => branchRing[(i + 12) % 12];
    return {
      left: chart.palaces.find(candidate => branchOf(candidate) === branchAt(index - 1)) || null,
      right: chart.palaces.find(candidate => branchOf(candidate) === branchAt(index + 1)) || null
    };
  }

  function matchesNatalRule(rule, chart, palace, trines) {
    const when = rule.when || {};
    if (when.palace && !matchPalaceCondition(when.palace, palace)) return false;
    if (when.stars && !matchStarGroup([palace], when.stars, chart)) return false;
    if (when.trineStars && !matchStarGroup(trines, when.trineStars, chart)) return false;
    if (when.scopeStars && !matchStarGroup([palace, ...trines], when.scopeStars, chart)) return false;
    if (when.fourHua && !matchFourHuaGroup(chart, palace, when.fourHua)) return false;
    if (when.clamp) {
      const neighbors = clampPalaces(chart, palace);
      if (when.clamp.left && !matchStarGroup(neighbors.left ? [neighbors.left] : [], { all: when.clamp.left }, chart)) return false;
      if (when.clamp.right && !matchStarGroup(neighbors.right ? [neighbors.right] : [], { all: when.clamp.right }, chart)) return false;
      if (when.clamp.anyPair?.length) {
        const pairOk = when.clamp.anyPair.some(([a, b]) => {
          const lr =
            neighbors.left &&
            neighbors.right &&
            matchStarGroup([neighbors.left], { all: [a] }, chart) &&
            matchStarGroup([neighbors.right], { all: [b] }, chart);
          const rl =
            neighbors.left &&
            neighbors.right &&
            matchStarGroup([neighbors.left], { all: [b] }, chart) &&
            matchStarGroup([neighbors.right], { all: [a] }, chart);
          return lr || rl;
        });
        if (!pairOk) return false;
      }
    }
    return true;
  }

  function resultItem(rule, fallbackKind) {
    return {
      title: rule.result?.title || rule.title || '解说',
      body: rule.result?.text || rule.body || '',
      kind: rule.kind || fallbackKind,
      source: rule.source || null
    };
  }

  function palaceMeaning(palace) {
    const name = normalizePalace(palace.name);
    const entry = (datasets.main?.palaceMeanings || []).find(item =>
      [item.palace, ...(item.aliases || [])].some(alias => palaceAliases(alias).includes(name))
    );
    return entry
      ? [{ title: entry.title, body: entry.text, kind: 'palace-meaning', source: entry.source || null }]
      : [];
  }

  function explainPalace(chart, palace) {
    const trines = trinePalaces(chart, palace);
    const results = palaceMeaning(palace);

    const majorStars = starObjects(palace).filter(s => s.type === 'major');
    (datasets.main?.starMeanings || []).forEach(entry => {
      if (majorStars.some(star => star.name === entry.star)) {
        results.push({
          title: entry.title || entry.star,
          body: entry.text,
          kind: 'star-meaning',
          source: entry.source || null
        });
      }
    });

    (datasets.main?.rules || [])
      .filter(rule => matchesNatalRule(rule, chart, palace, trines))
      .forEach(rule => results.push(resultItem(rule, rule.kind || 'combination')));

    return results;
  }

  function detectChartPatterns(chart) {
    const lifePalace = chart.palaces.find(p => p.baseName === '命宫' || p.name.startsWith('命宫'));
    if (!lifePalace) return [];

    const trines = trinePalaces(chart, lifePalace);
    const allLifeScope = [lifePalace, ...trines];
    const hasInScope = names => names.every(n => allLifeScope.some(p => starObjects(p).some(s => s.name === n)));
    const hasInLife = names => names.every(n => starObjects(lifePalace).some(s => s.name === n));
    const patterns = [];

    if (hasInLife(['紫微', '天府'])) {
      patterns.push({ title: '紫府同宫格', desc: '紫微天府同坐命宫（寅或申宫），主格局宏大、重信守诺、统筹力强，若会吉星更显贵气。' });
    }
    if (hasInScope(['天机', '太阴', '天同', '天梁'])) {
      patterns.push({ title: '机月同梁格', desc: '命宫三方四正会齐天机、太阴、天同、天梁，处事稳健有条理，适合专业技术、企划、公教或管理幕僚。' });
    }
    if (hasInScope(['七杀', '破军', '贪狼'])) {
      patterns.push({ title: '杀破狼格局', desc: '七杀、破军、贪狼拱照三方四正，行动力与开创力极强，人生多变动与突破，宜在动中求财、勇于开疆拓土。' });
    }
    if (hasInScope(['天府', '天相'])) {
      patterns.push({ title: '府相朝垣格', desc: '天府、天相分居命宫或三方会照，为人重情义、稳重得体，易得贵人提携与团队支持。' });
    }
    if (hasInScope(['左辅', '右弼'])) {
      patterns.push({ title: '左右同宫 / 会照', desc: '左辅、右弼入命或会照三方四正，主助缘多、人脉广，关键时刻常有贵人相助。' });
    }
    if (hasInScope(['文昌', '文曲'])) {
      patterns.push({ title: '昌曲会照（文星拱命）', desc: '文昌、文曲会照命宫三方，主才学敏锐、表达力佳，利于文书、研究、艺术或企划表达。' });
    }
    const birthMutagens = new Set(
      allLifeScope.flatMap(p => starObjects(p).map(s => normalizeHua(s.mutagen)).filter(Boolean))
    );
    if (birthMutagens.has('禄') && birthMutagens.has('权') && birthMutagens.has('科')) {
      patterns.push({ title: '三奇加会格', desc: '生年化禄、化权、化科会聚命宫三方四正，主才华、机遇与名望兼备，格局清奇。' });
    }
    if (hasInScope(['禄存', '天马'])) {
      patterns.push({ title: '禄马交驰', desc: '禄存与天马同宫或会照三方，主奔波中生财、越动越旺，利跨地域发展与贸易往来。' });
    }

    // 来因宫独立格 / 非独立格（《紫微斗数速判千金诀》pp.102-104）
    if (chart.laiyinPalace) {
      const lyBase = normalizePalace(chart.laiyinPalace.baseName || chart.laiyinPalace.name);
      const independent = new Set(['命', '财帛', '迁移', '官禄']);
      const laiyinNotes = {
        命: '命有作为，事必躬亲。',
        财帛: '财源靠己开创，必有作为。',
        官禄: '事业靠己打拼，必有作为。',
        迁移: '宜离开出生地赴外地发展方有作为。',
        兄弟: '需靠兄弟手足或同辈合作提携。',
        交友: '需靠朋友、团队与人脉助力。',
        夫妻: '婚后多得配偶助力或因婚成事。',
        子女: '婚后生育子女后渐开运势。',
        疾厄: '劳心劳力，须靠自己辛苦奔波。',
        田宅: '多得家族亲戚或家宅庇荫。',
        福德: '多得祖辈福荫与精神支撑。',
        父母: '需靠父母、长辈或上级领导提携。'
      };
      const isIndep = independent.has(lyBase);
      patterns.push({
        title: `来因宫：${isIndep ? '独立格' : '非独立格'}（落${chart.laiyinPalace.name}）`,
        desc: `${isIndep ? '生年天干落命/财/迁/官四强宫，主白手起家、靠自身闯荡立业。' : '生年天干落余八宫，主需借重他人扶持或家庭人脉助力。'}${laiyinNotes[lyBase] || ''}`
      });
    }

    // 生年三吉与化忌落六阳/六阴宫（《紫微斗数速判千金诀》pp.103-104）
    const sixYang = new Set(['命', '夫妻', '财帛', '迁移', '官禄', '福德']);
    let yangGood = 0;
    let yinGood = 0;
    let jiInYang = null;
    chart.palaces.forEach(p => {
      const pName = normalizePalace(p.baseName || p.name);
      const inYang = sixYang.has(pName);
      starObjects(p).forEach(s => {
        const h = normalizeHua(s.mutagen);
        if (h === '禄' || h === '权' || h === '科') {
          if (inYang) yangGood += 1;
          else yinGood += 1;
        } else if (h === '忌') {
          jiInYang = { inYang, palace: p.name };
        }
      });
    });
    if (yangGood >= 2) {
      patterns.push({ title: '三吉多入六阳宫（贵格倾向）', desc: `生年禄权科有 ${yangGood} 颗落入六阳强宫（命/夫/财/迁/官/福），主名望、权责与社会地位较显。` });
    } else if (yinGood >= 2) {
      patterns.push({ title: '三吉多入六阴宫（富格倾向）', desc: `生年禄权科有 ${yinGood} 颗落入六阴宫（兄/子/疾/友/田/父），主资源积累、实利与富足倾向。` });
    }
    if (jiInYang) {
      patterns.push({
        title: `生年化忌落${jiInYang.inYang ? '六阳宫' : '六阴宫'}（${jiInYang.palace}）`,
        desc: jiInYang.inYang ? '化忌落六阳强宫，处事多竞争压力，宜防人际是非与小人。' : '化忌落六阴宫，重在资源守成，宜防财务耗损或六亲牵绊。'
      });
    }

    if (!patterns.length) {
      patterns.push({
        title: '常规星曜组合',
        desc: '本命三方四正未触发特定古籍大格，建议结合「宫位详解」与「四化飞星」细看主星庙旺与生年四化落点。'
      });
    }
    return patterns;
  }

  function matchesOverlayRule(rule, payload) {
    const when = rule.when || {};
    const stack = payload.stack || [];
    const labels = new Set(stack.map(item => item.label));
    if ((when.stackIncludes || []).some(label => !labels.has(label))) return false;
    if (when.stack && when.stack.all) {
      const ok = need =>
        stack.some(item => item.label === need.label && (!need.palace || normalizePalace(item.palace) === normalizePalace(need.palace)));
      if (!when.stack.all.every(ok)) return false;
    }
    if (when.samePalaceAny?.length) {
      const ok = when.samePalaceAny.some(([labelA, labelB]) => {
        const a = stack.find(item => item.label === labelA);
        const b = stack.find(item => item.label === labelB);
        return Boolean(a && b && a.stemBranch && a.stemBranch === b.stemBranch);
      });
      if (!ok) return false;
    }
    if (when.fourHuaText?.length) {
      const ok = need =>
        (payload.fourHua || []).some(
          layer => layer.layer === need.layer && (layer.items || []).some(text => text.includes(need.text))
        );
      if (!when.fourHuaText.every(ok)) return false;
    }
    return true;
  }

  function explainOverlay(payload) {
    const rules = scopes.filter(scope => scope.scope !== 'natal').flatMap(scope => scope.rules || []);
    return rules.filter(rule => matchesOverlayRule(rule, payload)).map(rule => resultItem(rule, 'overlay'));
  }

  function explain(chart) {
    return [
      { title: '基本资料', body: `${chart.input.name || '未命名'}，阳历 ${chart.solarDate} ${chart.input.time}（${chart.input.timeLabel}）。` },
      { title: '命盘摘要', body: `农历：${chart.lunarDate}；干支：${chart.pillars}；五行局：${chart.bureau}；命主：${chart.lifeMaster}；身主：${chart.bodyMaster}。` }
    ];
  }

  return { data: datasets, explainPalace, explainOverlay, explain, detectChartPatterns, trinePalaces, clampPalaces };
})();
