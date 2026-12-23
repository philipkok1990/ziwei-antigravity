/* 人物档案管理：预设数据 + localStorage 持久化 + JSON 导入导出。 */
window.PersonStore = (() => {
  const STORAGE_KEY = 'ziwei.antigravity.people.v1';
  const LEGACY_KEY = 'ziwei.people.v1';

  const initial = [
    { id: 'guokaixi', name: '郭蒈汐', solarDate: '2021-09-05', time: '11:25', gender: 'female', remark: '2021年辛丑年七月廿九午时' },
    { id: 'lktan', name: 'LK Tan', solarDate: '1979-05-20', time: '21:59', gender: 'male', remark: '1979年己未年四月廿五亥时' },
    { id: 'moseswong', name: 'Moses Wong', solarDate: '2010-12-05', time: '01:38', gender: 'male', remark: '2010年庚寅年十月三十丑时' },
    { id: 'lishuyi', name: '李淑仪', solarDate: '1984-07-20', time: '10:45', gender: 'female', remark: '1984年甲子年六月廿二巳时' },
    { id: 'guofulong', name: '郭福龙', solarDate: '1990-04-24', time: '12:25', gender: 'male', remark: '1990年庚午年三月廿九午时' },
    { id: 'austinchin', name: 'Austin Chin', solarDate: '2008-08-31', time: '15:00', gender: 'male', remark: '2008年戊子年八月初一申时' },
    { id: 'qima', name: '契妈', solarDate: '1973-01-19', time: '14:00', gender: 'female', remark: '1972年壬子年十二月十六未时' }
  ];

  function normalizeGender(g) {
    if (g === '男' || g === 'male') return 'male';
    return 'female';
  }

  function readSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || '[]';
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeSaved(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function all() {
    const saved = readSaved();
    const map = new Map();
    initial.forEach(p => map.set(p.id, { ...p, isPreset: true }));
    saved.forEach(p => {
      const id = p.id || String(Date.now());
      map.set(id, { ...p, id, gender: normalizeGender(p.gender), isPreset: map.has(id) && map.get(id).isPreset });
    });
    return [...map.values()];
  }

  function save(person) {
    const saved = readSaved();
    const id = person.id || (crypto.randomUUID ? crypto.randomUUID() : `p_${Date.now()}`);
    const item = {
      id,
      name: (person.name || '未命名').trim(),
      gender: normalizeGender(person.gender),
      solarDate: person.solarDate || '',
      time: person.time || '12:00',
      remark: person.remark || ''
    };
    const index = saved.findIndex(p => p.id === item.id);
    if (index >= 0) saved[index] = item;
    else saved.push(item);
    writeSaved(saved);
    return item;
  }

  function remove(id) {
    const saved = readSaved().filter(p => p.id !== id);
    writeSaved(saved);
  }

  function exportJson() {
    return JSON.stringify(all().map(({ isPreset, ...rest }) => rest), null, 2);
  }

  function importJson(jsonText) {
    const data = JSON.parse(jsonText);
    if (!Array.isArray(data)) throw new Error('导入格式错误：需要 JSON 数组。');
    const saved = readSaved();
    data.forEach(item => {
      if (!item || (!item.solarDate && !item.date)) return;
      const entry = {
        id: item.id || (crypto.randomUUID ? crypto.randomUUID() : `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        name: item.name || '未命名',
        gender: normalizeGender(item.gender),
        solarDate: item.solarDate || item.date,
        time: item.time || '12:00',
        remark: item.remark || ''
      };
      const idx = saved.findIndex(p => p.id === entry.id);
      if (idx >= 0) saved[idx] = entry;
      else saved.push(entry);
    });
    writeSaved(saved);
  }

  return { all, save, remove, exportJson, importJson };
})();
