/*
 * 命理师离线接单引擎：
 * 1. 保存顾客高频问题清单 (QUESTIONS)，完全离线根据「宫位、星曜、庙旺、四化、三方四正、叠宫」实时给出专业意见。
 * 2. 内置「帮人看盘三步法」：
 *    第一步：看完总盘 -> 十二宫逐宫人物解说
 *    第二步：看大运五大方向（事业、健康、房地产、爱情、孩子）
 *    第三步：以「年命」为核心看年运（换工原因拆解、结婚意向与怀孕迹象、买屋买车、必留意事项）
 */
window.ZiweiConsult = (() => {
  const QUESTIONS = [
    { id: 'career', icon: '💼', title: '我的事业如何？', category: '本命与大运' },
    { id: 'job-change', icon: '🔄', title: '我该换工吗？（原因拆解）', category: '流年决策' },
    { id: 'love', icon: '💕', title: '我的姻缘如何（有没有感情）？', category: '本命与大运' },
    { id: 'marriage', icon: '💍', title: '今年适合结婚吗？（含怀孕迹象）', category: '流年决策' },
    { id: 'startup', icon: '🚀', title: '今年适合创业吗？', category: '流年决策' },
    { id: 'pregnancy', icon: '👶', title: '今年适合怀孕 / 生孩子吗？', category: '流年决策' },
    { id: 'house-car', icon: '🏠', title: '今年适合买屋子 / 买车吗？', category: '流年决策' },
    { id: 'income', icon: '💰', title: '今年收入如何？', category: '流年财运' },
    { id: 'watchout', icon: '⚠️', title: '今年要留意什么？', category: '流年提醒' }
  ];

  const SHA = new Set(['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']);
  const JI_STARS = new Set(['左辅', '右弼', '天魁', '天钺', '文昌', '文曲', '禄存', '天马']);
  const OFFICE_ISSUE_STARS = new Set(['巨门', '擎羊', '陀罗', '火星', '铃星', '阴煞', '蜚廉', '官符', '天刑']);
  const AMBITION_STARS = new Set(['七杀', '破军', '贪狼', '紫微', '太阳', '武曲', '天马']);
  const LOVE_STARS = new Set(['红鸾', '天喜', '贪狼', '廉贞', '天姚', '咸池', '太阴', '天同', '沐浴']);
  const BABY_STARS = new Set(['红鸾', '天喜', '天同', '太阴', '太阳', '天相', '天府', '左辅', '右弼']);
  const WEALTH_STARS = new Set(['武曲', '天府', '太阴', '禄存', '贪狼', '太阳', '紫微']);
  const CAR_RISK_STARS = new Set(['七杀', '擎羊', '火星', '铃星', '天刑', '白虎', '地空', '地劫', '破碎']);

  const normalizeName = name => {
    const s = String(name || '').replace(/-身宫/g, '').replace(/宫/g, '');
    if (s === '命') return '命宫';
    if (s === '仆役' || s === '奴仆') return '交友';
    if (s === '事业') return '官禄';
    return s;
  };

  function getPalace(chart, name) {
    const t = normalizeName(name);
    return chart.palaces.find(p => normalizeName(p.baseName || p.name) === t) || null;
  }

  function majors(palace) {
    return (palace?.stars || []).filter(s => s.type === 'major');
  }

  function majorText(palace) {
    const list = majors(palace);
    return list.length
      ? list.map(s => `${s.name}${s.brightness || ''}${s.mutagen ? `[${s.mutagen}]` : ''}`).join('、')
      : '空宫（借对宫）';
  }

  function pickStars(palace, set) {
    return (palace?.stars || []).filter(s => set.has(s.name)).map(s => s.name);
  }

  function collectScopeStars(chart, palace) {
    if (!palace) return [];
    const trines = ZiweiDesc.trinePalaces(chart, palace);
    return [palace, ...trines].flatMap(p => p.stars || []);
  }

  function pickScopeStars(chart, palace, set) {
    return [...new Set(collectScopeStars(chart, palace).filter(s => set.has(s.name)).map(s => s.name))];
  }

  function formatMutagens(list) {
    return (list || [])
      .map(m => `${m.star}化${m.hua}→${m.palace?.baseName || ''}${m.hua === '忌' && m.clashPalace ? `(冲${m.clashPalace.baseName})` : ''}`)
      .join(' · ');
  }

  /* =========================================================
   * 辅助：深度拆解「换工原因」「结婚与怀孕」「买屋与买车」
   * ========================================================= */
  function analyzeJobChangeDetail(chart, yrReport) {
    const byYr = n => yrReport.overlay12.find(x => x.yrName === n);
    const yrMing = byYr('命宫');
    const yrGuan = byYr('官禄');
    const yrQian = byYr('迁移');
    const yrYou = byYr('交友');
    const yrFumu = byYr('父母');
    const yrCai = byYr('财帛');

    const reasons = [];
    let moveScore = 0;

    // 原因 A：办公室 / 同事 / 上司人际问题
    const officeSha = [...pickStars(yrYou?.natal, OFFICE_ISSUE_STARS), ...pickStars(yrFumu?.natal, OFFICE_ISSUE_STARS)];
    const officeJi = [...(yrYou?.hits.inJi || []), ...(yrYou?.hits.clashJi || []), ...(yrFumu?.hits.inJi || []), ...(yrFumu?.hits.clashJi || [])];
    if (officeJi.length || officeSha.length >= 2) {
      moveScore += 2;
      reasons.push({
        type: '办公室人际 / 上司压力',
        signal: officeJi.length ? '明显' : '中度',
        detail: `流年交友/父母线见${[...new Set([...officeSha.slice(0, 3), ...officeJi])].join('、')}，容易因同事摩擦、派系沟通不畅、上司要求严苛或制度不公而动换工念头。`
      });
    }

    // 原因 B：更想发挥 / 寻求突破与新舞台
    const ambStars = [...pickStars(yrMing?.natal, AMBITION_STARS), ...pickStars(yrGuan?.natal, AMBITION_STARS)];
    const mingQianMove = yrMing?.natalName === '迁移' || yrGuan?.natalName === '迁移' || yrGuan?.decName === '迁移';
    if (mingQianMove || ambStars.length >= 2 || yrReport.isFanYin) {
      moveScore += 2;
      reasons.push({
        type: '更想发挥 / 格局突破',
        signal: mingQianMove || yrReport.isFanYin ? '明显' : '中度',
        detail: `年命（${yrMing?.stemBranch}叠${yrMing?.natalName}）与流官（${yrGuan?.stemBranch}叠${yrGuan?.natalName}）见开创变动星（${[...new Set(ambStars)].slice(0, 3).join('、') || '迁移叠宫'}），内心不甘现状、渴望更大舞台或跨界发展。`
      });
    }

    // 原因 C：为了升职 / 加薪 / 猎头挖角
    const upGood = [...(yrGuan?.hits.inGood || []), ...(yrMing?.hits.inGood || []), ...(yrCai?.hits.inGood || [])];
    if (upGood.length) {
      moveScore += 1.5;
      reasons.push({
        type: '升职加薪 / 更好机会招手',
        signal: upGood.some(x => x.includes('权') || x.includes('禄')) ? '明显' : '中度',
        detail: `年命、流官或流财得吉化加持（${upGood.join('、')}），属于「往上跳」的好契机，易获猎头邀约、内部晋升或谈到更高薪资。`
      });
    }

    // 原因 D：原岗位动荡 / 被动调整
    if (yrGuan?.hits.clashJi.length || yrGuan?.selfHua.length) {
      moveScore += 2.2;
      reasons.push({
        type: '岗位变动 / 公司架构调整',
        signal: '明显',
        detail: `流年官禄见${[...yrGuan.hits.clashJi, ...yrGuan.selfHua].join('、')}，原单位容易出现部门重组、业务收缩或职务调动，需提前准备退路。`
      });
    }

    const hasSignal = moveScore >= 2.5;
    let verdict = '职场相对稳定，可先深耕累积筹码';
    let advice = '今年没有强烈的被迫换工压力，建议先把核心项目做出成绩，有明确高薪或晋升机会再评估。';
    if (moveScore >= 4) {
      verdict = '换工 / 岗位变动迹象非常明显';
      advice = upGood.length
        ? '今年属于「动中求进」之年！外部或内部都有更好机会，建议主动更新履历、优先争取升职或跳槽加薪；签约前核清职权与薪资条款。'
        : '今年职场变动气压高，若因办公室或公司动荡想离开，务必「骑驴找马」拿到正式 Offer 再提离职，避免裸辞空窗。';
    } else if (hasSignal) {
      verdict = '有换工想法与局部变动信号';
      advice = '先分清自己是「想往上发挥」还是「一时逃避办公室压力」；若能在现公司争取调岗/加薪可先谈，同时保持对外看机会。';
    }

    return { hasSignal, moveScore, verdict, advice, reasons, yrMing, yrGuan, yrQian };
  }

  function analyzeMarriageAndBabyDetail(chart, yrReport) {
    const byYr = n => yrReport.overlay12.find(x => x.yrName === n);
    const yrMing = byYr('命宫');
    const yrFu = byYr('夫妻');
    const yrZi = byYr('子女');
    const yrTian = byYr('田宅');
    const yrFude = byYr('福德');

    const hongLuanMingFu = [...pickStars(yrMing?.natal, new Set(['红鸾', '天喜'])), ...pickStars(yrFu?.natal, new Set(['红鸾', '天喜']))];
    const hongLuanZiTian = [...pickStars(yrZi?.natal, new Set(['红鸾', '天喜'])), ...pickStars(yrTian?.natal, new Set(['红鸾', '天喜']))];
    const fuGood = yrFu?.hits.inGood || [];
    const fuBad = [...(yrFu?.hits.inJi || []), ...(yrFu?.hits.clashJi || [])];
    const ziGood = yrZi?.hits.inGood || [];
    const ziBad = [...(yrZi?.hits.inJi || []), ...(yrZi?.hits.clashJi || [])];

    let marryScore = 0;
    const marryReasons = [];
    if (hongLuanMingFu.length) {
      marryScore += 2.6;
      marryReasons.push(`年命/流夫见喜星「${[...new Set(hongLuanMingFu)].join('、')}」，红鸾星动、婚嫁喜庆讯号强`);
    }
    if (fuGood.length) {
      marryScore += 2.2;
      marryReasons.push(`流年夫妻得吉化（${fuGood.join('、')}），双方感情顺遂、易达成结婚共识`);
    }
    if (yrMing?.natalName === '夫妻' || yrFu?.natalName === '命宫' || yrFu?.decName === '夫妻') {
      marryScore += 1.6;
      marryReasons.push(`年命/流夫与本命或大限夫妻宫叠合，感情进入定终身的关键节点`);
    }
    if (fuBad.length) {
      marryScore -= 1.5;
      marryReasons.push(`须留意流夫受${fuBad.join('、')}，筹备婚事或相处时易因彩礼、家务或观念起争执，须多沟通退让`);
    }

    // 同步检查怀孕 / 添丁迹象
    let babyScore = 0;
    const babyReasons = [];
    if (hongLuanZiTian.length) {
      babyScore += 2.6;
      babyReasons.push(`流年子女/田宅见「${[...new Set(hongLuanZiTian)].join('、')}」，明显有添丁、怀孕或奉子成婚之喜`);
    }
    if (ziGood.length) {
      babyScore += 2;
      babyReasons.push(`流年子女逢吉化（${ziGood.join('、')}），受孕几率与亲子运势同步走高`);
    }
    if (['子女', '田宅'].includes(yrZi?.natalName) || yrZi?.decName === '子女') {
      babyScore += 1.4;
      babyReasons.push(`流年子女叠本命「${yrZi?.natalName}」，家庭人口扩张意图明确`);
    }
    if (ziBad.length) {
      babyScore -= 1;
      babyReasons.push(`流子见${ziBad.join('、')}，若已怀孕须格外注意安胎休息、按时产检`);
    }

    const marrySuitable = marryScore >= 2.2;
    const babyHigh = babyScore >= 2.2;

    return {
      marryScore,
      marrySuitable,
      marryVerdict: marryScore >= 3.5 ? '非常适合结婚 / 喜事临门' : marrySuitable ? '具备结婚契机，条件成熟可推进' : fuBad.length ? '今年婚运有小波折，建议先稳固感情再定' : '婚运平稳，视双方感情节奏决定',
      marryReasons,
      babyScore,
      babyHigh,
      babyVerdict: babyHigh ? '同步出现明显怀孕 / 添丁迹象（不排除双喜临门）' : babyScore >= 1 ? '有备孕机会，顺其自然调养即可' : '今年生育引动偏平，重在调理作息',
      babyReasons,
      yrMing,
      yrFu,
      yrZi,
      yrTian,
      yrFude
    };
  }

  function analyzeHouseAndCarDetail(chart, yrReport) {
    const byYr = n => yrReport.overlay12.find(x => x.yrName === n);
    const yrTian = byYr('田宅');
    const yrCai = byYr('财帛');
    const yrQian = byYr('迁移');
    const yrFumu = byYr('父母');
    const yrXiong = byYr('兄弟');

    // 买屋子评估
    let houseScore = 0;
    const houseNotes = [];
    if (yrTian?.hits.inGood.length) {
      houseScore += 2.8;
      houseNotes.push(`流年田宅逢吉化（${yrTian.hits.inGood.join('、')}），极利看房、购屋置产或改善居住品质`);
    }
    if (['财帛', '田宅'].includes(yrTian?.natalName) || yrTian?.decName === '田宅' || yrTian?.decName === '财帛') {
      houseScore += 1.8;
      houseNotes.push(`流田叠本命「${yrTian?.natalName}」／大限「${yrTian?.decName}」，资金与不动产直接对接`);
    }
    if (pickStars(yrTian?.natal, new Set(['天府', '武曲', '太阴', '禄存'])).length) {
      houseScore += 1;
      houseNotes.push(`流田坐稳健库星（${pickStars(yrTian?.natal, new Set(['天府', '武曲', '太阴', '禄存'])).join('、')}），选房较能保值`);
    }
    if (yrTian?.hits.clashJi.length || yrTian?.hits.inJi.length) {
      houseScore -= 1.2;
      houseNotes.push(`流田见${[...yrTian.hits.inJi, ...yrTian.hits.clashJi].join('、')}，购房须严查产权/屋况/贷款压力，防买贵或漏水纠纷`);
    }
    if (yrFumu?.hits.inJi.length || yrFumu?.hits.clashJi.length) {
      houseNotes.push(`文书宫（流父）见忌，签买卖合同与房贷条款务必逐字核对`);
    }

    // 买车评估（迁移=交通工具位、财帛/兄弟=出资、父母=车贷合同）
    let carScore = 0;
    const carNotes = [];
    const carRisk = pickStars(yrQian?.natal, CAR_RISK_STARS);
    if (yrQian?.hits.inGood.length || yrCai?.hits.inGood.length) {
      carScore += 2;
      carNotes.push(`流年迁移/财帛得吉化（${[...(yrQian?.hits.inGood || []), ...(yrCai?.hits.inGood || [])].join('、')}），适合换车、购置代步工具提升出行效率`);
    }
    if (yrQian?.hits.clashJi.length || yrQian?.hits.inJi.length || yrReport.isFanYin) {
      carScore -= 1.8;
      carNotes.push(`流迁见忌冲或反吟（${[...(yrQian?.hits.inJi || []), ...(yrQian?.hits.clashJi || [])].join('、') || '反吟冲小限'}），若今年买车务必买足全险、提车选吉日、切忌贪快试驾`);
    } else if (carRisk.length >= 2) {
      carNotes.push(`流迁带煞（${carRisk.slice(0, 3).join('、')}），买二手车需严查事故记录，新车重安全配置`);
    }
    if (yrXiong?.hits.clashJi.length) {
      carNotes.push('现金库（流兄）受冲，买车建议控制月供比例、避免过度举债');
    }

    return {
      houseVerdict: houseScore >= 2.5 ? '适合买屋子 / 置产好时机' : houseScore >= 1 ? '可看房评估，量力而为' : '买屋需谨慎，防屋况或资金压力',
      houseNotes: houseNotes.length ? houseNotes : ['今年田宅宫平稳，有刚需按预算挑选即可。'],
      carVerdict: carScore >= 1.5 ? '适合买车 / 换车提升便利' : carScore < 0 ? '买车需防车关与超支，安全与保单放第一' : '买车运势平稳，按实际代步需求决定',
      carNotes: carNotes.length ? carNotes : ['流年迁移与现金流平稳，依需求选车即可。'],
      yrTian,
      yrQian,
      yrCai
    };
  }

  /* =========================================================
   * 1. 离线问答引擎：根据「宫位 + 星曜 + 四化」给顾客专业意见
   * ========================================================= */
  function answerQuestion(chart, questionId, year) {
    const q = QUESTIONS.find(x => x.id === questionId) || QUESTIONS[0];
    const yrReport = ZiweiAnalysis.analyzeYearFull(chart, year, 6, 15, 0, false);
    const overview = ZiweiAnalysis.analyzeLifeOverview(chart);
    const { decMap, yrMap } = yrReport.layers;
    const byYr = n => yrReport.overlay12.find(x => x.yrName === n);

    const yrMing = byYr('命宫');
    const yrGuan = byYr('官禄');
    const yrCai = byYr('财帛');
    const yrFu = byYr('夫妻');
    const yrZi = byYr('子女');
    const yrTian = byYr('田宅');
    const yrXiong = byYr('兄弟');
    const yrFude = byYr('福德');
    const yrQian = byYr('迁移');
    const yrJi = byYr('疾厄');
    const yrFumu = byYr('父母');
    const yrYou = byYr('交友');

    const natalGuan = getPalace(chart, '官禄');
    const natalMing = getPalace(chart, '命宫');
    const natalFu = getPalace(chart, '夫妻');
    const natalFude = getPalace(chart, '福德');

    if (questionId === 'career') {
      const scopeStars = pickScopeStars(chart, natalGuan, AMBITION_STARS);
      const decGuan = decMap.byName['官禄'];
      const guanHua = ZiweiAnalysis.stemMutagens(chart, natalGuan.stem);
      const guanLu = guanHua.find(m => m.hua === '禄');
      const guanJi = guanHua.find(m => m.hua === '忌');
      const verdict = scopeStars.length >= 2 ? '开创突破型事业盘：适合掌权、业务开拓或建立独立专业壁垒' : '稳健深耕型事业盘：适合在平台体系内凭专业与口碑步步高升';
      const advice = `本命官禄坐「${majorText(natalGuan)}」（${natalGuan.stemBranch}），三方会照命宫「${majorText(natalMing)}」与财帛「${majorText(getPalace(chart, '财帛'))}」。官禄宫干（${natalGuan.stem}）化禄入「${guanLu?.palace?.baseName || ''}」、化忌入「${guanJi?.palace?.baseName || ''}」，代表你的工作成就主要通过「${guanLu?.palace?.baseName || '专业'}」打开机会，同时在「${guanJi?.palace?.baseName || '执行'}」上最投入也最容易操心。结合 ${year} 年大限官禄落「${decGuan?.baseName}(${decGuan?.stemBranch})」、年命落「${yrMing?.natalName}」，今年事业宜${yrGuan?.hits.inGood.length ? '主动出击争取核心权责' : '稳扎稳打、打磨不可替代的专业度'}。`;
      return {
        question: q,
        year,
        verdict,
        level: yrGuan?.hits.inGood.length ? 'high' : 'medium',
        advice,
        reasons: [
          `本命官禄：${natalGuan.stemBranch} ${majorText(natalGuan)}`,
          `大限官禄：${decGuan?.stemBranch || ''}（叠本命${decGuan?.baseName || ''}）${majorText(decGuan)}`,
          `年命与流官：年命 ${yrMing?.stemBranch}(叠${yrMing?.natalName}) ｜ 流官 ${yrGuan?.stemBranch}(叠${yrGuan?.natalName})`,
          `流年官禄四化：吉化[${yrGuan?.hits.inGood.join('、') || '无'}] ｜ 忌冲[${[...(yrGuan?.hits.inJi || []), ...(yrGuan?.hits.clashJi || [])].join('、') || '无'}]`
        ]
      };
    }

    if (questionId === 'job-change') {
      const detail = analyzeJobChangeDetail(chart, yrReport);
      return {
        question: q,
        year,
        verdict: detail.verdict,
        level: detail.moveScore >= 4 ? 'high' : detail.hasSignal ? 'medium' : 'low',
        advice: detail.advice,
        reasons: detail.reasons.length
          ? detail.reasons.map(r => `【${r.type} · ${r.signal}】${r.detail}`)
          : [`年命（${yrMing?.stemBranch}叠${yrMing?.natalName}）与流年官禄（${yrGuan?.stemBranch}）均无明显冲动煞忌，现职稳健。`]
      };
    }

    if (questionId === 'love') {
      const fuHua = ZiweiAnalysis.stemMutagens(chart, natalFu.stem);
      const fuLu = fuHua.find(m => m.hua === '禄');
      const fuJi = fuHua.find(m => m.hua === '忌');
      const romStars = pickScopeStars(chart, natalFu, LOVE_STARS);
      const hasLoveNow = (yrFu?.hits.inGood.length || 0) > 0 || pickStars(yrFu?.natal, LOVE_STARS).length > 0 || pickStars(yrMing?.natal, new Set(['红鸾', '天喜'])).length > 0;
      const verdict = hasLoveNow ? `${year} 年有明显感情/桃花机会，单身宜主动社交` : `先天姻缘讲求细水长流，${year} 年感情重在经营与筛选`;
      const advice = `本命夫妻宫坐「${majorText(natalFu)}」（${natalFu.stemBranch}），福德宫为婚姻底气坐「${majorText(natalFude)}」。夫妻宫干（${natalFu.stem}）化禄入「${fuLu?.palace?.baseName || ''}」、化忌入「${fuJi?.palace?.baseName || ''}」，显示你对伴侣的期待与付出重心落在「${fuLu?.palace?.baseName || ''} / ${fuJi?.palace?.baseName || ''}」。${year} 年以年命（${yrMing?.stemBranch}叠${yrMing?.natalName}）看流夫（${yrFu?.stemBranch}叠${yrFu?.natalName}），${hasLoveNow ? '今年异性缘与互动明显升温，容易通过朋友介绍、职场或兴趣圈认识对象；有伴者感情有推进空间。' : '今年桃花相对内敛，宁缺毋滥，多拓展优质生活圈为佳。'}`;
      return {
        question: q,
        year,
        verdict,
        level: hasLoveNow ? 'high' : 'low',
        advice,
        reasons: [
          `本命夫妻：${natalFu.stemBranch} ${majorText(natalFu)}（三方桃花星：${romStars.slice(0, 4).join('、') || '平稳'}）`,
          `夫妻飞星：${natalFu.stem}干化禄→${fuLu?.palace?.baseName || ''}，化忌→${fuJi?.palace?.baseName || ''}`,
          `${year} 年流夫叠宫：叠大限${yrFu?.decName}、本命${yrFu?.natalName}；吉化[${yrFu?.hits.inGood.join('、') || '无'}] ｜ 忌冲[${[...(yrFu?.hits.inJi || []), ...(yrFu?.hits.clashJi || [])].join('、') || '无'}]`
        ]
      };
    }

    if (questionId === 'marriage') {
      const detail = analyzeMarriageAndBabyDetail(chart, yrReport);
      return {
        question: q,
        year,
        verdict: `${detail.marryVerdict} ｜ 怀孕信号：${detail.babyHigh ? '偏高' : '一般'}`,
        level: detail.marrySuitable ? 'high' : 'medium',
        advice: `以 ${year} 年年命（${yrMing?.stemBranch}叠${yrMing?.natalName}）合看流夫（${yrFu?.stemBranch}）与流子（${yrZi?.stemBranch}）：${detail.marrySuitable ? '今年具备结婚成家之象，若感情稳定可以推进订婚/领证/办酒。' : '今年婚运不算最强或有小磨合，若计划结婚务必提前沟通好双方家庭与财务细节。'}同时检查生育线：${detail.babyVerdict}。`,
        reasons: [
          ...detail.marryReasons.map(x => `【结婚】${x}`),
          ...detail.babyReasons.map(x => `【怀孕/添丁】${x}`)
        ]
      };
    }

    if (questionId === 'startup') {
      const canLead = pickStars(yrMing?.natal, AMBITION_STARS).length > 0 || pickStars(yrGuan?.natal, AMBITION_STARS).length > 0;
      const goodPower = [...(yrGuan?.hits.inGood || []), ...(yrMing?.hits.inGood || []), ...(yrCai?.hits.inGood || [])];
      const cashRisk = [...(yrXiong?.hits.clashJi || []), ...(yrCai?.hits.clashJi || []), ...(yrZi?.hits.inJi || [])];
      const ok = goodPower.length >= 2 && cashRisk.length === 0;
      const verdict = ok ? '创业条件较成熟，适合小步快跑启动' : cashRisk.length ? '今年创业现金流/合伙风险偏高，建议先副业试水' : '宜先积累客户与资金，轻资产尝试';
      const advice = `创业首看年命（${yrMing?.stemBranch}）、流年官禄（执行）、流年兄弟（现金周转库）与流年子女（合伙宫）。${ok ? '今年权禄相扶且现金库稳固，具备独立立项或开启个人事业的好窗口。' : cashRisk.length ? `今年现金库或合伙线见忌冲（${cashRisk.join('、')}），切忌重资产投入、盲目借贷或与朋友口头合伙，若想做建议低成本副业验证。` : '今年事业稳中求进，可先在不辞职的前提下测试副业与客户渠道。'}`;
      return {
        question: q,
        year,
        verdict,
        level: ok ? 'high' : cashRisk.length ? 'low' : 'medium',
        advice,
        reasons: [
          `年命与流官：${canLead ? '见开创主星，企图心强' : '偏向稳健执行，宜做专业服务型项目'}`,
          `吉化助力：${goodPower.join('、') || '平稳'}`,
          `现金库(流兄)与合伙(流子)风险：${cashRisk.join('、') || '无明显忌冲'}`
        ]
      };
    }

    if (questionId === 'pregnancy') {
      const detail = analyzeMarriageAndBabyDetail(chart, yrReport);
      return {
        question: q,
        year,
        verdict: detail.babyVerdict,
        level: detail.babyHigh ? 'high' : 'medium',
        advice: `以 ${year} 年流年子女（${yrZi?.stemBranch}叠本命${yrZi?.natalName}）合看流年田宅（${yrTian?.stemBranch}）与流年疾厄（${yrJi?.stemBranch}）：${detail.babyHigh ? '今年子女宫喜星/吉化引动强，非常适合备孕添丁！' : '今年属于自然备孕年份，保持作息规律与身心放松即可。'}${yrJi?.hits.inJi.length || yrJi?.hits.clashJi.length ? '另提示流疾见忌，备孕及孕期更须重视产检与作息调养。' : ''}`,
        reasons: detail.babyReasons.length ? detail.babyReasons : [`流年子女：${yrZi?.stemBranch} ${majorText(yrZi?.natal)}，气场平稳。`]
      };
    }

    if (questionId === 'house-car') {
      const detail = analyzeHouseAndCarDetail(chart, yrReport);
      return {
        question: q,
        year,
        verdict: `买屋：${detail.houseVerdict} ｜ 买车：${detail.carVerdict}`,
        level: detail.houseVerdict.includes('好时机') || detail.carVerdict.includes('适合') ? 'high' : 'medium',
        advice: `买屋子重点看流年田宅（${yrTian?.stemBranch}叠${yrTian?.natalName}）与大限田宅；买车重点看流年迁移（${yrQian?.stemBranch}交通位）与流年财帛。建议如下：`,
        reasons: [
          ...detail.houseNotes.map(x => `【买屋子】${x}`),
          ...detail.carNotes.map(x => `【买车】${x}`)
        ]
      };
    }

    if (questionId === 'income') {
      const goodMoney = [...(yrCai?.hits.inGood || []), ...(yrXiong?.hits.inGood || []), ...(yrTian?.hits.inGood || []), ...(yrFude?.hits.inGood || [])];
      const badMoney = [...(yrCai?.hits.clashJi || []), ...(yrXiong?.hits.clashJi || []), ...(yrCai?.hits.inJi || [])];
      const wStars = pickStars(yrCai?.natal, WEALTH_STARS);
      const verdict =
        goodMoney.length >= 2 && !badMoney.length
          ? '今年收入明显看涨，正偏财皆有进账空间'
          : goodMoney.length && badMoney.length
          ? '今年「财来财去」：赚得到机会，但开销也大，重在留住利润'
          : badMoney.length
          ? '今年财运以守成为上，忌高风险投资与冲动大额支出'
          : '今年收入稳健平实，靠本业持续积累';
      const advice = `以 ${year} 年年命（${yrMing?.stemBranch}）统看流财（${yrCai?.stemBranch}叠本命${yrCai?.natalName}）、流兄现金库（${yrXiong?.stemBranch}）与流田大库（${yrTian?.stemBranch}）。${goodMoney.length ? `吉化引动（${goodMoney.join('、')}）带来加薪、奖金、业绩分成或资产变现契机；` : ''}${badMoney.length ? `同时见忌冲（${badMoney.join('、')}），务必先存后花、避免高杠杆投机或替人担保。` : '财务结构相对安稳，适合做好定期理财配置。'}`;
      return {
        question: q,
        year,
        verdict,
        level: goodMoney.length >= 2 ? 'high' : badMoney.length ? 'low' : 'medium',
        advice,
        reasons: [
          `流年财帛：${yrCai?.stemBranch}（叠大限${yrCai?.decName}、本命${yrCai?.natalName}）财星[${wStars.join('、') || '平稳'}]`,
          `进财吉化：${goodMoney.join('、') || '平稳'}`,
          `漏财/开销警示：${badMoney.join('、') || '无明显忌冲'}`
        ]
      };
    }

    // 默认：watchout（今年要留意什么）
    const warns = [];
    if (yrReport.isFanYin) warns.push(`【高警 · 反吟冲小限】流年(${yrMap.anchorBranch})与小限(${yrReport.ageBranch})六冲，重大变动、出行驾驶与健康务必放首位。`);
    if (yrReport.isFuYin) warns.push('【体检 · 同途伏吟】流年与小限同宫，建议安排全面身体检查、避免旧疾复发。');
    const yrJiMut = yrMap.mutagens.find(m => m.hua === '忌');
    if (yrJiMut) {
      warns.push(`【流年化忌焦点】流年${yrMap.stem}干「${yrJiMut.star}化忌」落本命${yrJiMut.palace?.baseName || ''}、对冲${yrJiMut.clashPalace?.baseName || ''} — 这两个领域是 ${year} 年最容易操心、变动或花钱的地方。`);
    }
    const decJiMut = decMap.mutagens.find(m => m.hua === '忌');
    if (decJiMut) {
      warns.push(`【大限化忌背景】当前大限${decMap.stem}干「${decJiMut.star}化忌」落本命${decJiMut.palace?.baseName || ''}、冲${decJiMut.clashPalace?.baseName || ''}，长期课题不可掉以轻心。`);
    }
    yrReport.events
      .filter(e => ['accident', 'risk', 'health', 'affair'].includes(e.id) && e.level !== 'low')
      .forEach(e => warns.push(`【${e.name}】${e.summary}`));

    return {
      question: q,
      year,
      verdict: `以 ${year} 年年命（${yrMing?.stemBranch}叠${yrMing?.natalName}）为核心，重点防范以下 ${warns.length} 项`,
      level: yrReport.isFanYin || warns.length >= 4 ? 'high' : 'medium',
      advice: `看流年最忌「忽略化忌冲宫」：今年流年化忌冲「${yrJiMut?.clashPalace?.baseName || ''}」，凡涉及该宫人事（签约、投资、出行或关系沟通）宁慢勿急、留好退路即可大幅化险为夷。`,
      reasons: warns.length ? warns : ['今年整体无重大凶冲，按部就班维持作息与财务纪律即可。']
    };
  }

  /* =========================================================
   * 2. 帮人看盘三步法（总盘12宫 -> 大运5方向 -> 年运详批）
   * ========================================================= */
  function buildMasterFlow(chart, year) {
    const yrReport = ZiweiAnalysis.analyzeYearFull(chart, year, 6, 15, 0, false);
    const { decMap, yrMap } = yrReport.layers;
    const byYr = n => yrReport.overlay12.find(x => x.yrName === n);

    // 第一步：总盘 12 宫逐宫人物解说
    const step1_natal12 = ZiweiAnalysis.PALACE_ORDER.map(pName => {
      const p = getPalace(chart, pName);
      if (!p) return null;
      const trines = ZiweiDesc.trinePalaces(chart, p);
      const trineText = trines.map(t => `${t.baseName}(${majors(t).map(s => s.name).join('、') || '空'})`).join(' · ');
      const muts = ZiweiAnalysis.stemMutagens(chart, p.stem);
      const lu = muts.find(m => m.hua === '禄');
      const ji = muts.find(m => m.hua === '忌');
      const selfList = ZiweiAnalysis.selfMutagens(p).map(x => `${x.star}自化${x.hua}`);
      const sha = pickStars(p, SHA);
      const good = pickStars(p, JI_STARS);
      const mean = (ZiweiDesc.explainPalace(chart, p).find(x => x.kind === 'palace-meaning')?.body || '');
      const starMeans = ZiweiDesc.explainPalace(chart, p).filter(x => x.kind === 'star-meaning').map(x => x.body);

      const spoken = `${p.baseName}（${p.stemBranch}）坐「${majorText(p)}」${good.length ? `，会吉曜(${good.join('、')})` : ''}${sha.length ? `，见煞曜(${sha.join('、')})` : ''}。${starMeans[0] ? starMeans[0] : mean} 宫干飞星：${p.stem}干化禄入「${lu?.palace?.baseName || ''}」、化忌入「${ji?.palace?.baseName || ''}」${selfList.length ? `（另带${selfList.join('、')}）` : ''}。`;

      return {
        palace: p,
        name: p.baseName,
        stemBranch: p.stemBranch,
        isBody: p.isBodyPalace,
        isLaiyin: p.isLaiyin,
        majorStr: majorText(p),
        trineText,
        spoken
      };
    }).filter(Boolean);

    // 第二步：大运五大方向（事业、健康、房地产、爱情、孩子）
    const decPalace = decMap.byName['命宫'];
    const decadeAgeStr = decPalace ? `${decPalace.majorAge}岁` : '';
    const decHitText = targetPalace => {
      if (!targetPalace) return '平稳';
      const hits = [];
      decMap.mutagens.forEach(m => {
        if (m.palace?.branch === targetPalace.branch) hits.push(`大限${m.star}化${m.hua}入`);
        if (m.hua === '忌' && m.clashPalace?.branch === targetPalace.branch) hits.push(`大限${m.star}化忌冲`);
      });
      return hits.length ? hits.join('、') : '四化平稳';
    };

    const step2_decade5 = [
      { key: '事业', icon: '💼', decP: decMap.byName['官禄'], tip: '看大限官禄与大命，决定这十年职场主轴与升迁空间。' },
      { key: '健康', icon: '🩺', decP: decMap.byName['疾厄'], tip: '看大限疾厄与福德，判断这十年体质负担与保养重点。' },
      { key: '房地产', icon: '🏠', decP: decMap.byName['田宅'], tip: '看大限田宅与大财，判断这十年置产、搬迁与蓄财力。' },
      { key: '爱情', icon: '💍', decP: decMap.byName['夫妻'], tip: '看大限夫妻与福德，判断这十年婚恋机会与相处质量。' },
      { key: '孩子', icon: '👶', decP: decMap.byName['子女'], tip: '看大限子女与田宅，判断这十年添丁、亲子互动与合伙缘。' }
    ].map(item => {
      const dp = item.decP;
      const sha = pickStars(dp, SHA);
      const good = pickStars(dp, JI_STARS);
      const hitStr = decHitText(dp);
      return {
        key: item.key,
        icon: item.icon,
        palaceLabel: dp ? `大限${item.key} 叠 本命「${dp.baseName}（${dp.stemBranch}）」` : '',
        stars: majorText(dp),
        aux: `${good.length ? `吉(${good.join('、')})` : ''}${good.length && sha.length ? ' ｜ ' : ''}${sha.length ? `煞(${sha.join('、')})` : ''}` || '辅煞平和',
        fourHua: hitStr,
        reading: `这十年「${item.key}」落在原命盘「${dp?.baseName || ''}」位，星曜见「${majorText(dp)}」，大限四化：${hitStr}。${hitStr.includes('化禄') || hitStr.includes('化权') || hitStr.includes('化科') ? '属于十年中明显发力与收获的重点板块，宜积极把握！' : hitStr.includes('化忌冲') ? '此板块这十年易有波动考验，宁稳勿躁、提前留好防线。' : item.tip}`
      };
    });

    // 第三步：流年详批（以「年命」为核心 + 换工原因 / 结婚与怀孕 / 买屋买车 / 必留意）
    const yrMing = byYr('命宫');
    const jobChange = analyzeJobChangeDetail(chart, yrReport);
    const marriageBaby = analyzeMarriageAndBabyDetail(chart, yrReport);
    const houseCar = analyzeHouseAndCarDetail(chart, yrReport);
    const watchout = answerQuestion(chart, 'watchout', year);

    return {
      year,
      virtualAge: yrReport.virtualAge,
      decadeMeta: {
        ageRange: decadeAgeStr,
        palaceName: decPalace?.baseName || '',
        stemBranch: `${decMap.stem}${decMap.anchorBranch}`,
        fourHua: formatMutagens(decMap.mutagens)
      },
      yearMeta: {
        yrMingPalace: yrMing?.natalName || '',
        yrMingDecade: yrMing?.decName || '',
        stemBranch: `${yrMap.stem}${yrMap.anchorBranch}`,
        majors: yrMing?.majors.join('、') || '空宫',
        fourHua: formatMutagens(yrMap.mutagens),
        isFanYin: yrReport.isFanYin,
        isFuYin: yrReport.isFuYin
      },
      step1_natal12,
      step2_decade5,
      step3_yearlyFocus: {
        jobChange,
        marriageBaby,
        houseCar,
        watchout
      }
    };
  }

  return {
    QUESTIONS,
    answerQuestion,
    buildMasterFlow
  };
})();
