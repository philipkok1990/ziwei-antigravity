/* 排盘核心整合层：封装 iztro，支持阳历/农历排盘、来因宫识别与运限推演。 */
window.Ziwei = (() => {
  function classifyStar(star) {
    if (star.type === 'major' || ZiweiDict.stars.major.includes(star.name)) return 'major';
    if (ZiweiDict.stars.soft.includes(star.name)) return 'soft';
    if (ZiweiDict.stars.tough.includes(star.name)) return 'tough';
    if (star.type === 'soft' || star.type === 'lucun' || star.type === 'tianma') return 'soft';
    if (star.type === 'tough') return 'tough';
    if (star.type === 'adjective') return 'adjective';
    return 'other';
  }

  function calcTimeIndex(timeStr) {
    const [hourStr = '12'] = String(timeStr || '12:00').split(':');
    const hour = Number(hourStr);
    if (Number.isNaN(hour)) return 6;
    if (hour === 0) return 0;
    if (hour === 23) return 12;
    return Math.ceil(hour / 2);
  }

  function createChart(input) {
    if (!window.iztro?.astro) {
      throw new Error('排盘核心 iztro 加载失败，请确认网络可连接 jsDelivr 后刷新页面。');
    }

    const timeIndex = calcTimeIndex(input.time);
    const gender = input.gender === 'male' || input.gender === '男' ? 'male' : 'female';
    const calendarType = input.calendarType === 'lunar' ? 'lunar' : 'solar';

    let engineChart;
    if (calendarType === 'lunar') {
      const y = Number(input.lunarYear);
      const m = Number(input.lunarMonth);
      const d = Number(input.lunarDay);
      const isLeap = Boolean(input.isLeapMonth);
      if (!y || !m || !d) throw new Error('请填写完整的农历年、月、日。');
      engineChart = window.iztro.astro.byLunar(`${y}-${m}-${d}`, timeIndex, gender, isLeap, true, 'zh-CN');
    } else {
      if (!input.date || !input.time) throw new Error('请填写出生日期和时间。');
      const [year, month, day] = input.date.split('-').map(Number);
      engineChart = window.iztro.astro.bySolar(`${year}-${month}-${day}`, timeIndex, gender, true, 'zh-CN');
    }

    const chart = engineChart.toJSON();
    const yearStem = String(chart.chineseDate || '').trim().slice(0, 1);

    const palaces = chart.palaces
      .map(palace => {
        const stem = palace.heavenlyStem;
        const branch = palace.earthlyBranch;
        const isLaiyin = Boolean(yearStem && stem === yearStem && branch !== '子' && branch !== '丑');

        const stars = [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]
          .map(star => ({
            name: star.name,
            type: classifyStar(star),
            brightness: star.brightness || '',
            mutagen: star.mutagen || ''
          }))
          .concat(
            [palace.changsheng12, palace.boshi12, palace.jiangqian12, palace.suiqian12]
              .filter(Boolean)
              .map(name => ({ name, type: 'other', brightness: '', mutagen: '' }))
          );

        return {
          name: `${palace.name}${palace.isBodyPalace ? '-身宫' : ''}`,
          baseName: palace.name,
          isBodyPalace: Boolean(palace.isBodyPalace),
          isLaiyin,
          stem,
          branch,
          stemBranch: `${stem}${branch}`,
          majorAge: palace.decadal.range.join('-'),
          decadalRange: palace.decadal.range,
          minorAges: palace.ages.join(' '),
          stars
        };
      })
      .sort((a, b) => ZiweiDict.branchRing.indexOf(a.branch) - ZiweiDict.branchRing.indexOf(b.branch));

    const birthTransformations = (ZiweiDict.transformations[yearStem] || []).slice();
    const solarDisplay = chart.solarDate || input.date || '';

    const result = {
      input: {
        ...input,
        date: solarDisplay,
        calendarType,
        timeIndex,
        timeLabel: ZiweiDict.timeLabels[timeIndex] || ''
      },
      palaces,
      rawPalaces: chart.palaces,
      solarDate: solarDisplay,
      lunarDate: chart.lunarDate,
      pillars: chart.chineseDate,
      yearStem,
      birthTransformations,
      bureau: chart.fiveElementsClass,
      lifeMaster: chart.soul,
      bodyMaster: chart.body,
      laiyinPalace: palaces.find(p => p.isLaiyin) || null,
      getHoroscope: (date, index = 0) => engineChart.horoscope(date, index).toJSON(),
      explanation: []
    };

    result.explanation = window.ZiweiDesc ? window.ZiweiDesc.explain(result) : [];
    return result;
  }

  return { createChart, calcTimeIndex };
})();
