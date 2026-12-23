/* 紫微斗数深度分析引擎：人生总览、十年大运与当前大运、七大专题生命周期推算、12宫完整叠宫与12项人性化大事雷达。 */
window.ZiweiAnalysis = (() => {
  const PALACE_ORDER = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'];
  const WEALTH_STARS = new Set(['武曲', '天府', '太阴', '禄存', '贪狼', '紫微', '太阳']);
  const CAREER_STARS = new Set(['紫微', '天府', '太阳', '武曲', '廉贞', '天相', '七杀', '破军', '天梁']);
  const CHANGE_STARS = new Set(['七杀', '破军', '贪狼', '天机', '天马']);
  const ROMANCE_STARS = new Set(['贪狼', '廉贞', '天姚', '咸池', '红鸾', '天喜', '文昌', '文曲', '沐浴']);
  const MARRIAGE_STARS = new Set(['红鸾', '天喜', '天同', '太阴', '太阳', '天相', '天府']);
  const BABY_STARS = new Set(['红鸾', '天喜', '天同', '太阳', '太阴', '天相', '天府', '左辅', '右弼']);
  const ACCIDENT_STARS = new Set(['七杀', '擎羊', '陀罗', '火星', '铃星', '天刑', '白虎', '地空', '地劫', '破碎', '飞廉']);
  const NOBLE_STARS = new Set(['天魁', '天钺', '左辅', '右弼', '天官', '天福', '恩光', '天贵']);
  const STUDY_STARS = new Set(['文昌', '文曲', '天魁', '天钺', '天机', '太阳', '天梁']);
  const SHA_STARS = new Set(['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']);
  const NORTH_STARS = new Set(['紫微', '贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '破军']);
  const SOUTH_STARS = new Set(['天府', '天机', '天相', '天梁', '天同', '七杀']);

  const HEALTH_MAP = {
    太阳: '头部、眼目、心血管与血压',
    太阴: '皮肤、眼部、泌尿肾脏与内分泌/妇科',
    天机: '神经系统、睡眠、颈椎与思虑过劳',
    武曲: '呼吸系统、肺部、骨骼与牙齿',
    天同: '泌尿、耳部、肠胃消化与水液代谢',
    廉贞: '血液循环、发炎上火与外伤血光',
    贪狼: '肝胆代谢、肾脏与作息透支',
    巨门: '肠胃消化、口腔咽喉与慢性隐疾',
    文昌: '支气管、声带与呼吸敏感',
    文曲: '神经情绪、睡眠与泌尿'
  };

  const PALACE_LIFE_THEMES = {
    命宫: '自我重塑与人生新周期起点，主动权在自己手中',
    兄弟: '人脉合作、手足互助与现金流周转期',
    夫妻: '感情婚姻、亲密关系与合伙签约重心期',
    子女: '添丁育儿、创意拓展、对外奔波或合伙期',
    财帛: '求财变现、收入突破与财务结构调整期',
    疾厄: '身心调养、幕后深耕与工作环境变动期',
    迁移: '外地发展、出差迁移、开拓视野与社会名望期',
    交友: '团队扩张、人际考验与贵人/小人分水岭',
    官禄: '事业冲刺、职位晋升与专业能力兑现期',
    田宅: '置产买房、家庭安顿与长期资产蓄积期',
    福德: '精神沉淀、享受生活、兴趣变现与福报显现期',
    父母: '贵人提携、考证学习、文书合约与长辈关怀期'
  };

  const normalizeName = name => {
    const s = String(name || '').replace(/-身宫/g, '').replace(/宫/g, '');
    if (s === '命') return '命宫';
    if (s === '仆役' || s === '奴仆') return '交友';
    if (s === '事业') return '官禄';
    return s;
  };

  const normalizeHua = h => ({ 祿: '禄', 權: '权' }[h] || h || '');
  const pad2 = n => String(n).padStart(2, '0');

  function getPalaceByBranch(chart, branch) {
    return chart.palaces.find(p => p.branch === branch) || null;
  }

  function getPalaceByName(chart, name) {
    const target = normalizeName(name);
    return chart.palaces.find(p => normalizeName(p.baseName || p.name) === target) || null;
  }

  function oppositeBranch(branch) {
    const idx = ZiweiDict.branches.indexOf(branch);
    return idx >= 0 ? ZiweiDict.branches[(idx + 6) % 12] : '';
  }

  function isClash(branchA, branchB) {
    if (!branchA || !branchB) return false;
    return oppositeBranch(branchA) === branchB;
  }

  function starNames(palace) {
    return new Set((palace?.stars || []).map(s => s.name));
  }

  function hasAnyStar(palace, set) {
    return (palace?.stars || []).filter(s => set.has(s.name)).map(s => s.name);
  }

  function majorStarList(palace) {
    return (palace?.stars || []).filter(s => s.type === 'major');
  }

  function stemMutagens(chart, stem) {
    const list = ZiweiDict.transformations[stem] || [];
    return list
      .map(text => {
        const m = /^(.*?)化(禄|祿|权|權|科|忌)$/.exec(text);
        if (!m) return null;
        const star = m[1];
        const hua = normalizeHua(m[2]);
        const palace = chart.palaces.find(p => p.stars.some(s => s.name === star)) || null;
        const clashPalace = palace ? getPalaceByBranch(chart, oppositeBranch(palace.branch)) : null;
        return { star, hua, palace, clashPalace };
      })
      .filter(Boolean);
  }

  function selfMutagens(palace) {
    const list = ZiweiDict.transformations[palace.stem] || [];
    return list
      .map(text => {
        const m = /^(.*?)化(禄|祿|权|權|科|忌)$/.exec(text);
        if (!m) return null;
        const star = m[1];
        const hua = normalizeHua(m[2]);
        return palace.stars.some(s => s.name === star) ? { star, hua } : null;
      })
      .filter(Boolean);
  }

  function buildLayerMap(chart, scope) {
    const anchorBranch =
      scope?.earthlyBranch ||
      (Number.isInteger(scope?.index) ? chart.rawPalaces[scope.index]?.earthlyBranch : '') ||
      '';
    const anchorIdx = ZiweiDict.branches.indexOf(anchorBranch);
    const byName = {};
    const byBranch = {};
    if (anchorIdx >= 0) {
      PALACE_ORDER.forEach((pName, offset) => {
        const b = ZiweiDict.branches[(anchorIdx - offset + 12) % 12];
        const natalPalace = getPalaceByBranch(chart, b);
        byName[pName] = natalPalace;
        byBranch[b] = pName;
      });
    }
    const stem = scope?.heavenlyStem || (anchorBranch ? getPalaceByBranch(chart, anchorBranch)?.stem : '') || '';
    const mutagens = stemMutagens(chart, stem);
    return { anchorBranch, stem, byName, byBranch, mutagens };
  }

  function scorePalaceQuality(chart, palace) {
    if (!palace) return 0;
    let score = 0;
    const majors = majorStarList(palace);
    const rankScore = { 庙: 2.5, 旺: 2, 得: 1, 利: 0.5, 平: 0, 不: -1, 陷: -1.8 };
    majors.forEach(s => {
      score += rankScore[s.brightness] ?? 0;
      if (s.mutagen === '禄') score += 2.5;
      if (s.mutagen === '权') score += 2;
      if (s.mutagen === '科') score += 1.5;
      if (s.mutagen === '忌') score -= 2;
    });
    const softs = (palace.stars || []).filter(s => s.type === 'soft');
    const toughs = (palace.stars || []).filter(s => s.type === 'tough');
    score += softs.length * 0.8;
    score -= toughs.length * 1.1;
    return Math.round(score * 10) / 10;
  }

  function getCachedHoroscope(chart, dateStr, hourIndex = 0) {
    if (!chart._hCache) chart._hCache = new Map();
    const key = `${dateStr}#${hourIndex}`;
    if (!chart._hCache.has(key)) {
      chart._hCache.set(key, chart.getHoroscope(dateStr, hourIndex));
    }
    return chart._hCache.get(key);
  }

  /* =========================================================
   * 1. 人生总览 + 十年大运 & 当前大运
   * ========================================================= */
  function analyzeLifeOverview(chart) {
    const nowYear = new Date().getFullYear();
    const birthYear = Number(chart.solarDate.slice(0, 4));
    const currentAge = nowYear - birthYear + 1;

    const life = getPalaceByName(chart, '命宫');
    const body = chart.palaces.find(p => p.isBodyPalace) || life;
    const migrate = getPalaceByName(chart, '迁移');
    const career = getPalaceByName(chart, '官禄');
    const wealth = getPalaceByName(chart, '财帛');
    const house = getPalaceByName(chart, '田宅');
    const brother = getPalaceByName(chart, '兄弟');
    const spouse = getPalaceByName(chart, '夫妻');
    const health = getPalaceByName(chart, '疾厄');
    const fortune = getPalaceByName(chart, '福德');

    const lifeMajors = majorStarList(life);
    const migMajors = majorStarList(migrate);
    const effectiveLifeStars = lifeMajors.length ? lifeMajors : migMajors;
    const lifeStarDesc = effectiveLifeStars
      .map(s => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.mutagen ? `化${s.mutagen}` : ''}`)
      .join('、');

    const personalityText = lifeMajors.length
      ? `命宫坐「${lifeStarDesc}」，${body && body !== life ? `身宫落「${body.baseName}（${body.stemBranch}）」，中年后人生重心会明显转向${body.baseName}领域。` : '命身同宫，自我意识鲜明、行动力与执着度一贯。'}迁移宫主外在际遇与第一印象，见${migMajors.length ? migMajors.map(s => s.name).join('、') : '空宫借命'}。`
      : `命宫无正星（借对宫迁移「${lifeStarDesc || '辅曜'}」参看），性格适应力强、受环境与贵人影响大；身宫落「${body?.baseName || '命宫'}」，宜借平台与团队放大个人优势。`;

    const patterns = ZiweiDesc.detectChartPatterns(chart);

    // 事业与财富体质
    const careerStars = majorStarList(career).map(s => s.name);
    const wealthStars = [...majorStarList(wealth), ...majorStarList(house)].map(s => s.name);
    const hasKillBreakWolf = ['七杀', '破军', '贪狼'].some(n => [...careerStars, ...effectiveLifeStars.map(s => s.name)].includes(n));
    const hasJiYue = ['天机', '太阴', '天同', '天梁'].filter(n => [...careerStars, ...effectiveLifeStars.map(s => s.name)].includes(n)).length >= 2;
    const careerStyle = hasKillBreakWolf
      ? '具备开创、突破与业务/创业特质，适合在变化与竞争中脱颖而出'
      : hasJiYue
      ? '思维细腻条理强，适合专业技术、企划研发、管理幕僚或大平台稳步晋升'
      : '兼具统筹与实务执行力，适合稳扎稳打积累专业壁垒与管理权责';

    const houseSelf = selfMutagens(house);
    const wealthSelf = selfMutagens(wealth);
    const houseScore = scorePalaceQuality(chart, house) + scorePalaceQuality(chart, brother) * 0.5;
    const wealthSummary = `财帛与田宅主星见「${wealthStars.join('、') || '借对宫'}」。${houseScore >= 2 ? '田宅/兄弟财库根基扎实，利于长期储蓄与置产。' : '财库重在后天规划，建议做好固定资产配置。'}${wealthSelf.some(x => x.hua === '忌' || x.hua === '禄') ? '财帛宫带自化，现金流进出较快，建议设置强制储蓄或购置保值资产。' : ''}${houseSelf.some(x => x.hua === '忌') ? '田宅自化忌，居家易变动或装修开销多。' : ''}`;

    // 感情与婚姻
    const spMajors = majorStarList(spouse);
    const spSha = hasAnyStar(spouse, SHA_STARS);
    const spHua = (spouse?.stars || []).filter(s => s.mutagen).map(s => `${s.name}化${s.mutagen}`);
    const loveSummary = `夫妻宫见「${spMajors.map(s => s.name).join('、') || '空宫借官禄'}」${spHua.length ? `（${spHua.join('、')}）` : ''}。${spSha.length ? `宫内见煞曜（${spSha.join('、')}），感情重沟通与磨合，晚婚或年龄/背景有差异反而更稳。` : '夫妻宫星曜相对平和，注重精神契合与共同成长。'}`;

    // 健康提醒
    const birthJi = stemMutagens(chart, chart.yearStem).find(m => m.hua === '忌');
    const healthParts = [];
    if (birthJi && HEALTH_MAP[birthJi.star]) {
      healthParts.push(`生年${birthJi.star}化忌：留意${HEALTH_MAP[birthJi.star]}`);
    }
    const healthMajors = majorStarList(health);
    healthMajors.forEach(s => {
      if (HEALTH_MAP[s.name] && (!birthJi || birthJi.star !== s.name)) {
        healthParts.push(`疾厄见${s.name}：留意${HEALTH_MAP[s.name]}`);
      }
    });
    const healthSummary = `${healthParts.length ? healthParts.slice(0, 2).join('；') + '。' : '疾厄宫整体平和，注意规律作息与情绪疏导。'}（注：以上为传统斗数象义养生提醒，不可替代现代医学诊断。）`;

    // 全部十年大运时间轴
    const decades = chart.palaces
      .map(p => {
        const [startAge, endAge] = p.decadalRange;
        const startYear = birthYear + startAge - 1;
        const endYear = birthYear + endAge - 1;
        const isCurrent = currentAge >= startAge && currentAge <= endAge;
        const dMutagens = stemMutagens(chart, p.stem);
        const lu = dMutagens.find(m => m.hua === '禄');
        const quan = dMutagens.find(m => m.hua === '权');
        const ke = dMutagens.find(m => m.hua === '科');
        const ji = dMutagens.find(m => m.hua === '忌');

        let score = 3 + scorePalaceQuality(chart, p) * 0.35;
        const myPalaces = new Set(['命宫', '财帛', '官禄', '田宅', '兄弟', '福德']);
        if (lu?.palace && myPalaces.has(normalizeName(lu.palace.baseName))) score += 0.8;
        if (quan?.palace && myPalaces.has(normalizeName(quan.palace.baseName))) score += 0.5;
        if (ji?.clashPalace && ['命宫', '财帛', '官禄', '田宅'].includes(normalizeName(ji.clashPalace.baseName))) score -= 0.9;
        const stars = Math.max(1, Math.min(5, Math.round(score)));

        const majors = majorStarList(p);
        const hasNorth = majors.some(s => NORTH_STARS.has(s.name));
        const hasSouth = majors.some(s => SOUTH_STARS.has(s.name));
        const rhythm =
          hasNorth && !hasSouth
            ? '北斗主前 5 年见效较快'
            : hasSouth && !hasNorth
            ? '南斗主后 5 年厚积薄发'
            : '前后 5 年循序推进';

        return {
          palace: p,
          startAge,
          endAge,
          startYear,
          endYear,
          isCurrent,
          stars,
          theme: PALACE_LIFE_THEMES[normalizeName(p.baseName)] || '阶段性运势推进',
          rhythm,
          mutagens: { lu, quan, ke, ji }
        };
      })
      .sort((a, b) => a.startAge - b.startAge);

    const currentDecade = decades.find(d => d.isCurrent) || decades[0];
    const bestDecades = [...decades]
      .filter(d => d.startAge >= 18 && d.startAge <= 70)
      .sort((a, b) => b.stars - a.stars)
      .slice(0, 2);

    return {
      nowYear,
      currentAge,
      sections: [
        { title: '性格天赋与人生底色', text: personalityText },
        { title: '事业方向与财富体质', text: `${careerStyle}。${wealthSummary}` },
        { title: '感情婚姻与人际模式', text: loveSummary },
        { title: '体质保养与健康提示', text: healthSummary }
      ],
      patterns,
      decades,
      currentDecade,
      bestDecades
    };
  }

  /* =========================================================
   * 2. 年度完整 12 宫叠宫 + 12 项人性化大事雷达 + 流月/日/时
   * ========================================================= */
  function analyzeYearFull(chart, year, month = 6, day = 15, hourIndex = 0, explicitMonth = false) {
    const birthYear = Number(chart.solarDate.slice(0, 4));
    const virtualAge = year - birthYear + 1;
    const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
    const h = getCachedHoroscope(chart, dateStr, hourIndex);

    const decMap = buildLayerMap(chart, h.decadal);
    const yrMap = buildLayerMap(chart, h.yearly);
    const moMap = buildLayerMap(chart, h.monthly);
    const dayMap = buildLayerMap(chart, h.daily);
    const hrMap = buildLayerMap(chart, h.hourly);
    const ageBranch = h.age?.earthlyBranch || (Number.isInteger(h.age?.index) ? chart.rawPalaces[h.age.index]?.earthlyBranch : '');

    const isFanYin = isClash(yrMap.anchorBranch, ageBranch);
    const isFuYin = Boolean(yrMap.anchorBranch && ageBranch && yrMap.anchorBranch === ageBranch);

    // 辅助：查找某本命宫位被大限/流年四化飞入或冲破的情况
    function mutagenHits(natalPalace) {
      if (!natalPalace) return { inGood: [], inJi: [], clashJi: [] };
      const inGood = [];
      const inJi = [];
      const clashJi = [];
      const checkLayer = (label, list) => {
        list.forEach(m => {
          if (m.palace?.branch === natalPalace.branch) {
            if (m.hua === '忌') inJi.push(`${label}${m.star}化忌入`);
            else inGood.push(`${label}${m.star}化${m.hua}入`);
          }
          if (m.hua === '忌' && m.clashPalace?.branch === natalPalace.branch) {
            clashJi.push(`${label}${m.star}化忌冲`);
          }
        });
      };
      checkLayer('大限', decMap.mutagens);
      checkLayer('流年', yrMap.mutagens);
      if (explicitMonth) checkLayer('流月', moMap.mutagens);
      return { inGood, inJi, clashJi };
    }

    // 生成 12 宫完整叠宫矩阵（以流年命宫→流年父母排列）
    const overlay12 = PALACE_ORDER.map(yrName => {
      const natal = yrMap.byName[yrName];
      const decName = natal ? decMap.byBranch[natal.branch] || '' : '';
      const moName = natal && explicitMonth ? moMap.byBranch[natal.branch] || '' : '';
      const natalName = natal ? normalizeName(natal.baseName) : '';
      const hits = mutagenHits(natal);
      const majors = majorStarList(natal).map(s => `${s.name}${s.brightness || ''}`);
      const selfHua = natal ? selfMutagens(natal).map(x => `${x.star}自化${x.hua}`) : [];

      const notes = [];
      if (hits.inGood.length) notes.push(`吉化引动（${hits.inGood.join('、')}）`);
      if (hits.inJi.length) notes.push(`化忌坐守（${hits.inJi.join('、')}，宜务实防执着）`);
      if (hits.clashJi.length) notes.push(`化忌对冲（${hits.clashJi.join('、')}，波动或变动明显）`);
      if (yrName === natalName) notes.push('流年与本命同宫重叠，本宫议题放大');
      if (decName && yrName === decName) notes.push('流年与大限同宫共振');
      if (!notes.length) notes.push(`平稳推进，结合本命「${natalName}」底色参看`);

      return {
        yrName,
        decName,
        moName,
        natalName,
        natal,
        stemBranch: natal?.stemBranch || '',
        majors,
        selfHua,
        hits,
        summary: notes.join('；')
      };
    });

    // 构建 12 项人性化人生大事雷达
    const byYr = name => overlay12.find(x => x.yrName === name);
    const makeEvent = (id, icon, name, score, reasons, fallback) => {
      const level = score >= 3 ? 'high' : score >= 1.5 ? 'medium' : 'low';
      const badge = level === 'high' ? '明显引动' : level === 'medium' ? '值得留意' : '整体平稳';
      return {
        id,
        icon,
        name,
        level,
        badge,
        score,
        summary: reasons.length ? reasons.join('；') + '。' : fallback
      };
    };

    const events = [];

    // 1. 换工 / 变动职场
    {
      const guan = byYr('官禄');
      const qian = byYr('迁移');
      let s = 0;
      const r = [];
      if (guan?.hits.clashJi.length) { s += 2.5; r.push(`流年官禄受${guan.hits.clashJi.join('、')}，工作易生变动或萌生离职换跑道念头`); }
      if (guan?.natalName === '迁移' || guan?.decName === '迁移') { s += 2; r.push(`流年官禄叠${guan.natalName === '迁移' ? '本命' : '大限'}迁移，利外派、跳槽或跨区域发展`); }
      const chg = hasAnyStar(guan?.natal, CHANGE_STARS);
      if (chg.length) { s += 1.5; r.push(`流官见变动星（${chg.join('、')}），职场节奏加快或岗位调整`); }
      if (guan?.selfHua.length) { s += 1; r.push(`流官带自化（${guan.selfHua.join('、')}），内部易有计划变动`); }
      events.push(makeEvent('job-change', '🔄', '换工 / 职场变动', s, r, '今年工作环境相对稳定，适合深耕现有岗位。'));
    }

    // 2. 升职 / 掌权突破
    {
      const guan = byYr('官禄');
      const ming = byYr('命宫');
      let s = 0;
      const r = [];
      const quanKe = [...(guan?.hits.inGood || []), ...(ming?.hits.inGood || [])].filter(t => t.includes('权') || t.includes('科'));
      if (quanKe.length) { s += 2.8; r.push(`流命/流官得权科加持（${quanKe.join('、')}），掌权晋升或考评出众机会大`); }
      const noble = hasAnyStar(guan?.natal, NOBLE_STARS);
      if (noble.length) { s += 1.2; r.push(`流年官禄会贵人星（${noble.join('、')}），易得上司赏识提拔`); }
      const cStars = hasAnyStar(guan?.natal, CAREER_STARS);
      if (cStars.length && !guan?.hits.clashJi.length) { s += 1; r.push(`流官坐${cStars.slice(0, 2).join('、')}且无忌冲，利于争取核心项目与职级`); }
      events.push(makeEvent('promotion', '📈', '升职 / 掌权名望', s, r, '事业以稳步积累功劳为主，主动展示成果可为后续晋升铺路。'));
    }

    // 3. 加薪 / 财运机遇
    {
      const cai = byYr('财帛');
      const xiong = byYr('兄弟');
      const fu = byYr('福德');
      let s = 0;
      const r = [];
      const luHits = [...(cai?.hits.inGood || []), ...(xiong?.hits.inGood || []), ...(fu?.hits.inGood || [])].filter(t => t.includes('禄'));
      if (luHits.length) { s += 3; r.push(`财库三线逢禄星引动（${luHits.join('、')}），正偏财或加薪奖金机会显著`); }
      if (cai?.natalName === '财帛' || cai?.decName === '财帛' || cai?.natalName === '田宅') { s += 1.5; r.push(`流年财帛叠「本命${cai.natalName}」，今年财务议题突出`); }
      const wStars = hasAnyStar(cai?.natal, WEALTH_STARS);
      if (wStars.length) { s += 1; r.push(`流财见财星（${wStars.slice(0, 2).join('、')}），有利提升收益或副业变现`); }
      if (cai?.hits.clashJi.length) { s -= 1; r.push(`但流财逢${cai.hits.clashJi.join('、')}，赚得多也须防花销大或意外支出`); }
      events.push(makeEvent('salary', '💰', '加薪 / 财运进账', Math.max(0, s), r, '财运走势平稳，按部就班守住正财现金流即可。'));
    }

    // 4. 买屋子 / 置产搬家
    {
      const tian = byYr('田宅');
      const zi = byYr('子女');
      let s = 0;
      const r = [];
      if (tian?.hits.inGood.length) { s += 2.8; r.push(`流年田宅逢吉化（${tian.hits.inGood.join('、')}），极利看房买屋、置产投资或改善居家`); }
      if (tian?.natalName === '财帛' || tian?.decName === '财帛' || tian?.natalName === '田宅') { s += 1.5; r.push(`流田叠本命「${tian.natalName}」，资金与房产产生直接连结`); }
      if (tian?.hits.clashJi.length || zi?.hits.inJi.length) { s += 1.5; r.push(`子田线受四化引动，易有搬家、租房变动、装潢修缮或房产交易`); }
      if (hasAnyStar(tian?.natal, new Set(['天府', '武曲', '太阴', '禄存'])).length) { s += 1; r.push('流田见库星/财星，利于挑选保值房产'); }
      events.push(makeEvent('house', '🏠', '买屋子 / 置产搬家', s, r, '今年居家环境平稳，若无刚需可从容观望房市。'));
    }

    // 5. 结婚 / 正缘定情
    {
      const fuqi = byYr('夫妻');
      const ming = byYr('命宫');
      let s = 0;
      const r = [];
      const hongLuan = [...hasAnyStar(fuqi?.natal, new Set(['红鸾', '天喜'])), ...hasAnyStar(ming?.natal, new Set(['红鸾', '天喜']))];
      if (hongLuan.length) { s += 2.5; r.push(`流命/流夫见「${[...new Set(hongLuan)].join('、')}」喜星，红鸾星动、婚恋喜庆气氛浓`); }
      if (fuqi?.hits.inGood.length) { s += 2; r.push(`流年夫妻得吉化（${fuqi.hits.inGood.join('、')}），单身易遇正缘，有伴者利谈婚论嫁`); }
      if (fuqi?.natalName === '命宫' || ming?.natalName === '夫妻' || fuqi?.decName === '夫妻') { s += 1.5; r.push('流年与本命/大限夫妻宫叠合，感情关系步入关键决策期'); }
      if (fuqi?.hits.clashJi.length) { s -= 0.5; r.push(`另见${fuqi.hits.clashJi.join('、')}，感情需防意见摩擦，多包容沟通`); }
      events.push(makeEvent('marriage', '💍', '结婚 / 脱单正缘', Math.max(0, s), r, '感情节奏平顺，重在日常经营与彼此信任。'));
    }

    // 6. 生孩子 / 添丁孕育
    {
      const zi = byYr('子女');
      let s = 0;
      const r = [];
      const bStars = hasAnyStar(zi?.natal, BABY_STARS);
      if (hasAnyStar(zi?.natal, new Set(['红鸾', '天喜'])).length) { s += 2.5; r.push('流年子女宫见红鸾/天喜，添丁孕育或家有喜事讯号强'); }
      if (zi?.hits.inGood.length) { s += 2; r.push(`流年子女逢吉化（${zi.hits.inGood.join('、')}），利于备孕、生育或子女学业佳音`); }
      if (zi?.natalName === '子女' || zi?.decName === '子女' || zi?.natalName === '田宅') { s += 1.2; r.push(`流年子女叠本命「${zi.natalName}」，亲子与家庭成员互动密切`); }
      if (bStars.length >= 2 && s < 2) { s += 1; r.push(`流子吉星汇聚（${bStars.slice(0, 3).join('、')}），亲子缘佳`); }
      events.push(makeEvent('baby', '👶', '生孩子 / 添丁亲子', s, r, '子女宫气场平和，按家庭自然节奏规划即可。'));
    }

    // 7. 桃花 / 防外遇纠葛
    {
      const fuqi = byYr('夫妻');
      const zi = byYr('子女');
      const you = byYr('交友');
      let s = 0;
      const r = [];
      const rom = [...hasAnyStar(fuqi?.natal, ROMANCE_STARS), ...hasAnyStar(zi?.natal, ROMANCE_STARS)];
      if (rom.length >= 2) { s += 1.8; r.push(`流年夫/子宫桃花星旺（${[...new Set(rom)].slice(0, 3).join('、')}），异性缘与社交应酬大增`); }
      if (fuqi?.hits.inJi.length || fuqi?.hits.clashJi.length) { s += 1.8; r.push(`流年夫妻受化忌干扰（${[...fuqi.hits.inJi, ...fuqi.hits.clashJi].join('、')}），已婚者须守好边界、防第三者或猜忌冷战`); }
      if (you?.hits.inGood.length && rom.length) { s += 1; r.push('交友圈桃花机会多，须分清正当人脉与暧昧关系'); }
      events.push(makeEvent('affair', '🔥', '桃花 / 防外遇纠葛', s, r, '今年情感边界清晰，不易卷入复杂桃花是非。'));
    }

    // 8. 交通 / 车祸与意外警示
    {
      const qian = byYr('迁移');
      const ji = byYr('疾厄');
      let s = 0;
      const r = [];
      if (isFanYin) { s += 2.2; r.push(`流年(${yrMap.anchorBranch})与小限(${ageBranch})形成「反吟六冲」，外出交通与突发状况务必加倍谨慎`); }
      const qClash = [...(qian?.hits.inJi || []), ...(qian?.hits.clashJi || [])];
      if (qClash.length) { s += 2; r.push(`流年迁移见化忌冲克（${qClash.join('、')}），开车骑行切忌抢快与疲劳驾驶`); }
      const accStars = hasAnyStar(qian?.natal, ACCIDENT_STARS);
      if (accStars.length >= 2) { s += 1.5; r.push(`流迁煞星较多（${accStars.slice(0, 3).join('、')}），外出旅游或运动宜防磕碰外伤`); }
      if (ji?.hits.clashJi.length) { s += 1; r.push(`流疾受${ji.hits.clashJi.join('、')}，注意突发急症或筋骨防护`); }
      events.push(makeEvent('accident', '🚗', '交通 / 车祸与意外提醒', s, r, '今年出行运势总体平顺，保持常规交通安全意识即可。'));
    }

    // 9. 健康 / 身心保养
    {
      const ji = byYr('疾厄');
      const fu = byYr('福德');
      let s = 0;
      const r = [];
      if (isFuYin) { s += 2; r.push('流年与小限「同途伏吟」，今年适合安排全面体检与慢病调理'); }
      const jHits = [...(ji?.hits.inJi || []), ...(ji?.hits.clashJi || []), ...(fu?.hits.inJi || [])];
      if (jHits.length) { s += 2; r.push(`流疾/流福见化忌（${jHits.join('、')}），防过劳、熬夜与情绪内耗`); }
      const yrJi = yrMap.mutagens.find(m => m.hua === '忌');
      if (yrJi && HEALTH_MAP[yrJi.star]) { s += 0.8; r.push(`流年${yrJi.star}化忌：重点保养${HEALTH_MAP[yrJi.star]}`); }
      events.push(makeEvent('health', '🩺', '健康 / 身心保养', s, r, '健康气场稳定，维持规律作息与适度运动即可。'));
    }

    // 10. 贵人 / 防小人口舌
    {
      const you = byYr('交友');
      const fumu = byYr('父母');
      let s = 0;
      const r = [];
      const nobles = [...hasAnyStar(you?.natal, NOBLE_STARS), ...hasAnyStar(fumu?.natal, NOBLE_STARS)];
      if (nobles.length || you?.hits.inGood.length || fumu?.hits.inGood.length) {
        s += 1.8;
        r.push(`流友/流父得贵人星或吉化助力，遇到难题宜主动请教前辈与朋友`);
      }
      if (you?.hits.inJi.length || you?.hits.clashJi.length) {
        s += 1.6;
        r.push(`流年交友逢忌（${[...you.hits.inJi, ...you.hits.clashJi].join('、')}），借贷担保须谨慎，防人际误会与小人背后议论`);
      }
      events.push(makeEvent('people', '🤝', '贵人助力 / 防小人', s, r, '人际往来平和，以诚待人即可稳步拓展圈子。'));
    }

    // 11. 考试 / 学习考证
    {
      const fumu = byYr('父母');
      const guan = byYr('官禄');
      let s = 0;
      const r = [];
      const sStars = [...hasAnyStar(fumu?.natal, STUDY_STARS), ...hasAnyStar(guan?.natal, STUDY_STARS)];
      const keHits = [...(fumu?.hits.inGood || []), ...(guan?.hits.inGood || [])].filter(t => t.includes('科') || t.includes('禄'));
      if (keHits.length) { s += 2.5; r.push(`文书/官禄逢科禄引动（${keHits.join('、')}），极利考证、升学、评审或专业进修`); }
      else if (sStars.length >= 2) { s += 1.5; r.push(`流父/流官见文星（${[...new Set(sStars)].slice(0, 3).join('、')}），学习吸收效率佳`); }
      if (fumu?.hits.inJi.length) { s -= 0.5; r.push('流父逢忌，临考前须防粗心大意或文书漏填'); }
      events.push(makeEvent('study', '📚', '考试 / 进修考证', Math.max(0, s), r, '学习运势平稳，按计划复习即可稳步拿分。'));
    }

    // 12. 破财 / 合同官非守成
    {
      const xiong = byYr('兄弟');
      const fumu = byYr('父母');
      const cai = byYr('财帛');
      let s = 0;
      const r = [];
      if (xiong?.hits.clashJi.length || cai?.hits.clashJi.length) {
        s += 2.2;
        r.push(`现金库（流兄/流财）受化忌冲击，切忌高杠杆投机、盲目跟风或替人作保`);
      }
      if (fumu?.hits.inJi.length || fumu?.hits.clashJi.length) {
        s += 1.8;
        r.push(`文书宫（流年父母）见忌冲，签署租约、商业合同、税费条款务必逐字核对防纠纷`);
      }
      const kongJie = [...hasAnyStar(cai?.natal, new Set(['地空', '地劫', '大耗'])), ...hasAnyStar(xiong?.natal, new Set(['地空', '地劫', '大耗']))];
      if (kongJie.length) {
        s += 1.2;
        r.push(`财兄见耗星（${[...new Set(kongJie)].join('、')}），宜预留应急储备金`);
      }
      events.push(makeEvent('risk', '🛡️', '防破财 / 合同官非', s, r, '今年财务与文书风险较低，保持理性消费与规范签约即可。'));
    }

    // 12 个流月概览（用于月运快速点击切换）
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const mh = getCachedHoroscope(chart, `${year}-${pad2(m)}-15`, 0);
      const mMap = buildLayerMap(chart, mh.monthly);
      const mMing = mMap.byName['命宫'];
      const mLu = mMap.mutagens.find(x => x.hua === '禄');
      const mJi = mMap.mutagens.find(x => x.hua === '忌');
      const mScore = scorePalaceQuality(chart, mMing);
      months.push({
        month: m,
        stemBranch: `${mMap.stem}${mMap.anchorBranch}`,
        natalName: mMing ? normalizeName(mMing.baseName) : '',
        yrName: mMing ? yrMap.byBranch[mMing.branch] || '' : '',
        luTo: mLu?.palace ? normalizeName(mLu.palace.baseName) : '',
        jiTo: mJi?.palace ? normalizeName(mJi.palace.baseName) : '',
        mood: mScore >= 2 ? '旺' : mScore <= -1.5 ? '谨' : '平'
      });
    }

    return {
      year,
      month,
      day,
      hourIndex,
      explicitMonth,
      virtualAge,
      isFanYin,
      isFuYin,
      ageBranch,
      layers: { decMap, yrMap, moMap, dayMap, hrMap },
      overlay12,
      events,
      months
    };
  }

  /* =========================================================
   * 3. 七大专题查询（财富、房地产、情人、老婆/伴侣、孩子、事业、健康）
   * ========================================================= */
  const TOPIC_META = {
    wealth: { icon: '💰', label: '财富', question: '我几岁开始有财富？适合正财还是偏财？' },
    realestate: { icon: '🏠', label: '房地产', question: '适合买房置产吗？几岁最利买屋？' },
    lover: { icon: '💕', label: '情人 / 桃花', question: '桃花运如何？哪几年最易恋爱或需防纠葛？' },
    spouse: { icon: '💍', label: '老婆 / 伴侣', question: '另一半什么特质？几岁最容易结婚？' },
    children: { icon: '👶', label: '孩子', question: '子女缘如何？几岁最利生孩子/添丁？' },
    career: { icon: '🚀', label: '事业', question: '适合打工还是创业？几岁事业起飞？' },
    health: { icon: '🩺', label: '健康', question: '先天体质如何？哪几年需重点保养体检？' }
  };

  function analyzeTopic(chart, topicKey) {
    const meta = TOPIC_META[topicKey] || TOPIC_META.wealth;
    const birthYear = Number(chart.solarDate.slice(0, 4));
    const nowYear = new Date().getFullYear();
    const overview = analyzeLifeOverview(chart);

    const life = getPalaceByName(chart, '命宫');
    const wealth = getPalaceByName(chart, '财帛');
    const house = getPalaceByName(chart, '田宅');
    const brother = getPalaceByName(chart, '兄弟');
    const spouse = getPalaceByName(chart, '夫妻');
    const children = getPalaceByName(chart, '子女');
    const career = getPalaceByName(chart, '官禄');
    const health = getPalaceByName(chart, '疾厄');
    const fortune = getPalaceByName(chart, '福德');
    const friends = getPalaceByName(chart, '交友');
    const migrate = getPalaceByName(chart, '迁移');

    // 1) 评估全部大运与专题匹配度
    const decadeHighlights = overview.decades
      .filter(d => d.startAge >= 12 && d.startAge <= 78)
      .map(d => {
        const decMap = buildLayerMap(chart, { earthlyBranch: d.palace.branch, heavenlyStem: d.palace.stem });
        let score = 0;
        const reasons = [];
        const addMutagenScore = (targetPalaces, goodWeight, jiWeight, label) => {
          decMap.mutagens.forEach(m => {
            const pName = m.palace ? normalizeName(m.palace.baseName) : '';
            const cName = m.clashPalace ? normalizeName(m.clashPalace.baseName) : '';
            if (targetPalaces.includes(pName)) {
              if (m.hua === '禄' || m.hua === '权' || m.hua === '科') {
                score += goodWeight;
                reasons.push(`大限${m.star}化${m.hua}入${pName}`);
              } else if (m.hua === '忌') {
                score += jiWeight;
                reasons.push(`大限${m.star}化忌入${pName}`);
              }
            }
            if (m.hua === '忌' && targetPalaces.includes(cName)) {
              score -= Math.abs(jiWeight);
              reasons.push(`大限忌冲${cName}(${label})`);
            }
          });
        };

        if (topicKey === 'wealth') {
          const dCai = decMap.byName['财帛'];
          const dTian = decMap.byName['田宅'];
          score += scorePalaceQuality(chart, dCai) * 0.6 + scorePalaceQuality(chart, dTian) * 0.4;
          if (['财帛', '田宅', '兄弟', '官禄'].includes(normalizeName(d.palace.baseName))) {
            score += 2;
            reasons.push(`大限走本命${d.palace.baseName}`);
          }
          addMutagenScore(['财帛', '田宅', '兄弟', '命宫'], 2.2, -0.5, '财库');
        } else if (topicKey === 'realestate') {
          const dTian = decMap.byName['田宅'];
          score += scorePalaceQuality(chart, dTian) * 0.9;
          if (normalizeName(d.palace.baseName) === '田宅' || normalizeName(d.palace.baseName) === '财帛') {
            score += 2.5;
            reasons.push(`大限步入本命${d.palace.baseName}`);
          }
          addMutagenScore(['田宅', '财帛'], 2.4, -1.2, '房产');
        } else if (topicKey === 'spouse') {
          const dFu = decMap.byName['夫妻'];
          score += scorePalaceQuality(chart, dFu) * 0.7;
          if (['夫妻', '福德', '命宫'].includes(normalizeName(d.palace.baseName))) {
            score += 2;
            reasons.push(`大限走本命${d.palace.baseName}`);
          }
          if (hasAnyStar(dFu, MARRIAGE_STARS).length) {
            score += 1.5;
            reasons.push(`大夫见${hasAnyStar(dFu, MARRIAGE_STARS).slice(0, 2).join('、')}`);
          }
          addMutagenScore(['夫妻', '福德'], 2.2, -1, '婚姻');
        } else if (topicKey === 'lover') {
          const dZi = decMap.byName['子女'];
          const dFu = decMap.byName['夫妻'];
          const rom = [...hasAnyStar(d.palace, ROMANCE_STARS), ...hasAnyStar(dZi, ROMANCE_STARS), ...hasAnyStar(dFu, ROMANCE_STARS)];
          if (rom.length) {
            score += Math.min(3.5, rom.length * 1.1);
            reasons.push(`桃花星动（${[...new Set(rom)].slice(0, 3).join('、')}）`);
          }
          addMutagenScore(['夫妻', '子女', '交友'], 1.8, 0.8, '桃花');
        } else if (topicKey === 'children') {
          const dZi = decMap.byName['子女'];
          score += scorePalaceQuality(chart, dZi) * 0.8;
          if (['子女', '田宅'].includes(normalizeName(d.palace.baseName))) {
            score += 2.2;
            reasons.push(`大限走本命${d.palace.baseName}`);
          }
          if (hasAnyStar(dZi, BABY_STARS).length) {
            score += 1.5;
            reasons.push(`大子见${hasAnyStar(dZi, BABY_STARS).slice(0, 2).join('、')}`);
          }
          addMutagenScore(['子女', '田宅'], 2.2, -1, '子女');
        } else if (topicKey === 'career') {
          const dGuan = decMap.byName['官禄'];
          score += scorePalaceQuality(chart, dGuan) * 0.8 + scorePalaceQuality(chart, d.palace) * 0.4;
          if (['官禄', '迁移', '命宫'].includes(normalizeName(d.palace.baseName))) {
            score += 2;
            reasons.push(`大限走本命${d.palace.baseName}`);
          }
          addMutagenScore(['官禄', '命宫', '迁移'], 2.3, -1, '事业');
        } else if (topicKey === 'health') {
          // 健康专题分数越高 = 越需要注意保养
          const dJi = decMap.byName['疾厄'];
          score += -scorePalaceQuality(chart, dJi) * 0.8;
          if (['疾厄', '福德'].includes(normalizeName(d.palace.baseName))) {
            score += 2;
            reasons.push(`大限走本命${d.palace.baseName}`);
          }
          const sha = hasAnyStar(dJi, SHA_STARS);
          if (sha.length) {
            score += sha.length * 1.1;
            reasons.push(`大疾见煞（${sha.join('、')}）`);
          }
          decMap.mutagens.forEach(m => {
            if (m.hua === '忌' && ['疾厄', '命宫', '福德'].includes(normalizeName(m.palace?.baseName || m.clashPalace?.baseName))) {
              score += 2.2;
              reasons.push(`大限${m.star}化忌引动疾福线`);
            }
          });
        }

        return {
          ...d,
          topicScore: Math.round(score * 10) / 10,
          topicReasons: reasons.slice(0, 3)
        };
      })
      .sort((a, b) => b.topicScore - a.topicScore);

    // 2) 扫描逐年流年（18~65岁，或当前岁数-3~+28）找精准岁数与年份
    const minAge = topicKey === 'spouse' || topicKey === 'children' ? 20 : 18;
    const maxAge = topicKey === 'spouse' ? 46 : topicKey === 'children' ? 45 : 66;
    const scanStartYear = Math.max(birthYear + minAge - 1, Math.min(birthYear + minAge - 1, nowYear - 6));
    const scanEndYear = Math.min(birthYear + maxAge - 1, Math.max(birthYear + maxAge - 1, nowYear + 25));

    const yearCandidates = [];
    for (let y = scanStartYear; y <= scanEndYear; y++) {
      const age = y - birthYear + 1;
      if (age < minAge || age > maxAge) continue;
      const h = getCachedHoroscope(chart, `${y}-06-15`, 0);
      const yrMap = buildLayerMap(chart, h.yearly);
      const decMap = buildLayerMap(chart, h.decadal);
      const ageBranch = h.age?.earthlyBranch || (Number.isInteger(h.age?.index) ? chart.rawPalaces[h.age.index]?.earthlyBranch : '');

      let yScore = 0;
      const yReasons = [];
      const checkYrGood = (palaceNames, weight, tag) => {
        yrMap.mutagens.forEach(m => {
          const pName = m.palace ? normalizeName(m.palace.baseName) : '';
          if (palaceNames.includes(pName) && (m.hua === '禄' || m.hua === '权' || m.hua === '科')) {
            yScore += weight;
            yReasons.push(`流年${m.star}化${m.hua}入本命${pName}`);
          }
          const yrP = m.palace ? yrMap.byBranch[m.palace.branch] : '';
          if (palaceNames.includes(yrP) && (m.hua === '禄' || m.hua === '权')) {
            yScore += weight;
            yReasons.push(`流年${m.star}化${m.hua}入流年${yrP}`);
          }
        });
      };

      if (topicKey === 'wealth') {
        const yrCai = yrMap.byName['财帛'];
        if (['财帛', '田宅', '兄弟'].includes(normalizeName(yrCai?.baseName))) {
          yScore += 1.6;
          yReasons.push(`流财叠本命${yrCai.baseName}`);
        }
        if (hasAnyStar(yrCai, WEALTH_STARS).length) yScore += 1.1;
        checkYrGood(['财帛', '田宅', '兄弟'], 1.8, '财');
      } else if (topicKey === 'realestate') {
        const yrTian = yrMap.byName['田宅'];
        if (['田宅', '财帛'].includes(normalizeName(yrTian?.baseName))) {
          yScore += 2;
          yReasons.push(`流田叠本命${yrTian.baseName}`);
        }
        if (yrTian && decMap.byBranch[yrTian.branch] === '田宅') {
          yScore += 1.5;
          yReasons.push('流田与大田重叠');
        }
        checkYrGood(['田宅'], 2.2, '房');
      } else if (topicKey === 'spouse') {
        const yrFu = yrMap.byName['夫妻'];
        const yrMing = yrMap.byName['命宫'];
        if (hasAnyStar(yrMing, new Set(['红鸾', '天喜'])).length || hasAnyStar(yrFu, new Set(['红鸾', '天喜'])).length) {
          yScore += 2.6;
          yReasons.push('红鸾/天喜照临流命或流夫');
        }
        if (normalizeName(yrMing?.baseName) === '夫妻' || normalizeName(yrFu?.baseName) === '命宫') {
          yScore += 2;
          yReasons.push('流年命夫与本命夫命叠合');
        }
        if (yrFu && decMap.byBranch[yrFu.branch] === '夫妻') {
          yScore += 1.5;
          yReasons.push('流夫叠大限夫妻');
        }
        checkYrGood(['夫妻', '福德'], 1.8, '婚');
      } else if (topicKey === 'lover') {
        const yrFu = yrMap.byName['夫妻'];
        const yrZi = yrMap.byName['子女'];
        const rom = [...hasAnyStar(yrFu, ROMANCE_STARS), ...hasAnyStar(yrZi, ROMANCE_STARS)];
        if (rom.length >= 2) {
          yScore += 2;
          yReasons.push(`夫子桃花旺（${[...new Set(rom)].slice(0, 2).join('、')}）`);
        }
        checkYrGood(['夫妻', '子女', '交友'], 1.6, '缘');
      } else if (topicKey === 'children') {
        const yrZi = yrMap.byName['子女'];
        if (hasAnyStar(yrZi, new Set(['红鸾', '天喜'])).length) {
          yScore += 2.6;
          yReasons.push('红鸾/天喜入流年子女');
        }
        if (normalizeName(yrZi?.baseName) === '子女' || normalizeName(yrZi?.baseName) === '田宅') {
          yScore += 1.8;
          yReasons.push(`流子叠本命${yrZi.baseName}`);
        }
        checkYrGood(['子女', '田宅'], 1.8, '子');
      } else if (topicKey === 'career') {
        const yrGuan = yrMap.byName['官禄'];
        if (normalizeName(yrGuan?.baseName) === '官禄' || normalizeName(yrGuan?.baseName) === '命宫') {
          yScore += 1.6;
          yReasons.push(`流官叠本命${yrGuan.baseName}`);
        }
        if (hasAnyStar(yrGuan, NOBLE_STARS).length) yScore += 1;
        checkYrGood(['官禄', '命宫'], 2, '官');
      } else if (topicKey === 'health') {
        const yrJi = yrMap.byName['疾厄'];
        const yrQian = yrMap.byName['迁移'];
        if (isClash(yrMap.anchorBranch, ageBranch)) {
          yScore += 2.4;
          yReasons.push('流年反吟冲小限（防意外交通）');
        } else if (yrMap.anchorBranch === ageBranch) {
          yScore += 1.8;
          yReasons.push('流年伏吟同小限（宜体检调理）');
        }
        yrMap.mutagens.forEach(m => {
          if (m.hua === '忌') {
            const pN = m.palace ? normalizeName(m.palace.baseName) : '';
            const cN = m.clashPalace ? normalizeName(m.clashPalace.baseName) : '';
            if (['疾厄', '福德', '命宫', '迁移'].includes(pN) || ['疾厄', '命宫'].includes(cN)) {
              yScore += 2;
              yReasons.push(`流年${m.star}化忌引动${pN || cN}`);
            }
          }
        });
        if (hasAnyStar(yrJi, SHA_STARS).length >= 2 || hasAnyStar(yrQian, ACCIDENT_STARS).length >= 2) {
          yScore += 1.2;
          yReasons.push('流疾/流迁煞星汇聚');
        }
      }

      if (yScore >= 2.2) {
        yearCandidates.push({
          year: y,
          age,
          score: Math.round(yScore * 10) / 10,
          isFutureOrNow: y >= nowYear,
          reason: yReasons.slice(0, 2).join('；') || '多宫星曜吉化共振'
        });
      }
    }

    const topYears = yearCandidates
      .sort((a, b) => b.score - a.score || a.year - b.year)
      .slice(0, 8)
      .sort((a, b) => a.year - b.year);

    // 3) 生成人性化专题结论
    const topDecade = decadeHighlights[0];
    let headline = '';
    let natalReport = '';
    let advice = '';

    if (topicKey === 'wealth') {
      const hasPian = ['贪狼', '廉贞', '破军'].some(n => hasAnyStar(wealth, new Set([n])).length || hasAnyStar(fortune, new Set([n])).length);
      headline = topDecade
        ? `财富主力起飞期约在「${topDecade.startAge}–${topDecade.endAge}岁（${topDecade.startYear}~${topDecade.endYear}年）」`
        : '财富属于循序积累型';
      natalReport = `先天财帛宫见「${majorStarList(wealth).map(s => s.name).join('、') || '空宫借福德'}」，田宅大库见「${majorStarList(house).map(s => s.name).join('、') || '空宫借子女'}」，兄弟现金库见「${majorStarList(brother).map(s => s.name).join('、') || '空宫借交友'}」。${hasPian ? '带有偏财与机会财特质（适合在主业之外布局投资或副业）；' : '以稳健正财、专业变现与长期复利为主；'}生年四化与来因宫格局决定了你「越到中晚年越见积累」。`;
      advice = '重点把握下方高分财富年份做升职谈薪、业务冲刺或资产配置；忌冲财库年份则以守成保本为先。';
    } else if (topicKey === 'realestate') {
      headline = topDecade
        ? `最利买房置产大运在「${topDecade.startAge}–${topDecade.endAge}岁（${topDecade.startYear}~${topDecade.endYear}年）」`
        : '置产宜结合流年田宅吉化择机入手';
      natalReport = `田宅宫坐「${majorStarList(house).map(s => s.name).join('、') || '空宫借子女'}」（${house.stemBranch}）。${hasAnyStar(house, new Set(['天府', '武曲', '太阴', '紫微', '禄存'])).length ? '宫内坐库星或富星，先天与不动产缘分较厚，适合长期持有房产抗通胀。' : '田宅重后天自置，宜先蓄积现金流再循序换大屋。'}`;
      advice = '买屋子优先挑「流年田宅叠本命财帛/田宅」或「流年禄权入田宅」的年份看房签约，过程更顺且易买到心仪好房。';
    } else if (topicKey === 'spouse') {
      const lateSigns = hasAnyStar(spouse, SHA_STARS).length > 0 || hasAnyStar(spouse, new Set(['武曲', '天梁', '七杀', '孤辰', '寡宿'])).length > 0;
      headline = `${lateSigns ? '偏向适龄偏晚婚（约 28 岁后更稳）' : '适龄婚缘顺畅'}；高概率结婚大运「${topDecade?.startAge || 25}–${topDecade?.endAge || 34}岁」`;
      natalReport = `夫妻宫坐「${majorStarList(spouse).map(s => s.name).join('、') || '空宫借官禄'}」（${spouse.stemBranch}），福德宫为婚姻精神底座见「${majorStarList(fortune).map(s => s.name).join('、') || '空宫'}」。${lateSigns ? '伴侣多有主见或个性鲜明，晚婚或彼此心智成熟后携手能大幅减少磨合摩擦。' : '伴侣温和重情或对家庭有实质助力，感情互动较融洽。'}`;
      advice = '点击下方「红鸾/天喜」或「流夫吉化」年份，可直接进入该年 12 宫叠宫进一步查看具体流月！';
    } else if (topicKey === 'lover') {
      const romCount = hasAnyStar(life, ROMANCE_STARS).length + hasAnyStar(spouse, ROMANCE_STARS).length + hasAnyStar(children, ROMANCE_STARS).length;
      headline = `${romCount >= 3 ? '先天桃花魅力较旺，人缘与异性吸引强' : '感情偏专一务实，不易泛滥'}；桃花高峰大运「${topDecade?.startAge}–${topDecade?.endAge}岁」`;
      natalReport = `综合命宫、夫妻宫与子女宫（桃花位）及交友宫来看，你在社交场合容易通过${hasAnyStar(career, ROMANCE_STARS).length ? '工作与合作场合' : '朋友介绍或兴趣圈子'}吸引欣赏者。`;
      advice = '单身者可把握桃花旺年积极社交脱单；已婚者在桃花旺且夫妻宫受冲的年份，须主动升温夫妻感情、守好分寸。';
    } else if (topicKey === 'children') {
      headline = topDecade
        ? `最利生孩子/添丁大运在「${topDecade.startAge}–${topDecade.endAge}岁（${topDecade.startYear}~${topDecade.endYear}年）」`
        : '子女缘平稳自然';
      natalReport = `子女宫坐「${majorStarList(children).map(s => s.name).join('、') || '空宫借田宅'}」（${children.stemBranch}）。${hasAnyStar(children, BABY_STARS).length ? '宫内吉星柔和，亲子互动温情、晚辈缘分佳。' : '与子女重在平等尊重沟通，给孩子独立成长空间反而更亲近。'}`;
      advice = '备孕添丁可优先参考下方红鸾天喜入子女或流年禄权照子女的年份。';
    } else if (topicKey === 'career') {
      headline = topDecade
        ? `事业起飞与跃升主力大运在「${topDecade.startAge}–${topDecade.endAge}岁（${topDecade.startYear}~${topDecade.endYear}年）」`
        : '事业呈稳步攀升曲线';
      natalReport = `官禄宫坐「${majorStarList(career).map(s => s.name).join('、') || '空宫借夫妻'}」，迁移宫（社会舞台）见「${majorStarList(migrate).map(s => s.name).join('、') || '空宫'}」。${hasAnyStar(career, new Set(['七杀', '破军', '贪狼', '武曲'])).length ? '适合实业、科技、业务开拓、管理或自主创业。' : '适合专业技术、咨询策划、金融财务、教育或大型平台体系发展。'}`;
      advice = '高分年份宜主动争取管理权责、跳槽升级或拓展核心业务。';
    } else {
      headline = topDecade
        ? `最需注重体检与慢养的大运在「${topDecade.startAge}–${topDecade.endAge}岁（${topDecade.startYear}~${topDecade.endYear}年）」`
        : '整体体质根基良好';
      const birthJi = stemMutagens(chart, chart.yearStem).find(m => m.hua === '忌');
      natalReport = `疾厄宫坐「${majorStarList(health).map(s => s.name).join('、') || '空宫借父母'}」，福德宫（情志寿基）坐「${majorStarList(fortune).map(s => s.name).join('、') || '空宫'}」。${birthJi && HEALTH_MAP[birthJi.star] ? `生年${birthJi.star}化忌提示一生需格外留意：${HEALTH_MAP[birthJi.star]}。` : '注意劳逸结合与情绪释放。'}`;
      advice = '下方列出的年份为「流年反吟/伏吟或化忌引动疾迁线」的重点保养年，建议提前安排年度体检、减少熬夜并注意交通安全。（非医疗诊断）';
    }

    return {
      topicKey,
      meta,
      headline,
      natalReport,
      advice,
      topDecades: decadeHighlights.slice(0, 3),
      topYears
    };
  }

  /* =========================================================
   * 4. 大师口语化「年度＋逐月」深度批语报告（含跨年预警）
   * ========================================================= */
  const ART_FAME_STARS = new Set(['文昌', '文曲', '贪狼', '太阴', '龙池', '凤阁', '天喜', '红鸾', '天才', '华盖']);
  const LEGAL_DRAG_STARS = new Set(['廉贞', '巨门', '官符', '天刑', '陀罗', '白虎', '贯索', '阴煞']);
  const GRIEF_STARS = new Set(['丧门', '吊客', '白虎', '天哭', '天虚', '大耗', '病符']);
  const STRESS_STARS = new Set(['天机', '太阴', '巨门', '孤辰', '寡宿', '天哭', '天虚', '地空', '地劫', '陀罗']);

  function generateNarrativeYearReport(chart, year) {
    const base = analyzeYearFull(chart, year, 6, 15, 0, false);
    const { decMap, yrMap } = base.layers;
    const byYr = name => base.overlay12.find(x => x.yrName === name);

    // 向后扫描未来 1~3 年，用于「心理内耗哪年爆发」「夫妻哪年防异地/波动」等跨年联动提示
    const futureYears = [year + 1, year + 2, year + 3].map(fy => {
      const f = analyzeYearFull(chart, fy, 6, 15, 0, false);
      const fByYr = name => f.overlay12.find(x => x.yrName === name);
      const fFu = fByYr('夫妻');
      const fFude = fByYr('福德');
      const fMing = fByYr('命宫');
      const fJi = fByYr('疾厄');
      const stressBurst =
        (fFude?.hits.clashJi.length || 0) +
        (fFude?.hits.inJi.length || 0) +
        (fMing?.hits.clashJi.length || 0) +
        (fJi?.hits.clashJi.length || 0) +
        (f.isFanYin ? 2 : 0);
      const spouseSep =
        (fFu?.hits.clashJi.length ? 2 : 0) +
        (fFu?.natalName === '迁移' || fFu?.decName === '迁移' ? 2 : 0) +
        (hasAnyStar(fFu?.natal, new Set(['天马', '孤辰', '寡宿', '七杀', '破军'])).length ? 1.5 : 0);
      return { year: fy, stressBurst, spouseSep, fFu, fFude };
    });

    const peakStressYear = [...futureYears].sort((a, b) => b.stressBurst - a.stressBurst)[0];
    const peakSpouseYear = [...futureYears].sort((a, b) => b.spouseSep - a.spouseSep)[0];

    const yrCai = byYr('财帛');
    const yrTian = byYr('田宅');
    const yrFu = byYr('夫妻');
    const yrFude = byYr('福德');
    const yrQian = byYr('迁移');
    const yrJi = byYr('疾厄');
    const yrFumu = byYr('父母');
    const yrXiong = byYr('兄弟');
    const yrGuan = byYr('官禄');
    const yrMing = byYr('命宫');

    const highlights = [];

    // 1. 进财来源（遗产/长辈/家庭资产 vs 正偏财）
    {
      const familyWealthOverlap =
        ['父母', '田宅', '福德'].includes(yrCai?.natalName) ||
        ['父母', '田宅', '福德'].includes(yrCai?.decName) ||
        ['财帛', '福德'].includes(yrTian?.natalName);
      const hasInMoney = (yrCai?.hits.inGood.length || 0) + (yrTian?.hits.inGood.length || 0) + (yrFude?.hits.inGood.length || 0) > 0;
      const legacyStars = hasAnyStar(yrCai?.natal, new Set(['天梁', '天府', '太阴', '禄存', '紫微']));
      let text = '';
      if (hasInMoney && (familyWealthOverlap || legacyStars.length)) {
        text = `今年有一笔较明显的进账契机，且与家族/长辈资源、旧资产处置、保险或遗产/赠予高度相关（流财叠本命「${yrCai?.natalName}」，见${legacyStars.join('、') || '吉化'}引动）。`;
      } else if (hasInMoney) {
        text = `今年财源有实质进账（${[...(yrCai?.hits.inGood || []), ...(yrXiong?.hits.inGood || [])].join('、')}），适合积极兑现业绩、谈薪或回收款项。`;
      } else {
        text = `今年正财走势平实（流财叠本命「${yrCai?.natalName}」），进账重在稳步积累，不宜指望一夜暴富。`;
      }
      highlights.push({ icon: '💵', topic: '进财与资产来源', text, basis: `流财 ${yrCai?.stemBranch}(叠${yrCai?.natalName}) · 流田 ${yrTian?.stemBranch}(叠${yrTian?.natalName})` });
    }

    // 2. 长辈/传承、名气与艺术才华
    {
      const artStars = [
        ...hasAnyStar(yrFumu?.natal, ART_FAME_STARS),
        ...hasAnyStar(yrMing?.natal, ART_FAME_STARS),
        ...hasAnyStar(yrGuan?.natal, ART_FAME_STARS)
      ];
      const keHits = [...(yrFumu?.hits.inGood || []), ...(yrMing?.hits.inGood || []), ...(yrGuan?.hits.inGood || [])].filter(
        t => t.includes('科') || t.includes('禄')
      );
      const uniqueArt = [...new Set(artStars)].slice(0, 4);
      let text = '';
      if (keHits.length && uniqueArt.length) {
        text = `容易因为作品、审美、艺术/文化领域，或承接父母/长辈留下的资源与口碑而获得名气与认可（文书/命官见${uniqueArt.join('、')}并逢${keHits.join('、')}）。`;
      } else if (keHits.length) {
        text = `个人口碑与能见度提升（${keHits.join('、')}），利于对外发表、考证评审或借前辈背书打响名声。`;
      } else {
        text = `名声运程以低调务实为主，若从事设计、艺术、内容或专业顾问工作，建议今年先打磨代表作（见${uniqueArt.join('、') || '稳健星群'}）。`;
      }
      highlights.push({ icon: '🎨', topic: '名气、口碑与长辈/艺术缘', text, basis: `流父 ${yrFumu?.stemBranch}(叠${yrFumu?.natalName}) · 流官 ${yrGuan?.stemBranch}(叠${yrGuan?.natalName})` });
    }

    // 3. 心理情绪与内耗（含未来爆发年份追踪）
    {
      const stressIn = [...(yrFude?.hits.inJi || []), ...(yrFude?.hits.clashJi || []), ...(yrMing?.hits.inJi || [])];
      const sStars = hasAnyStar(yrFude?.natal, STRESS_STARS);
      const futureHint =
        peakStressYear && peakStressYear.stressBurst >= 2
          ? `若今年把委屈或纠结压在心里，需特别留意「${peakStressYear.year} 年」容易集中爆发出来或引发大决定！`
          : '未来一两年情绪面尚可控，定期倾诉排解即可。';
      let text = '';
      if (stressIn.length || sStars.length >= 2) {
        text = `心理上容易有想不开、反复纠结或暗自内耗的地方（流福叠本命「${yrFude?.natalName}」，见${[...sStars.slice(0, 2), ...stressIn].join('、')}）。${futureHint}`;
      } else {
        text = `今年心态大体豁达，偶尔有短期压力也能自我调节。${peakStressYear && peakStressYear.stressBurst >= 3 ? `但提前提醒：${peakStressYear.year} 年压力峰值较高，建议早做身心与财务缓冲。` : ''}`;
      }
      highlights.push({ icon: '🧠', topic: '心理状态与情绪预警', text, basis: `流福 ${yrFude?.stemBranch}(叠${yrFude?.natalName}) · 未来压力峰：${peakStressYear?.year || '-'}年` });
    }

    // 4. 出门在外小意外、惊吓与康复花钱
    {
      const qJi = [...(yrQian?.hits.inJi || []), ...(yrQian?.hits.clashJi || [])];
      const qAcc = hasAnyStar(yrQian?.natal, ACCIDENT_STARS);
      const spendLinked = (yrCai?.hits.clashJi.length || 0) + (yrXiong?.hits.clashJi.length || 0) + (yrJi?.hits.inJi.length || 0) > 0;
      let text = '';
      if (base.isFanYin || qJi.length || qAcc.length >= 2) {
        text = `出门在外要防突发小意外、交通磕碰或被事情惊吓到（流迁见${[...qAcc.slice(0, 3), ...qJi].join('、') || '反吟冲动'}）${spendLinked ? '，且容易伴随一笔医疗、修车或善后开销，需要一段时间休养康复' : '，外出建议买齐保险、切忌赶时间抢快'}。`;
      } else {
        text = `外出与差旅运势大体平顺（流迁叠本命「${yrQian?.natalName}」），留意个别化忌冲动的月份保持常规交通安全即可。`;
      }
      highlights.push({ icon: '🚗', topic: '外出安全与意外开销', text, basis: `流迁 ${yrQian?.stemBranch}(叠${yrQian?.natalName})${base.isFanYin ? ' · 反吟冲小限' : ''}` });
    }

    // 5. 财运官非、拖延拉锯与被动事项
    {
      const legalStars = [
        ...hasAnyStar(yrCai?.natal, LEGAL_DRAG_STARS),
        ...hasAnyStar(yrFumu?.natal, LEGAL_DRAG_STARS),
        ...hasAnyStar(yrXiong?.natal, new Set(['陀罗', '官符', '廉贞', '巨门']))
      ];
      const legalJi = [...(yrCai?.hits.inJi || []), ...(yrCai?.hits.clashJi || []), ...(yrFumu?.hits.inJi || []), ...(yrFumu?.hits.clashJi || [])];
      const hasDrag = legalStars.includes('陀罗') || (legalJi.length >= 2);
      let text = '';
      if (legalJi.length && legalStars.length) {
        text = `财运或合约上需防官非、账务拉锯或条款纠纷（财/父线见${[...new Set(legalStars)].slice(0, 3).join('、')}并逢${legalJi.slice(0, 2).join('、')}）${hasDrag ? '，且偏长期拖延性质，容易因案外衍生事项而陷入被动，务必保留书面证据并请专业律师/会计把关' : '，大额签约与合作分润切忌口头承诺'}。`;
      } else if (legalJi.length) {
        text = `财务与文书上偶有繁琐交涉（${legalJi.join('、')}），签合同、报税或借贷时仔细核对细节即可避坑。`;
      } else {
        text = `今年财务合约与法律面相对干净，不易陷入官非扯皮。`;
      }
      highlights.push({ icon: '⚖️', topic: '财务合约与官非拉锯', text, basis: `流财 ${yrCai?.stemBranch} · 流父(文书) ${yrFumu?.stemBranch}` });
    }

    // 6. 夫妻感情（含未来防两地分居预警）
    {
      const fuBad = [...(yrFu?.hits.inJi || []), ...(yrFu?.hits.clashJi || [])];
      const fuGood = yrFu?.hits.inGood || [];
      const sepWarn =
        peakSpouseYear && peakSpouseYear.spouseSep >= 2
          ? `但需提前留意「${peakSpouseYear.year} 年」：届时夫妻线见驿马/冲动，容易因工作外派、奔波或沟通冷战出现聚少离多、两地分居的情况。`
          : '';
      let text = '';
      if (!fuBad.length) {
        text = `本年夫妻/伴侣感情整体 OK、互动相对平稳${fuGood.length ? `（且得${fuGood.join('、')}增温）` : ''}。${sepWarn}`;
      } else {
        text = `本年感情需多一点耐心磨合（流夫见${fuBad.join('、')}，易因现实压力或聚少离多生误会），遇事摊开讲、避免冷处理。${sepWarn}`;
      }
      highlights.push({ icon: '💑', topic: '夫妻感情与聚散趋势', text, basis: `流夫 ${yrFu?.stemBranch}(叠${yrFu?.natalName}) · 关注年：${peakSpouseYear?.year || '-'}年` });
    }

    // 7. 双方家族长辈健康 / 白事留意
    {
      // 自身父母看流父/流兄，伴侣之父母（公婆/岳父母）在流年福德（夫妻之父母位）与本命父母
      const spouseParent = yrFude;
      const ownParent = yrFumu;
      const griefOwn = hasAnyStar(ownParent?.natal, GRIEF_STARS);
      const griefSpouse = hasAnyStar(spouseParent?.natal, GRIEF_STARS);
      const parentJi = [...(ownParent?.hits.clashJi || []), ...(ownParent?.hits.inJi || []), ...(spouseParent?.hits.clashJi || [])];
      let text = '';
      if (griefSpouse.length || (spouseParent?.hits.clashJi.length)) {
        text = `伴侣一方的长辈或家族亲属需多留意健康状况（夫妻之父母位/流福见${[...griefSpouse, ...(spouseParent?.hits.clashJi || [])].join('、')}），防长辈病灾或家中白事孝服，建议多加探望关照。`;
      } else if (griefOwn.length || parentJi.length) {
        text = `自身家族长辈（父母/长辈亲属）今年宜多注意慢性病复查与意外跌碰（流父见${[...griefOwn, ...parentJi].slice(0, 3).join('、')}），多抽空陪伴体检。`;
      } else {
        text = `双方家族长辈整体气场相对安稳，按常规换季保养与定期体检即可。`;
      }
      highlights.push({ icon: '🕯️', topic: '双方长辈与家族关怀', text, basis: `流父 ${ownParent?.stemBranch} · 夫之父(流福) ${spouseParent?.stemBranch}` });
    }

    // 逐月 1~12 月具体事件批语
    const monthlyReports = [];
    for (let m = 1; m <= 12; m++) {
      const mh = getCachedHoroscope(chart, `${year}-${pad2(m)}-15`, 0);
      const moMap = buildLayerMap(chart, mh.monthly);
      const mMing = moMap.byName['命宫'];
      const mCai = moMap.byName['财帛'];
      const mGuan = moMap.byName['官禄'];
      const mFu = moMap.byName['夫妻'];
      const mQian = moMap.byName['迁移'];
      const mJi = moMap.byName['疾厄'];
      const mTian = moMap.byName['田宅'];
      const mFumu = moMap.byName['父母'];

      const lu = moMap.mutagens.find(x => x.hua === '禄');
      const quan = moMap.mutagens.find(x => x.hua === '权');
      const ke = moMap.mutagens.find(x => x.hua === '科');
      const ji = moMap.mutagens.find(x => x.hua === '忌');

      const luMoPalace = lu?.palace ? moMap.byBranch[lu.palace.branch] : '';
      const quanMoPalace = quan?.palace ? moMap.byBranch[quan.palace.branch] : '';
      const jiMoPalace = ji?.palace ? moMap.byBranch[ji.palace.branch] : '';
      const jiClashMoPalace = ji?.clashPalace ? moMap.byBranch[ji.clashPalace.branch] : '';

      const lines = [];
      const tags = [];

      // 财运/置产
      if (['财帛', '田宅', '兄弟', '命宫'].includes(luMoPalace)) {
        tags.push('进财/机遇');
        lines.push(`月禄落流月${luMoPalace}（${lu.star}化禄），本月有进账、收款、业绩红利或好消息落袋。`);
      }
      // 事业/权力
      if (['官禄', '命宫', '迁移'].includes(quanMoPalace)) {
        tags.push('事业推进');
        lines.push(`月权入流月${quanMoPalace}（${quan.star}化权），工作主导权增强，适合推进项目、谈升迁或做重要决策。`);
      }
      // 房产/搬迁
      if (luMoPalace === '田宅' || jiClashMoPalace === '田宅') {
        tags.push('家宅/房产');
        lines.push(luMoPalace === '田宅' ? '利于看房、居家布置或家庭聚会。' : '家宅或租住事务易有修缮、变动开销。');
      }
      // 感情/桃花
      if (luMoPalace === '夫妻' || hasAnyStar(mFu, new Set(['红鸾', '天喜'])).length) {
        tags.push('感情升温');
        lines.push('感情互动热络、约会或正缘机会增加。');
      } else if (jiMoPalace === '夫妻' || jiClashMoPalace === '夫妻') {
        tags.push('防争执');
        lines.push('伴侣间易因琐事或各自忙碌起摩擦，切忌情绪化冷战。');
      }
      // 外出意外/健康/情绪/破财/官非
      if (jiMoPalace === '迁移' || jiClashMoPalace === '迁移' || jiClashMoPalace === '命宫') {
        tags.push('防外出惊吓');
        lines.push(`月忌（${ji?.star}化忌）引动命迁线，出门在外务必注意交通安全、防突发小意外或临时行程受阻。`);
      } else if (jiMoPalace === '财帛' || jiClashMoPalace === '财帛' || jiClashMoPalace === '兄弟') {
        tags.push('防破财开销');
        lines.push(`月忌冲克财库线（${ji?.star}化忌），本月花销明显增多，谨防冲动消费、投资回撤或临时垫款。`);
      } else if (jiMoPalace === '父母' || jiClashMoPalace === '父母' || jiMoPalace === '官禄' || jiClashMoPalace === '官禄') {
        tags.push('文书/职场压力');
        lines.push(`流月文书/职场线见忌（${ji?.star}化忌），签署合同、报备文件或向上沟通要留存记录，防被动扯皮。`);
      } else if (jiMoPalace === '福德' || jiMoPalace === '疾厄' || jiClashMoPalace === '疾厄') {
        tags.push('防内耗/保健康');
        lines.push(`情绪易偏低或身体疲倦（${ji?.star}化忌入${jiMoPalace}），注意睡眠与排解内耗，别硬扛。`);
      } else if (jiMoPalace === '交友') {
        tags.push('人际防小人');
        lines.push('人际或合作圈易有误会或损友牵连，避免借钱作保。');
      }

      if (!lines.length) {
        lines.push(`本月整体平稳（流月命宫叠本命「${mMing ? normalizeName(mMing.baseName) : ''}」），按既定节奏推进日常工作与生活即可。`);
      }

      monthlyReports.push({
        month: m,
        stemBranch: `${moMap.stem}${moMap.anchorBranch}`,
        natalName: mMing ? normalizeName(mMing.baseName) : '',
        yrName: mMing ? yrMap.byBranch[mMing.branch] || '' : '',
        mutagenText: moMap.mutagens.map(x => `${x.star}${x.hua}→${x.palace?.baseName || ''}`).join(' · '),
        tags: [...new Set(tags)].slice(0, 3),
        narrative: lines.join('')
      });
    }

    return {
      year,
      virtualAge: base.virtualAge,
      yrStemBranch: `${yrMap.stem}${yrMap.anchorBranch}`,
      decStemBranch: `${decMap.stem}${decMap.anchorBranch}`,
      highlights,
      monthlyReports
    };
  }

  return {
    TOPIC_META,
    PALACE_ORDER,
    analyzeLifeOverview,
    analyzeYearFull,
    analyzeTopic,
    generateNarrativeYearReport,
    stemMutagens,
    selfMutagens,
    oppositeBranch
  };
})();
