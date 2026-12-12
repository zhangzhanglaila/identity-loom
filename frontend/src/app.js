(function () {
  const { useEffect, useMemo, useState, useRef, useCallback } = React;
  const html = htm.bind(React.createElement);

  const API_BASE = 'http://localhost:8000';
  const visibleKinds = ['you', 'provider', 'platform', 'account', 'identifier', 'tag'];

  const translations = {
    zh: {
      appName: '身份图谱',
      searchPlaceholder: '搜索节点',
      searchNext: '下一个匹配 (Enter)',
      searchPrev: '上一个匹配 (Shift+Enter)',
      search: '搜索',
      spider: '蜘蛛网',
      layered: '分层',
      graphView: '图谱',
      listView: '列表',
      addNode: '新增节点',
      addEdge: '新增关系',
      import: '导入/导出',
      toggleView: '切换视图',
      filters: '筛选',
      showDetails: '详情',
      closePanel: '关闭面板',
      languageToggle: 'EN',
      fullGraph: '全部',
      overview: '概览',
      nodes: '节点',
      edges: '关系',
      kinds: '节点类型',
      depth: '深度',
      current: '当前',
      details: '详情',
      selectNodeOrEdge: '请选择节点或关系。',
      edgePrefix: '关系：',
      connections: '关联',
      accounts: '账号',
      name: '名称',
      type: '类型',
      links: '链接',
      noItems: '暂无内容。',
      noConnections: '暂无关联。',
      importGraph: '导入 / 导出',
      exportSection: '导出备份',
      importSection: '导入数据',
      importViaFile: '文件导入',
      importViaText: '直接输入',
      chooseFile: '选择文件',
      dropHint: '或将 JSON / CSV 文件拖到这里',
      json: 'JSON',
      csv: 'CSV',
      close: '关闭',
      editNode: '编辑节点',
      deleteNode: '删除节点',
      edit: '编辑',
      delete: '删除',
      loading: '正在加载本地图谱…',
      loadFailed: '无法读取本地图谱，请先启动后端服务。',
      emptyGraph: '本地图谱暂无数据。',
      noSearchResults: '没有找到匹配节点。',
      searchFailed: '搜索失败，请确认后端服务正常。',
      importAction: '导入',
      exportBackup: '导出备份',
      exportHint: '导出当前全部节点和关系为 JSON 文件，换电脑后在此文件中导入即可完整恢复。',
      exportFailed: '导出失败，请确认后端服务正常。',
      exportHtml: '导出 HTML',
      exportHtmlTitle: '把当前视图导出成一个可以独立打开的网页',
      exportHtmlFailed: '导出 HTML 失败，请刷新页面后重试。',
      exportHtmlMissing: '导出模块未加载，请按 Ctrl + F5 强制刷新后再试。',
      fileLoaded: '已载入文件：',
      fileReadError: '文件读取失败，请重试。',
      nodeIdPrompt: '节点 ID',
      nodeKindPrompt: '节点类型',
      nodeNamePrompt: '节点名称',
      relationshipIdPrompt: '关系 ID',
      sourceNodeIdPrompt: '源节点 ID',
      targetNodeIdPrompt: '目标节点 ID',
      relationTypePrompt: '关系类型',
      graphKindLabels: {
        you: 'YOU',
        provider: '身份源',
        platform: '平台',
        account: '账号',
        identifier: '标识',
        tag: '标签'
      },
      listTabs: {
        connections: '连接',
        accounts: '账号'
      },
      importPlaceholders: {
        json: '{"nodes":[],"relationships":[]}',
        csv: 'record_type,id,source,target,relation_type,name'
      },
      llmImport: 'LLM 导入',
      llmTitle: 'LLM 自然语言导入',
      llmModelOk: '本地模型可用',
      llmModelWarn: '本地模型未运行，将使用规则解析（精度较低，请重点核对）',
      llmEngine: '抽取引擎',
      llmRuleEngine: '规则兜底',
      llmStatusFail: '无法获取 LLM 状态',
      llmSettings: '模型设置',
      llmPreset: '接入预设',
      llmBaseUrl: '接口地址（OpenAI 兼容）',
      llmModelName: '模型名称',
      llmApiKey: 'API Key（可留空）',
      llmApiKeyKeep: '已保存，留空则不修改',
      llmTimeout: '超时（秒）',
      llmAllowRemote: '允许将待解析的身份文本发送到该远程地址',
      llmLocalOk: '当前地址为本机，身份文本不会离开本机。',
      llmRemoteWarn: '警告：你输入的待解析文本（含手机号/邮箱/账号等身份信息）将发送到该服务器，不再受本机隐私保护。',
      llmRemoteBlocked: '该地址为远程服务器。为保护身份数据，需勾选上方选项同意发送后才能使用。',
      llmTest: '测试连接',
      llmTesting: '测试中…',
      llmTestOk: '连接成功',
      llmTestFail: '连接失败',
      llmSave: '保存',
      llmSaving: '保存中…',
      llmSaved: '已保存，立即生效',
      llmSettingsFail: '无法读取模型设置',
      llmExtractFail: '抽取失败',
      llmApplyFail: '写入失败',
      llmExtract: '抽取候选',
      llmExtracting: '抽取中…',
      llmApply: '确认写入图谱',
      llmApplying: '写入中…',
      llmNodesTitle: '候选节点（勾选 = 写入，未勾选的已有节点不会改动）',
      llmRelsTitle: '候选关系（勾选 = 写入，已存在的关系默认不勾）',
      llmNoEntity: '未识别到实体',
      llmNoRel: '未识别到关系',
      llmNew: '新节点',
      llmExisting: '已有',
      llmDup: '已存在',
      llmRelNew: '新增',
      llmChecked: '已勾选',
      llmConf: '置信',
      llmAlignedTo: '对齐到',
      llmKind: '类型',
      llmPlaceholder: '用自然语言描述，例如：\n“我的谷歌账号绑定了 QQ 邮箱和 180 主号”\n“Telegram 用 150 这个号登录”\n“outlook 邮箱是 zhang@outlook.com”',
      llmApplySkipped: '已写入，但有关系因端点缺失或重复被跳过'
    },
    en: {
      appName: 'Identity Web',
      searchPlaceholder: 'Search nodes',
      searchNext: 'Next match (Enter)',
      searchPrev: 'Previous match (Shift+Enter)',
      search: 'Search',
      spider: 'Spider',
      layered: 'Layered',
      graphView: 'Graph',
      listView: 'List',
      addNode: 'Add Node',
      addEdge: 'Add Edge',
      import: 'Import/Export',
      toggleView: 'Toggle View',
      filters: 'Filters',
      showDetails: 'Details',
      closePanel: 'Close panel',
      languageToggle: '中文',
      overview: 'Overview',
      fullGraph: 'Full',
      nodes: 'Nodes',
      edges: 'Edges',
      kinds: 'Kinds',
      depth: 'Depth',
      current: 'Current',
      details: 'Details',
      selectNodeOrEdge: 'Select a node or edge.',
      edgePrefix: 'Edge: ',
      connections: 'Connections',
      accounts: 'Accounts',
      name: 'Name',
      type: 'Type',
      links: 'Links',
      noItems: 'No items.',
      noConnections: 'No connections.',
      importGraph: 'Import / Export',
      exportSection: 'Export backup',
      importSection: 'Import data',
      importViaFile: 'From file',
      importViaText: 'Paste text',
      chooseFile: 'Choose file',
      dropHint: 'or drag a JSON / CSV file here',
      json: 'JSON',
      csv: 'CSV',
      close: 'Close',
      editNode: 'Edit Node',
      deleteNode: 'Delete Node',
      edit: 'Edit',
      delete: 'Delete',
      loading: 'Loading local graph…',
      loadFailed: 'Unable to read the local graph. Start the backend first.',
      emptyGraph: 'The local graph has no data yet.',
      noSearchResults: 'No matching nodes found.',
      searchFailed: 'Search failed. Check that the backend is running.',
      importAction: 'Import',
      exportBackup: 'Export backup',
      exportHint: 'Export all nodes and relationships as a JSON file. Import it here on another computer to fully restore the graph.',
      exportFailed: 'Export failed. Check that the backend is running.',
      exportHtml: 'Export HTML',
      exportHtmlTitle: 'Export the current view as a standalone web page',
      exportHtmlFailed: 'HTML export failed. Refresh the page and try again.',
      exportHtmlMissing: 'Export module not loaded — press Ctrl + F5 to hard-refresh.',
      fileLoaded: 'Loaded file: ',
      fileReadError: 'Failed to read the file. Please try again.',
      nodeIdPrompt: 'Node id',
      nodeKindPrompt: 'Node kind',
      nodeNamePrompt: 'Node name',
      relationshipIdPrompt: 'Relationship id',
      sourceNodeIdPrompt: 'Source node id',
      targetNodeIdPrompt: 'Target node id',
      relationTypePrompt: 'Relation type',
      graphKindLabels: {
        you: 'YOU',
        provider: 'Provider',
        platform: 'Platform',
        account: 'Account',
        identifier: 'Identifier',
        tag: 'Tag'
      },
      listTabs: {
        connections: 'Connections',
        accounts: 'Accounts'
      },
      importPlaceholders: {
        json: '{"nodes":[],"relationships":[]}',
        csv: 'record_type,id,source,target,relation_type,name'
      },
      llmImport: 'LLM Import',
      llmTitle: 'LLM natural-language import',
      llmModelOk: 'Local model online',
      llmModelWarn: 'Local model not running — rule-based parsing (lower accuracy, review carefully)',
      llmEngine: 'Engine',
      llmRuleEngine: 'Rules',
      llmStatusFail: 'Cannot reach LLM status',
      llmSettings: 'Model settings',
      llmPreset: 'Preset',
      llmBaseUrl: 'API base URL (OpenAI-compatible)',
      llmModelName: 'Model name',
      llmApiKey: 'API Key (optional)',
      llmApiKeyKeep: 'Saved — leave blank to keep',
      llmTimeout: 'Timeout (s)',
      llmAllowRemote: 'Allow sending the text to be parsed to this remote address',
      llmLocalOk: 'Local address — the text to be parsed never leaves this machine.',
      llmRemoteWarn: 'Warning: the text you enter (containing phones/emails/accounts) will be sent to that server. Local privacy protection no longer applies.',
      llmRemoteBlocked: 'This is a remote server. To protect your identity data, tick the option above to allow sending.',
      llmTest: 'Test connection',
      llmTesting: 'Testing…',
      llmTestOk: 'Connected',
      llmTestFail: 'Connection failed',
      llmSave: 'Save',
      llmSaving: 'Saving…',
      llmSaved: 'Saved — effective immediately',
      llmSettingsFail: 'Cannot load model settings',
      llmExtractFail: 'Extraction failed',
      llmApplyFail: 'Write failed',
      llmExtract: 'Extract candidates',
      llmExtracting: 'Extracting…',
      llmApply: 'Confirm & write to graph',
      llmApplying: 'Writing…',
      llmNodesTitle: 'Candidate nodes (checked = write; unchecked existing nodes stay untouched)',
      llmRelsTitle: 'Candidate relationships (checked = write; existing ones unchecked by default)',
      llmNoEntity: 'No entity recognized',
      llmNoRel: 'No relationship recognized',
      llmNew: 'New',
      llmExisting: 'Existing',
      llmDup: 'Exists',
      llmRelNew: 'New',
      llmChecked: 'Selected',
      llmConf: 'Conf',
      llmAlignedTo: 'aligned to',
      llmKind: 'kind',
      llmPlaceholder: 'Describe in plain language, e.g.:\n"My Google account binds my QQ mail and my 180 number"\n"Telegram logs in with the 150 number"',
      llmApplySkipped: 'Written, but some relationships were skipped (missing endpoints or duplicates)'
    }
  };

  function createT(locale) {
    const dict = translations[locale] || translations.en;
    return function t(key) {
      return dict[key] || translations.en[key] || key;
    };
  }

  function getKindLabel(locale, kind) {
    const dict = translations[locale] || translations.en;
    return (dict.graphKindLabels && dict.graphKindLabels[kind]) || kind;
  }

  const detailFieldLabels = {
    zh: {
      platform: '平台',
      username: '用户名',
      nickname: '昵称',
      email: '邮箱',
      phone: '手机号',
      uid: 'UID',
      url: '链接',
      status: '状态',
      notes: '备注',
      tags: '标签'
    },
    en: {
      platform: 'Platform',
      username: 'Username',
      nickname: 'Nickname',
      email: 'Email',
      phone: 'Phone',
      uid: 'UID',
      url: 'URL',
      status: 'Status',
      notes: 'Notes',
      tags: 'Tags'
    }
  };

  const relationLabels = {
    login_by: { zh: '登录方式', en: 'Logs in with', zhRev: '用于登录', enRev: 'Used by' },
    binds: { zh: '绑定', en: 'Binds', zhRev: '绑定账号', enRev: 'Bound by' },
    belongs_to: { zh: '属于平台', en: 'Belongs to', zhRev: '旗下账号', enRev: 'Accounts' },
    owns: { zh: '拥有', en: 'Owns', zhRev: '拥有者', enRev: 'Owner' },
    verifies: { zh: '验证', en: 'Verifies', zhRev: '验证', enRev: 'Verifies' },
    registered_by: { zh: '注册于', en: 'Registered by', zhRev: '注册于', enRev: 'Registered by' },
    uses: { zh: '使用', en: 'Uses', zhRev: '使用者', enRev: 'Used by' }
  };

  // reversed: 当前查看的节点处于关系的 target 一端时，使用反向文案
  function formatRelationLabel(locale, relationship, reversed) {
    const raw = relationship?.label || relationship?.relation_type || 'related_to';
    const item = relationLabels[raw];
    if (!item) return raw;
    if (reversed) return item[locale + 'Rev'] || item[locale];
    return item[locale];
  }

  function isUserVisibleRelationship(relationship) {
    const type = relationship?.relation_type || relationship?.label;
    return Boolean(relationship) && !['owns', 'belongs_to', 'context'].includes(type);
  }

  function detailEntries(node, locale) {
    const labels = detailFieldLabels[locale] || detailFieldLabels.en;
    const keys = ['platform', 'username', 'nickname', 'email', 'phone', 'uid', 'url', 'status', 'notes', 'tags'];
    return keys
      .map((key) => [labels[key] || key, node?.[key]])
      .filter(([, value]) => value !== null && value !== undefined && value !== '' && (!Array.isArray(value) || value.length > 0));
  }

  function relationshipEntries(relationship, locale) {
    const entries = [];
    const type = relationship?.label || relationship?.relation_type;
    if (type) entries.push([locale === 'zh' ? '关系' : 'Relation', formatRelationLabel(locale, relationship)]);
    if (relationship?.count > 1) entries.push([locale === 'zh' ? '关联数量' : 'Connections', relationship.count]);
    if (relationship?.status) entries.push([locale === 'zh' ? '状态' : 'Status', relationship.status]);
    if (relationship?.notes) entries.push([locale === 'zh' ? '备注' : 'Notes', relationship.notes]);
    return entries;
  }

  function displayDetailValue(value) {
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object' && value !== null) return JSON.stringify(value);
    return String(value);
  }

  function renderNodeIcon(node, className) {
    const iconUrl = iconUrlForNode(node);
    if (iconUrl) {
      const iconClassName = node?.kind === 'you' ? className + ' is-spidey' : className;
      return html`<img className=${iconClassName} src=${iconUrl} alt="" aria-hidden="true" referrerPolicy="no-referrer" />`;
    }
    return html`<span className=${className + ' is-fallback'} aria-hidden="true">${initialsForNode(node)}</span>`;
  }

  const kindColors = {
    you: '#ff5c7a',
    provider: '#1f2937',
    platform: '#1f2937',
    account: '#ffffff',
    identifier: '#1f2937',
    tag: '#f89d51'
  };

  // 节点画布上的视觉半径（节点循环和连线箭头定位共用，避免两处写不一样）
  function nodeVisualRadius(node) {
    if (node.kind === 'you') return 27;
    if (node.kind === 'provider' || node.kind === 'identifier' || node.kind === 'platform') return 22;
    if (node.kind === 'account') return 17;
    return 13;
  }

  // 关系按类型分色。注意：这里只改"颜色/线宽/虚实/箭头"，不改"亮不亮" ——
  // 亮的判定仍然是原来的 isActiveLink（默认只点亮 YOU 与主账号之间的那批线）。
  // idle = 未点中任何节点时的透明度，刻意压得很低：默认画面仍以"YOU ↔ 主账号"为主，
  // 颜色主要在你点开某个节点、相关连线被点亮时才跳出来。
  const relationshipStyles = {
    // 拥有：YOU → 账号，118 条，结构性噪声，最淡
    owns: { rgb: 'rgba(150, 224, 247, ', idle: 0.13, active: 0.56, width: 0.7 },
    // 属于平台：账号 → 平台
    belongs_to: { rgb: 'rgba(120, 190, 225, ', idle: 0.13, active: 0.50, width: 0.7 },
    // 绑定：账号 → 手机号/邮箱，紫色
    binds: { rgb: 'rgba(199, 146, 234, ', idle: 0.20, active: 0.88, width: 1.0 },
    // 验证：同上但虚线
    verifies: { rgb: 'rgba(199, 146, 234, ', idle: 0.17, active: 0.80, width: 0.9, dash: [4, 4] },
    // 用某账号登录：橙色 + 箭头（方向有语义：被登录的服务 → 用来登录的账号）
    // 橙色在深底上比紫色更跳，所以同一个观感下橙色要比紫色低一点
    login_by: { rgb: 'rgba(255, 184, 107, ', idle: 0.16, active: 0.95, width: 1.2, arrow: true },
    registered_by: { rgb: 'rgba(148, 163, 184, ', idle: 0.14, active: 0.6, width: 0.8 },
    uses: { rgb: 'rgba(148, 163, 184, ', idle: 0.14, active: 0.6, width: 0.8 },
    default: { rgb: 'rgba(150, 224, 247, ', idle: 0.14, active: 0.56, width: 0.7 }
  };

  const spideyAvatarUrl = '/assets/spider-theme/spidey-x-avatar.jpg';

  function svgDataUrl(svg) {
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function textIcon(bgColor, text, fontSize) {
    const fs = fontSize || (text.length > 3 ? 28 : text.length > 2 ? 34 : 44);
    const y = fs > 40 ? 80 : fs > 30 ? 76 : 72;
    return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${bgColor}"/><text x="64" y="${y}" text-anchor="middle" font-family="Arial, 'Microsoft YaHei', sans-serif" font-size="${fs}" font-weight="700" fill="#ffffff">${text}</text></svg>`);
  }

  const platformIcons = {
    google: 'https://cdn.simpleicons.org/google/ffffff',
    '谷歌': 'https://cdn.simpleicons.org/google/ffffff',
    github: 'https://cdn.simpleicons.org/github/ffffff',
    wechat: 'https://cdn.simpleicons.org/wechat/ffffff',
    '微信': 'https://cdn.simpleicons.org/wechat/ffffff',
    qq: 'https://cdn.simpleicons.org/qq/ffffff',
    '腾讯qq': 'https://cdn.simpleicons.org/qq/ffffff',
    douyin: 'https://cdn.simpleicons.org/tiktok/ffffff',
    '抖音': 'https://cdn.simpleicons.org/tiktok/ffffff',
    tiktok: 'https://cdn.simpleicons.org/tiktok/ffffff',
    bilibili: 'https://cdn.simpleicons.org/bilibili/ffffff',
    '哔哩哔哩': 'https://cdn.simpleicons.org/bilibili/ffffff',
    xiaohongshu: 'https://cdn.simpleicons.org/xiaohongshu/ffffff',
    '小红书': 'https://cdn.simpleicons.org/xiaohongshu/ffffff',
    taobao: 'https://cdn.simpleicons.org/taobao/ffffff',
    '淘宝': 'https://cdn.simpleicons.org/taobao/ffffff',
    jd: 'https://cdn.simpleicons.org/jd/ffffff',
    '京东': 'https://cdn.simpleicons.org/jd/ffffff',
    steam: 'https://cdn.simpleicons.org/steam/ffffff',
    discord: 'https://cdn.simpleicons.org/discord/ffffff',
    telegram: 'https://cdn.simpleicons.org/telegram/ffffff',
    cloudflare: 'https://cdn.simpleicons.org/cloudflare/ffffff',
    docker: 'https://cdn.simpleicons.org/docker/ffffff',
    postman: 'https://cdn.simpleicons.org/postman/ffffff',
    redis: 'https://cdn.simpleicons.org/redis/ffffff',
    neo4j: 'https://cdn.simpleicons.org/neo4j/ffffff',
    cisco: 'https://cdn.simpleicons.org/cisco/ffffff',
    codeforces: 'https://cdn.simpleicons.org/codeforces/ffffff',
    deepseek: 'https://cdn.simpleicons.org/deepseek/ffffff',
    leetcode: 'https://cdn.simpleicons.org/leetcode/ffffff',
    minimax: 'https://cdn.simpleicons.org/minimax/ffffff',
    apifox: 'https://cdn.simpleicons.org/apifox/ffffff',
    alipay: 'https://cdn.simpleicons.org/alipay/ffffff',
    huawei: 'https://cdn.simpleicons.org/huawei/ffffff',
    xiaomi: 'https://cdn.simpleicons.org/xiaomi/ffffff',
    baidu: 'https://cdn.simpleicons.org/baidu/ffffff',
    csdn: 'https://cdn.simpleicons.org/csdn/ffffff'
  };

  const localPlatformIcons = {
    qq: svgDataUrl('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#12b7f5"/><circle cx="46" cy="52" r="14" fill="#ffffff"/><circle cx="82" cy="52" r="14" fill="#ffffff"/><ellipse cx="64" cy="79" rx="30" ry="12" fill="#ffffff"/><path d="M39 66c4-18 14-28 25-28s21 10 25 28" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/></svg>'),
    tencentqq: svgDataUrl('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#12b7f5"/><circle cx="46" cy="52" r="14" fill="#ffffff"/><circle cx="82" cy="52" r="14" fill="#ffffff"/><ellipse cx="64" cy="79" rx="30" ry="12" fill="#ffffff"/><path d="M39 66c4-18 14-28 25-28s21 10 25 28" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/></svg>'),
    microsoftoutlook: svgDataUrl('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0f6cbd"/><rect x="22" y="30" width="84" height="68" rx="12" fill="#ffffff"/><path d="M28 42l36 24 36-24" fill="none" stroke="#0f6cbd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 86l28-20 8 6 36-26" fill="none" stroke="#0f6cbd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="92" cy="48" r="16" fill="#0f6cbd"/><text x="92" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#ffffff">O</text></svg>'),
    outlook: svgDataUrl('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0f6cbd"/><rect x="22" y="30" width="84" height="68" rx="12" fill="#ffffff"/><path d="M28 42l36 24 36-24" fill="none" stroke="#0f6cbd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 86l28-20 8 6 36-26" fill="none" stroke="#0f6cbd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="92" cy="48" r="16" fill="#0f6cbd"/><text x="92" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#ffffff">O</text></svg>'),
    wust: textIcon('#1e5aa8', '武科'),
    '武科大': textIcon('#1e5aa8', '武科'),
    '武科大助手': textIcon('#1e5aa8', '助手'),
    '武科大acm': textIcon('#1e5aa8', 'ACM', 36),
    server: textIcon('#4a5568', 'Server', 30),
    '服务器': textIcon('#4a5568', '服务器', 30),
    '服务器监控': textIcon('#4a5568', '监控'),
    database: textIcon('#336791', 'DB'),
    '数据库': textIcon('#336791', '数据库', 30),
    '微信小程序': textIcon('#07c160', '小程序', 32),
    wechatminiapp: textIcon('#07c160', '小程序', 32),
    doubao: textIcon('#3370ff', '豆包'),
    '豆包': textIcon('#3370ff', '豆包'),
    quark: textIcon('#0066ff', '夸克'),
    '夸克': textIcon('#0066ff', '夸克'),
    netease: textIcon('#e60012', '163'),
    '网易': textIcon('#e60012', '网易'),
    '163': textIcon('#e60012', '163'),
    tencent: textIcon('#0052d9', '腾讯'),
    '腾讯': textIcon('#0052d9', '腾讯'),
    aliyun: textIcon('#ff6a00', '阿里云', 30),
    '阿里云': textIcon('#ff6a00', '阿里云', 30),
    amap: textIcon('#00b4ff', '高德'),
    '高德': textIcon('#00b4ff', '高德'),
    baidumap: textIcon('#2932e1', '地图'),
    '百度地图': textIcon('#2932e1', '地图'),
    baiduzhidao: textIcon('#2932e1', '知道'),
    '百度知道': textIcon('#2932e1', '知道'),
    chsi: textIcon('#2b5fb8', '学信'),
    '学信网': textIcon('#2b5fb8', '学信'),
    chinamobile: textIcon('#0085d0', '移动'),
    '中国移动': textIcon('#0085d0', '移动'),
    icbc: textIcon('#c8161d', '工行'),
    '工商银行': textIcon('#c8161d', '工行'),
    unionpay: textIcon('#e60012', '闪付'),
    '云闪付': textIcon('#e60012', '闪付'),
    '国家反诈中心': textIcon('#d4302c', '反诈', 32),
    '智慧团建': textIcon('#e60012', '团建'),
    zhihuituangjian: textIcon('#e60012', '团建'),
    chaoxing: textIcon('#1d6dd1', '超星'),
    '超星': textIcon('#1d6dd1', '超星'),
    xueyinonline: textIcon('#0066cc', '学银'),
    '学银在线': textIcon('#0066cc', '学银'),
    ulearning: textIcon('#0099ff', '优学'),
    '优学院': textIcon('#0099ff', '优学'),
    eudic: textIcon('#ff6600', '欧路'),
    '欧路词典': textIcon('#ff6600', '欧路'),
    saikr: textIcon('#ff6600', '赛氪'),
    '赛氪': textIcon('#ff6600', '赛氪'),
    ezviz: textIcon('#0099ff', '萤石'),
    '萤石': textIcon('#0099ff', '萤石'),
    '鲨鱼记账': textIcon('#00b4ff', '鲨鱼'),
    shayuzhangdan: textIcon('#00b4ff', '鲨鱼'),
    '一元机场': textIcon('#667eea', '机场'),
    ygcloud: textIcon('#667eea', '机场'),
    '领航网盘': textIcon('#3370ff', '领航'),
    lanzou: textIcon('#3370ff', '领航'),
    '大学搜题酱': textIcon('#ff6600', '搜题'),
    soujiao: textIcon('#ff6600', '搜题'),
    '希冀': textIcon('#0099ff', '希冀'),
    hduhelp: textIcon('#0099ff', '希冀'),
    '四级': textIcon('#1e5aa8', '四级'),
    '湖北文旅': textIcon('#1e5aa8', '文旅'),
    '白描': textIcon('#4a5568', '白描'),
    baimiao: textIcon('#4a5568', '白描'),
    '智慧树': textIcon('#0099ff', '智慧树', 30),
    zhihuishu: textIcon('#0099ff', '智慧树', 30),
    '优课': textIcon('#0099ff', '优课'),
    uclass: textIcon('#0099ff', '优课'),
    '睿抗': textIcon('#4a5568', '睿抗'),
    vjudge: textIcon('#4a5568', '睿抗'),
    '刘阳下载器': textIcon('#3370ff', '下载'),
    liuyang: textIcon('#3370ff', '下载'),
    '硅基流动': textIcon('#0066ff', '硅基'),
    siliconflow: textIcon('#0066ff', '硅基'),
    pin: textIcon('#bd081c', 'PIN', 36),
    oj: textIcon('#4a5568', 'OJ', 36),
    pta: textIcon('#4a5568', 'PTA', 32),
    neea: textIcon('#1e5aa8', 'NEEA', 28),
    wsl: textIcon('#0078d4', 'WSL', 36),
    wifi: textIcon('#0099ff', 'WiFi', 36),
    mac: textIcon('#555555', 'Mac', 38),
    xshell: textIcon('#4a5568', 'XSh', 36),
    vmware: textIcon('#607078', 'VM', 40),
    cpolar: textIcon('#4a5568', 'cpolar', 28),
    pika: textIcon('#ff6b6b', 'pika', 32),
    trae: textIcon('#000000', 'TRAE', 32),
    codex: textIcon('#10a37f', 'Codex', 28),
    claudecode: textIcon('#d97757', 'CC', 44),
    claude: textIcon('#d97757', 'Claude', 28),
    elastic: textIcon('#005571', 'ES', 40),
    fastgpt: textIcon('#0066ff', 'FGPT', 32),
    goodnotes: textIcon('#ff6b6b', 'GN', 44),
    anythingllm: textIcon('#6c5ce7', 'ALLM', 28),
    oneapi: textIcon('#0099ff', '1API', 32),
    aihubmix: textIcon('#6c5ce7', 'AIHub', 28),
    modelscope: textIcon('#ff6a00', 'ModelScope', 22),
    huggingface: textIcon('#ffd21e', 'HF', 44),
    openai: textIcon('#10a37f', 'OpenAI', 26),
    chatgpt: textIcon('#10a37f', 'ChatGPT', 24),
    anger: textIcon('#4a5568', 'anger', 28),
    clustrmaps: textIcon('#4a5568', 'CM', 40),
    doc2markdown: textIcon('#4a5568', 'd2m', 36),
    freenote: textIcon('#4a5568', 'freenote', 24),
    ipinfo: textIcon('#4a5568', 'ipinfo', 26),
    jable: textIcon('#4a5568', 'Jable', 28),
    taonga: textIcon('#4a5568', 'Taonga', 26),
    terabox: textIcon('#4a5568', 'TeraBox', 24),
    usatoday: textIcon('#4a5568', 'USA', 36),
    x: textIcon('#000000', 'X', 52),
    serpapi: textIcon('#4a5568', 'SerpAPI', 24),
    tavily: textIcon('#4a5568', 'Tavily', 26)
  };

  const iconAliases = {
    tencentqq: 'qq',
    '腾讯qq': 'qq',
    qqmail: 'qq',
    'qq邮箱': 'qq',
    qqmailcom: 'qq',
    microsoftoutlook: 'outlook',
    outlookmail: 'outlook',
    outlookcom: 'outlook',
    office365: 'outlook',
    microsoft365: 'outlook',
    hotmail: 'outlook',
    live: 'outlook'
  };

  const platformDomains = {
    apple: 'apple.com',
    '苹果': 'apple.com',
    microsoft: 'microsoft.com',
    '微软': 'microsoft.com',
    email: 'mail.google.com',
    '邮箱': 'mail.google.com',
    phone: 'phonepe.com',
    '手机号': 'phonepe.com',
    outlook: 'outlook.live.com',
    gmail: 'mail.google.com',
    googlemail: 'mail.google.com',
    chatgpt: 'openai.com',
    openai: 'openai.com',
    codex: 'openai.com',
    claude: 'anthropic.com',
    claudecode: 'anthropic.com',
    wechat: 'weixin.qq.com',
    '微信': 'weixin.qq.com',
    '微信小程序': 'mp.weixin.qq.com',
    // 常用平台补全：这几个之前只配了图标 CDN，CDN 被墙/限流时会退成"首字母"
    google: 'google.com',
    '谷歌': 'google.com',
    github: 'github.com',
    qq: 'qq.com',
    telegram: 'telegram.org',
    douyin: 'douyin.com',
    '抖音': 'douyin.com',
    tiktok: 'douyin.com',
    bilibili: 'bilibili.com',
    '哔哩哔哩': 'bilibili.com',
    huawei: 'huawei.com',
    '华为': 'huawei.com',
    gemini: 'gemini.google.com',
    leetcode: 'leetcode.com',
    bcu: 'bcu.ac.uk',
    aixj: 'aixj.vip',
    '四级': 'neea.edu.cn',
    tencent: 'tencent.com',
    '腾讯': 'tencent.com',
    netease: '163.com',
    '网易': '163.com',
    aliyun: 'aliyun.com',
    '阿里云': 'aliyun.com',
    baidumap: 'map.baidu.com',
    '百度地图': 'map.baidu.com',
    baiduzhidao: 'zhidao.baidu.com',
    '百度知道': 'zhidao.baidu.com',
    chinamobile: '10086.cn',
    '中国移动': '10086.cn',
    unionpay: 'unionpay.com',
    '云闪付': 'unionpay.com',
    icbc: 'icbc.com.cn',
    '工商银行': 'icbc.com.cn',
    amap: 'amap.com',
    '高德': 'amap.com',
    chsi: 'chsi.com.cn',
    '学信网': 'chsi.com.cn',
    xueyinonline: 'xueyinonline.com',
    '学银在线': 'xueyinonline.com',
    ulearning: 'ulearning.cn',
    '优学院': 'ulearning.cn',
    uclass: 'uclass.com.cn',
    '优课': 'uclass.com.cn',
    wust: 'wust.edu.cn',
    '武科大': 'wust.edu.cn',
    acmwust: 'acm.wust.edu.cn',
    '武科大acm': 'acm.wust.edu.cn',
    '武科大助手': 'wust.edu.cn',
    eudic: 'eudic.net',
    '欧路词典': 'eudic.net',
    baimiaoapp: 'baimiaoapp.com',
    '白描': 'baimiaoapp.com',
    doubao: 'doubao.com',
    '豆包': 'doubao.com',
    chaoxing: 'chaoxing.com',
    '超星': 'chaoxing.com',
    zhihuishu: 'zhihuishu.com',
    '智慧树': 'zhihuishu.com',
    zyh365: 'zyh365.com',
    '志愿汇': 'zyh365.com',
    saikr: 'saikr.com',
    '赛氪': 'saikr.com',
    ezviz: 'ezviz.com',
    '萤石': 'ezviz.com',
    lanzou: 'lanzou.com',
    '领航网盘': 'lanzou.com',
    ygcloud: 'yg.cloud',
    '一元机场': 'yg.cloud',
    ceair: 'ceair.com',
    '东方航空': 'ceair.com',
    '国家反诈中心': '12321.cn',
    elastic: 'elastic.co',
    fastgpt: 'fastgpt.io',
    goodnotes: 'goodnotes.com',
    soujiao: 'soujiao.com',
    '大学搜题酱': 'soujiao.com',
    quark: 'quark.cn',
    '夸克': 'quark.cn',
    xiaomi: 'mi.com',
    '小米': 'mi.com',
    hduhelp: 'hduhelp.com',
    '希冀': 'hduhelp.com',
    alipay: 'alipay.com',
    '支付宝': 'alipay.com',
    database: 'database.org',
    '数据库': 'database.org',
    localhost: 'localhost',
    '服务器': 'localhost',
    '服务器监控': 'localhost',
    vjudge: 'vjudge.net',
    '睿抗': 'vjudge.net',
    siliconflow: 'siliconflow.cn',
    '硅基流动': 'siliconflow.cn',
    shayuzhangdan: 'shayuzhangdan.com',
    '鲨鱼记账': 'shayuzhangdan.com',
    aihubmix: 'aihubmix.com',
    anythingllm: 'anythingllm.com',
    apifox: 'apifox.com',
    csdn: 'csdn.net',
    cisco: 'cisco.com',
    claudecode: 'anthropic.com',
    cloudflare: 'cloudflare.com',
    codeforces: 'codeforces.com',
    deepseek: 'deepseek.com',
    docker: 'docker.com',
    jable: 'jable.tv',
    mac: 'apple.com',
    minimax: 'minimax.chat',
    neea: 'neea.edu.cn',
    neo4j: 'neo4j.com',
    oj: 'oj.com',
    oneapi: 'oneapi.dev',
    pin: 'pinterest.com',
    pta: 'pta.pku.edu.cn',
    pornhub: 'pornhub.com',
    postman: 'postman.com',
    redis: 'redis.io',
    serpapi: 'serpapi.com',
    steam: 'steampowered.com',
    trae: 'trae.ai',
    taonga: 'taonga.com',
    tavily: 'tavily.com',
    terabox: 'terabox.com',
    usatoday: 'usatoday.com',
    unipus: 'unipus.cn',
    vmware: 'vmware.com',
    wsl: 'microsoft.com',
    wifi: 'wifi.org',
    x: 'x.com',
    xshell: 'netsarang.com',
    anger: 'github.com',
    clustrmaps: 'clustrmaps.com',
    cpolar: 'cpolar.com',
    doc2markdown: 'doc2markdown.com',
    freenote: 'freenote.com',
    ipinfo: 'ipinfo.io',
    pika: 'pika.art',
    vercel: 'vercel.com',
    huggingface: 'huggingface.co',
    modelscope: 'modelscope.cn'
  };

  function faviconUrlForDomain(domain) {
    return domain ? `https://www.google.com/s2/favicons?sz=128&domain_url=https://${domain}` : null;
  }

  function normalizeIconKey(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[\s_./-]+/g, '');
  }

  function resolvedIconKey(value) {
    const key = normalizeIconKey(value);
    return iconAliases[key] || key;
  }

  // 图标候选按优先级排列：官方 favicon（带品牌色）→ 内置 SVG → 图标 CDN。
  // 旧实现只返回一个 URL，且 CDN（simpleicons）被墙/限流时直接退回"首字母"，
  // 于是微信这类没有内置 SVG 的平台永远拿不到绿色图标。
  function iconCandidatesForNode(node) {
    if (!node) return [];
    if (node.kind === 'you') return [spideyAvatarUrl];
    if (node.kind !== 'provider' && node.kind !== 'platform' && node.kind !== 'account') return [];
    const key = resolvedIconKey(node.platform || node.name);
    const candidates = [];
    const domain = platformDomains[key];
    if (domain) candidates.push(faviconUrlForDomain(domain));
    if (localPlatformIcons[key]) candidates.push(localPlatformIcons[key]);
    if (platformIcons[key]) candidates.push(platformIcons[key]);
    return candidates;
  }

  function iconUrlForNode(node) {
    return iconCandidatesForNode(node)[0] || null;
  }

  function initialsForNode(node) {
    const label = String(node?.platform || node?.name || node?.id || '?').trim();
    return label.slice(0, 2).toUpperCase();
  }

  function accountGroupKey(node) {
    const platform = normalizeIconKey(node?.platform);
    if (platform) return platform;
    const fallback = normalizeIconKey(node?.id || node?.name);
    return fallback ? 'account-' + fallback : 'unknown';
  }

  function accountGroupLabel(node) {
    return String(node?.platform || node?.display_name || node?.name || node?.id || 'Account').trim();
  }

  function buildOverviewGraph(graph) {
    const sourceNodes = graph?.nodes || [];
    const sourceRelationships = graph?.relationships || [];
    const nodeById = new Map(sourceNodes.map((node) => [node.id, node]));
    const accountPlatformNames = new Map();
    const accountGroups = new Map();
    const accountToGroup = new Map();

    sourceRelationships
      .filter((relationship) => (relationship.relation_type || relationship.label) === 'belongs_to')
      .forEach((relationship) => {
        const sourceNode = nodeById.get(relationship.source);
        const targetNode = nodeById.get(relationship.target);
        if (sourceNode?.kind === 'account' && targetNode) {
          accountPlatformNames.set(sourceNode.id, targetNode.display_name || targetNode.name || targetNode.platform || targetNode.id);
        }
        if (targetNode?.kind === 'account' && sourceNode) {
          accountPlatformNames.set(targetNode.id, sourceNode.display_name || sourceNode.name || sourceNode.platform || sourceNode.id);
        }
      });

    sourceNodes.filter((node) => node.kind === 'account').forEach((account) => {
      const platformName = account.platform || accountPlatformNames.get(account.id);
      const key = normalizeIconKey(platformName) || accountGroupKey(account);
      if (!accountGroups.has(key)) {
        const label = String(platformName || accountGroupLabel(account)).trim();
        accountGroups.set(key, {
          id: 'platform-group:' + key,
          kind: 'platform',
          synthetic: true,
          name: label,
          display_name: label,
          platform: platformName || label,
          memberCount: 0,
          members: []
        });
      }
      const group = accountGroups.get(key);
      group.members.push(account);
      group.memberCount += 1;
    });

    // 多账号平台：平台与成员账号都显示（平台→账号→绑定/登录）；单账号平台折叠成一个点
    const expandedMembers = new Set();
    accountGroups.forEach((group) => {
      group.members.forEach((member) => {
        if (group.memberCount > 1) {
          expandedMembers.add(member.id);
        } else {
          accountToGroup.set(member.id, group.id);
        }
      });
    });

    const visibleRelationships = sourceRelationships.filter(isUserVisibleRelationship);
    const participatingIds = new Set();
    visibleRelationships.forEach((relationship) => {
      participatingIds.add(relationship.source);
      participatingIds.add(relationship.target);
    });

    const nodes = sourceNodes
      .filter((node) => {
        if (node.kind === 'platform' || node.kind === 'tag') return false;
        if (node.kind === 'account') return expandedMembers.has(node.id);
        if (node.kind === 'you') return true;
        return participatingIds.has(node.id);
      })
      .map((node) => ({ ...node, overviewMember: expandedMembers.has(node.id) }));
    nodes.push(...accountGroups.values());

    const nodeIds = new Set(nodes.map((node) => node.id));
    const relationshipMap = new Map();
    const pushOverviewLink = (source, target, relationType, raw) => {
      if (!nodeIds.has(source) || !nodeIds.has(target) || source === target) return;
      const key = [source, target, relationType].sort().join('::');
      if (!relationshipMap.has(key)) {
        relationshipMap.set(key, {
          id: 'overview-link:' + relationshipMap.size,
          source,
          target,
          relation_type: relationType,
          label: (raw && raw.label) || relationType,
          count: 0,
          member_ids: []
        });
      }
      const aggregated = relationshipMap.get(key);
      aggregated.count += 1;
      if (raw) aggregated.member_ids.push({ source: raw.source, target: raw.target });
    };
    visibleRelationships.forEach((relationship) => {
      const source = accountToGroup.get(relationship.source) || relationship.source;
      const target = accountToGroup.get(relationship.target) || relationship.target;
      pushOverviewLink(source, target, relationship.relation_type || relationship.label || 'related_to', relationship);
    });
    // 多账号平台补 平台组→成员账号 的层级连线
    accountGroups.forEach((group) => {
      if (group.memberCount > 1) {
        group.members.forEach((member) => pushOverviewLink(group.id, member.id, 'belongs_to', null));
      }
    });

    return {
      nodes,
      relationships: [...relationshipMap.values()]
    };
  }

  async function request(path, options = {}) {
    const response = await fetch(API_BASE + path, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    if (!response.ok) {
      let detail = '';
      try {
        const j = await response.json();
        detail = j && j.detail ? String(j.detail) : '';
      } catch (e) { /* 忽略非 JSON 响应体 */ }
      throw new Error('Request failed: ' + response.status + (detail ? ' - ' + detail : ''));
    }
    return response.json();
  }

  function getOverview(limit) {
    return request('/api/graph/overview?limit=' + (limit || 500));
  }

  function searchNodes(query) {
    return request('/api/search?q=' + encodeURIComponent(query));
  }

  function getNeighbors(nodeId, depth) {
    return request('/api/nodes/' + encodeURIComponent(nodeId) + '/neighbors?depth=' + (depth || 1));
  }

  function createNode(payload) {
    return request('/api/nodes', { method: 'POST', body: JSON.stringify(payload) });
  }

  function createRelationship(payload) {
    return request('/api/relationships', { method: 'POST', body: JSON.stringify(payload) });
  }

  function updateNode(nodeId, payload) {
    return request('/api/nodes/' + encodeURIComponent(nodeId), { method: 'PATCH', body: JSON.stringify(payload) });
  }

  function deleteNode(nodeId) {
    return request('/api/nodes/' + encodeURIComponent(nodeId), { method: 'DELETE' });
  }

  function importJson(payload) {
    return request('/api/import/json', { method: 'POST', body: JSON.stringify(payload) });
  }

  function importCsv(csvText) {
    return request('/api/import/csv', { method: 'POST', body: JSON.stringify({ csv_text: csvText }) });
  }

  function getLlmStatus() {
    return request('/api/llm/status');
  }

  function extractWithLlm(text) {
    return request('/api/llm/extract', { method: 'POST', body: JSON.stringify({ text }) });
  }

  function applyLlmChanges(payload) {
    return request('/api/llm/apply', { method: 'POST', body: JSON.stringify(payload) });
  }

  function getLlmSettings() {
    return request('/api/llm/settings');
  }

  function saveLlmSettings(payload) {
    return request('/api/llm/settings', { method: 'PUT', body: JSON.stringify(payload) });
  }

  function testLlmSettings(payload) {
    return request('/api/llm/settings/test', { method: 'POST', body: JSON.stringify(payload) });
  }

  // 触发浏览器下载一段文本（HTML / JSON 共用）
  function downloadTextFile(text, filename, mime) {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function localDateParts() {
    const now = new Date();
    const pad = (v) => String(v).padStart(2, '0');
    const date = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const time = pad(now.getHours()) + ':' + pad(now.getMinutes());
    return { date: date, time: time, label: date + ' ' + time };
  }

  // 没有画布坐标时（比如在列表视图里导出）用的兜底布局：YOU 居中，其余按类型分环
  function radialFallbackPositions(nodes) {
    const cx = 600;
    const cy = 400;
    const positions = {};
    const rings = [
      { kinds: ['provider', 'platform', 'identifier'], radius: 210 },
      { kinds: ['account'], radius: 330 },
      { kinds: ['tag'], radius: 400 }
    ];
    nodes.filter((node) => node.kind === 'you').forEach((node) => {
      positions[node.id] = { x: cx, y: cy };
    });
    rings.forEach((ring) => {
      const list = nodes
        .filter((node) => ring.kinds.includes(node.kind))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));
      list.forEach((node, index) => {
        const angle = (index / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2;
        positions[node.id] = {
          x: cx + Math.cos(angle) * ring.radius,
          y: cy + Math.sin(angle) * ring.radius
        };
      });
    });
    return positions;
  }

  // 下载全量图谱备份 JSON,文件名带当天日期
  async function downloadBackup() {
    const response = await fetch(API_BASE + '/api/export/json');
    if (!response.ok) throw new Error('Export failed: ' + response.status);
    const blob = await response.blob();
    const stamp = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'identity-loom-backup-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function dedupeById(items) {
    const map = new Map();
    for (const item of items) map.set(item.id, item);
    return [...map.values()];
  }

  function nodeLabel(node) {
    return node?.username || node?.display_name || node?.name || node?.id || '';
  }

  function Toolbar(props) {
    const q = props.query;
    const onQueryChange = props.onQueryChange;
    const onSearch = props.onSearch;
    const onToggleLayout = props.onToggleLayout;
    const layoutMode = props.layoutMode;
    const displayMode = props.displayMode;
    const onToggleDisplayMode = props.onToggleDisplayMode;
    const viewMode = props.viewMode;
    const onToggleView = props.onToggleView;
    const locale = props.locale;
    const onToggleLanguage = props.onToggleLanguage;
    const t = props.t;
    const onAddNode = props.onAddNode;
    const onAddRelationship = props.onAddRelationship;
    const onImport = props.onImport;
    const onExportHtml = props.onExportHtml;
    const onLlmImport = props.onLlmImport;
    const onToggleSidebar = props.onToggleSidebar;
    const isSidebarOpen = props.isSidebarOpen;
    const searchMessage = props.searchMessage;
    const searchTotal = props.searchTotal || 0;
    const searchIndex = props.searchIndex;

    return html`
      <div className="toolbar">
        <div className="toolbar__brand">${t('appName')}</div>
        <input
          className="toolbar__search"
          value=${q}
          onInput=${(e) => onQueryChange(e.target.value)}
          onKeyDown=${(e) => {
            if (e.key === 'Enter') { e.preventDefault(); onSearch(e.shiftKey ? -1 : 1); }
          }}
          placeholder=${t('searchPlaceholder')}
          title=${t('searchNext') + ' / ' + t('searchPrev')}
        />
        ${searchMessage ? html`<span className="toolbar__search-message">${searchMessage}</span>` : null}
        ${searchTotal > 0 ? html`
          <div className="toolbar__search-nav">
            <button type="button" className="toolbar__search-step" title=${t('searchPrev')}
              onClick=${() => onSearch(-1)}>‹</button>
            <span className="toolbar__search-count">${searchIndex + 1}/${searchTotal}</span>
            <button type="button" className="toolbar__search-step" title=${t('searchNext')}
              onClick=${() => onSearch(1)}>›</button>
          </div>` : null}
        <button className="toolbar__button" onClick=${() => onSearch(1)}>${t('search')}</button>
        <button className="toolbar__button" onClick=${onToggleLayout}>${layoutMode === 'spider' ? t('spider') : t('layered')}</button>
        <button className="toolbar__button" onClick=${onToggleView}>${viewMode === 'graph' ? t('graphView') : t('listView')}</button>
        <button
          className=${'toolbar__button toolbar__button--icon ' + (isSidebarOpen ? 'is-active' : '')}
          onClick=${onToggleSidebar}
          title=${t('filters')}
          aria-label=${t('filters')}
        >☰</button>
        <button className="toolbar__button" onClick=${onAddNode}>${t('addNode')}</button>
        <button className="toolbar__button" onClick=${onAddRelationship}>${t('addEdge')}</button>
        <button className="toolbar__button" onClick=${onImport}>${t('import')}</button>
        <button className="toolbar__button" onClick=${onExportHtml} title=${t('exportHtmlTitle')}>${t('exportHtml')}</button>
        <button className="toolbar__button" onClick=${onLlmImport}>${t('llmImport')}</button>
        <button className="toolbar__button toolbar__button--language" onClick=${onToggleLanguage} lang=${locale === 'zh' ? 'en' : 'zh'}>${t('languageToggle')}</button>
      </div>
    `;
  }

  function isConnectionNode(node) {
    return node && (node.kind === 'provider' || node.kind === 'platform' || node.kind === 'identifier');
  }

  function ListView(props) {
    const nodes = props.nodes || [];
    const relationships = props.relationships || [];
    const selectedId = props.selectedId;
    const onSelectNode = props.onSelectNode;
    const locale = props.locale;
    const t = props.t;
    const [tab, setTab] = useState('connections');

    const connections = nodes.filter(isConnectionNode);
    const accounts = nodes.filter((node) => node.kind === 'account');

    const linkedAccountsForConnection = (connectionId) =>
      relationships
        .filter((rel) => rel.source === connectionId || rel.target === connectionId)
        .map((rel) => {
          const otherId = rel.source === connectionId ? rel.target : rel.source;
          return nodes.find((node) => node.id === otherId);
        })
        .filter(Boolean)
        .filter((node) => node.kind === 'account');

    const linkedConnectionsForAccount = (accountId) =>
      relationships
        .filter((rel) => rel.source === accountId || rel.target === accountId)
        .map((rel) => {
          const otherId = rel.source === accountId ? rel.target : rel.source;
          return nodes.find((node) => node.id === otherId);
        })
        .filter(Boolean)
        .filter(isConnectionNode);

    const activeItems = tab === 'connections' ? connections : accounts;

    return html`
      <div className="list-view">
        <div className="list-view__tabs">
          <button className=${'list-view__tab ' + (tab === 'connections' ? 'is-active' : '')} onClick=${() => setTab('connections')}>
            ${t('listTabs').connections} (${connections.length})
          </button>
          <button className=${'list-view__tab ' + (tab === 'accounts' ? 'is-active' : '')} onClick=${() => setTab('accounts')}>
            ${t('listTabs').accounts} (${accounts.length})
          </button>
        </div>
        <div className="list-view__header">
          <div>${t('name')}</div>
          <div>${t('type')}</div>
          <div className="list-view__header-right">${t('links')}</div>
        </div>
        <div className="list-view__body">
          ${activeItems.length === 0
            ? html`<div className="panel__empty">${t('noItems')}</div>`
            : activeItems.map((item) => {
                const selected = String(item.id) === String(selectedId);
                const links = tab === 'connections'
                  ? (item.synthetic ? Array.from({ length: item.memberCount || 0 }) : linkedAccountsForConnection(item.id))
                  : linkedConnectionsForAccount(item.id);
                return html`
                  <button key=${item.id} type="button" className=${'list-view__row ' + (selected ? 'is-selected' : '')} onClick=${() => onSelectNode(item)}>
                    <div className="list-view__name">
                      ${renderNodeIcon(item, 'list-view__icon')}
                      <span className="list-view__name-text">${item.display_name || item.name || item.id}</span>
                    </div>
                    <div className="list-view__kind">${getKindLabel(locale, item.kind)}</div>
                    <div className="list-view__links">${links.length}</div>
                  </button>
                `;
              })}
        </div>
      </div>
    `;
  }

  function Sidebar(props) {
    const filters = props.filters;
    const setFilters = props.setFilters;
    const stats = props.stats;
    const locale = props.locale;
    const t = props.t;
    const onClose = props.onClose;

    const toggleKind = (kind) => {
      const next = filters.kinds.includes(kind)
        ? filters.kinds.filter((item) => item !== kind)
        : [...filters.kinds, kind];
      setFilters({ ...filters, kinds: next });
    };

    return html`
      <aside className="sidebar">
        <div className="panel">
          <div className="panel__heading">
            <div className="panel__title">${t('overview')}</div>
            <button className="panel__close" onClick=${onClose} title=${t('closePanel')} aria-label=${t('closePanel')}>×</button>
          </div>
          <div className="stat-grid">
            <div className="stat">
              <div className="stat__label">${t('nodes')}</div>
              <div className="stat__value">${stats.nodes ?? 0}</div>
            </div>
            <div className="stat">
              <div className="stat__label">${t('edges')}</div>
              <div className="stat__value">${stats.relationships ?? 0}</div>
            </div>
          </div>
        </div>
      </aside>
    `;
  }

  function DetailPanel(props) {
    const node = props.node;
    const relationship = props.relationship;
    const neighbors = props.neighbors;
    const graphNodes = props.graphNodes || [];
    const graphRelationships = props.graphRelationships || [];
    const onSelectNode = props.onSelectNode;
    const onSelectMember = props.onSelectMember;
    const onUpdateNode = props.onUpdateNode;
    const locale = props.locale;
    const t = props.t;
    const onClose = props.onClose;
    const zh = (locale || 'zh') === 'zh';

    // 内联编辑状态: 点击 ✎ 或右键菜单"编辑"后, 详情卡片直接变为可编辑表单
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState(null);
    const NODE_KINDS = ['account', 'provider', 'platform', 'identifier', 'tag', 'you'];
    const EDIT_FIELDS = [
      { key: 'display_name', label: zh ? '显示名称' : 'Display name' },
      { key: 'platform', label: zh ? '所属平台' : 'Platform' },
      { key: 'username', label: zh ? '用户名' : 'Username' },
      { key: 'nickname', label: zh ? '昵称' : 'Nickname' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: zh ? '手机号' : 'Phone' },
      { key: 'uid', label: 'UID' },
      { key: 'url', label: 'URL' },
      { key: 'status', label: zh ? '状态' : 'Status' },
    ];
    const nodeId = node?.id;
    // 切换节点/关系时退出编辑态
    useEffect(() => { setEditing(false); }, [nodeId, relationship]);
    // 右键菜单"编辑"信号: 进入编辑态
    useEffect(() => { if (props.editNonce) setEditing(true); }, [props.editNonce]);
    // 进入编辑态时用节点当前数据填充表单
    useEffect(() => {
      if (editing && node && !node.synthetic) {
        setForm({
          kind: node.kind || 'account',
          name: node.name || '',
          display_name: node.display_name || '',
          platform: node.platform || '',
          username: node.username || '',
          nickname: node.nickname || '',
          email: node.email || '',
          phone: node.phone || '',
          uid: node.uid || '',
          url: node.url || '',
          status: node.status || '',
          notes: node.notes || '',
        });
      }
    }, [editing, nodeId]);

    const setField = (key, value) => setForm((prev) => ({ ...(prev || {}), [key]: value }));
    const cancelEdit = () => setEditing(false);
    const saveEdit = () => {
      if (!onUpdateNode || !form || !node) return;
      const clean = (v) => (v || '').trim();
      onUpdateNode(node.id, {
        kind: form.kind,
        name: clean(form.name) || node.id,
        display_name: clean(form.display_name),
        platform: clean(form.platform),
        username: clean(form.username),
        nickname: clean(form.nickname),
        email: clean(form.email),
        phone: clean(form.phone),
        uid: clean(form.uid),
        url: clean(form.url),
        status: clean(form.status),
        notes: clean(form.notes),
      });
      setEditing(false);
    };

    const panelHeading = (title, iconNode, showEdit) => html`
      <div className="panel__heading">
        <div className="panel__heading-left">
          ${iconNode ? renderNodeIcon(iconNode, 'panel__icon') : null}
          <div className="panel__title">${title}</div>
        </div>
        <div className="panel__heading-actions">
          ${showEdit ? html`
            <button
              className="panel__edit"
              onClick=${() => setEditing(true)}
              title=${t('editNode')}
              aria-label=${t('editNode')}
            >✎</button>` : null}
          <button className="panel__close" onClick=${onClose} title=${t('closePanel')} aria-label=${t('closePanel')}>×</button>
        </div>
      </div>
    `;

    if (!node && !relationship) {
      return html`
        <aside className="detail-panel">
          <div className="detail-card">
            ${panelHeading(t('details'))}
            <div className="panel__empty">${t('selectNodeOrEdge')}</div>
          </div>
        </aside>
      `;
    }

    if (relationship) {
      const title = t('edgePrefix') + formatRelationLabel(locale, relationship);
      return html`
        <aside className="detail-panel">
          <div className="detail-card">
            ${panelHeading(title)}
            <div className="detail-list">
              ${relationshipEntries(relationship, locale).map(([key, value]) => html`
                <div className="detail-row" key=${key}>
                  <span className="detail-row__key">${key}</span>
                  <span className="detail-row__value">${displayDetailValue(value)}</span>
                </div>
              `)}
            </div>
          </div>
        </aside>
      `;
    }

    if (node.synthetic) {
      const members = node.members || [];
      const title = nodeLabel(node);
      const connections = graphRelationships
        .filter((rel) => rel.source === node.id || rel.target === node.id)
        .map((rel) => {
          const otherId = rel.source === node.id ? rel.target : rel.source;
          const other = graphNodes.find((item) => item.id === otherId);
          return { rel, other };
        })
        .filter((item) => item.other);
      return html`
        <aside className="detail-panel">
          <div className="detail-card">
            ${panelHeading(title, node)}
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-row__key">${t('accounts')}</span>
                <span className="detail-row__value">${members.length}</span>
              </div>
            </div>
          </div>

          <div className="detail-card">
            <div className="panel__title">${t('accounts')}</div>
            ${members.length === 0
              ? html`<div className="panel__empty">${t('noItems')}</div>`
              : html`<div className="connection-list">
                  ${members.map((member) => html`
                    <button key=${member.id} type="button" className="connection-row" onClick=${() => onSelectMember && onSelectMember(member)}>
                      <span className="connection-row__label">${nodeLabel(member)}</span>
                      <span className="connection-row__name">
                        ${renderNodeIcon(member, 'connection-row__icon')}
                        <span className="connection-row__text">${member.id}</span>
                      </span>
                    </button>
                  `)}
                </div>`}
          </div>

          <div className="detail-card">
            <div className="panel__title">${t('connections')}</div>
            ${connections.length === 0
              ? html`<div className="panel__empty">${t('noConnections')}</div>`
              : html`<div className="connection-list">
                  ${connections.map((item) => html`
                    <button key=${item.rel.id} type="button" className="connection-row" onClick=${() => onSelectNode && onSelectNode(item.other)}>
                      <span className="connection-row__label">${formatRelationLabel(locale, item.rel, item.rel.target === node.id)}</span>
                      <span className="connection-row__name">
                        ${renderNodeIcon(item.other, 'connection-row__icon')}
                        <span className="connection-row__text">${item.other.display_name || item.other.name || item.other.id}</span>
                      </span>
                    </button>
                  `)}
                </div>`}
          </div>
        </aside>
      `;
    }

    const title = nodeLabel(node);
    const connections = (neighbors?.relationships || [])
      .map((rel) => {
        const otherId = rel.source === node.id ? rel.target : rel.source;
        const other = (neighbors?.nodes || []).find((n) => n.id === otherId);
        return { rel: rel, other: other };
      })
      .filter((c) => c.other);

    return html`
      <aside className="detail-panel">
        <div className="detail-card">
          ${panelHeading(title, node, !editing)}
          ${editing && form ? html`
            <div className="detail-edit">
              <div className="detail-edit__field">
                <label className="detail-edit__label">ID</label>
                <input className="detail-edit__input" value=${node.id} disabled readOnly />
              </div>
              <div className="detail-edit__field">
                <label className="detail-edit__label">${zh ? '名称 NAME' : 'NAME'}</label>
                <input
                  className="detail-edit__input"
                  value=${form.name}
                  autoFocus
                  onChange=${(e) => setField('name', e.target.value)}
                  autoComplete="off"
                  spellcheck=${false}
                />
              </div>
              <div className="detail-edit__field">
                <label className="detail-edit__label">${zh ? '类型 KIND' : 'KIND'}</label>
                <div className="detail-edit__kinds">
                  ${NODE_KINDS.map((k) => html`
                    <button
                      type="button"
                      key=${k}
                      className=${'detail-edit__kind' + (form.kind === k ? ' is-active' : '')}
                      onClick=${() => setField('kind', k)}
                    >${k}</button>`)}
                </div>
              </div>
              ${EDIT_FIELDS.map((f) => html`
                <div className="detail-edit__field" key=${f.key}>
                  <label className="detail-edit__label">${f.label}</label>
                  <input
                    className="detail-edit__input"
                    value=${form[f.key]}
                    placeholder=${f.label}
                    onChange=${(e) => setField(f.key, e.target.value)}
                    autoComplete="off"
                    spellcheck=${false}
                  />
                </div>`)}
              <div className="detail-edit__field">
                <label className="detail-edit__label">${zh ? '备注 NOTES' : 'NOTES'}</label>
                <textarea
                  className="detail-edit__input detail-edit__textarea"
                  rows=${2}
                  value=${form.notes}
                  onChange=${(e) => setField('notes', e.target.value)}
                  spellcheck=${false}
                ></textarea>
              </div>
              <div className="detail-edit__actions">
                <button type="button" className="detail-edit__btn" onClick=${cancelEdit}>${zh ? '取消' : 'Cancel'}</button>
                <button type="button" className="detail-edit__btn detail-edit__btn--primary" onClick=${saveEdit}>${zh ? '保 存' : 'SAVE'}</button>
              </div>
            </div>
          ` : html`
            <div className="detail-list">
              ${detailEntries(node, locale).map(([key, value]) => html`
                <div className="detail-row" key=${key}>
                  <span className="detail-row__key">${key}</span>
                  <span className="detail-row__value">${displayDetailValue(value)}</span>
                </div>
              `)}
            </div>`}
        </div>

        <div className="detail-card">
          <div className="panel__title">${t('connections')}</div>
          ${connections.length === 0
            ? html`<div className="panel__empty">${t('noConnections')}</div>`
            : html`<div className="connection-list">
                ${connections.map((c) => html`
                  <button key=${c.rel.id} type="button" className="connection-row" onClick=${() => onSelectNode && onSelectNode(c.other)}>
                    <span className="connection-row__label">${formatRelationLabel(locale, c.rel, c.rel.target === node.id)}</span>
                    <span className="connection-row__name">
                      ${renderNodeIcon(c.other, 'connection-row__icon')}
                      <span className="connection-row__text">${nodeLabel(c.other)}</span>
                    </span>
                  </button>
                `)}
              </div>`}
        </div>
      </aside>
    `;
  }

  function ImportDialog(props) {
    const open = props.open;
    const onClose = props.onClose;
    const onImportJson = props.onImportJson;
    const onImportCsv = props.onImportCsv;
    const t = props.t;
    const [mode, setMode] = useState('json');
    const [text, setText] = useState('');
    const [exporting, setExporting] = useState(false);
    const [exportError, setExportError] = useState('');
    const [dragOver, setDragOver] = useState(false);
    const [fileName, setFileName] = useState('');
    const [fileError, setFileError] = useState('');
    const fileInputRef = useRef(null);
    const dragDepthRef = useRef(0);

    const handleExport = async () => {
      if (exporting) return;
      setExporting(true);
      setExportError('');
      try {
        await downloadBackup();
      } catch (err) {
        setExportError(t('exportFailed'));
      } finally {
        setExporting(false);
      }
    };

    // 读取拖入/选择的文件,按扩展名自动切换 JSON / CSV 模式
    const loadFile = (file) => {
      if (!file) return;
      const nextMode = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      const reader = new FileReader();
      reader.onload = () => {
        setText(String(reader.result || ''));
        setMode(nextMode);
        setFileName(file.name);
        setFileError('');
      };
      reader.onerror = () => setFileError(t('fileReadError'));
      reader.readAsText(file, 'utf-8');
    };

    // 弹窗打开期间阻止浏览器默认的拖拽打开文件行为,避免误拖导致页面跳转
    useEffect(() => {
      if (!open) return undefined;
      const prevent = (e) => e.preventDefault();
      window.addEventListener('dragover', prevent);
      window.addEventListener('drop', prevent);
      return () => {
        window.removeEventListener('dragover', prevent);
        window.removeEventListener('drop', prevent);
      };
    }, [open]);

    const preview = useMemo(() => {
      if (mode === 'json') {
        try {
          return text ? JSON.parse(text) : null;
        } catch {
          return null;
        }
      }
      return text.trim() ? text : null;
    }, [mode, text]);

    if (!open) return null;

    return html`
      <div className="modal-backdrop">
        <div className="modal">
          <div className="panel__title">${t('importGraph')}</div>
          <div className="modal-section">
            <div className="modal-section__title">${t('exportSection')}</div>
            <div className="backup-row">
              <span className="backup-row__hint">${t('exportHint')}</span>
              <button type="button" className="toolbar__button backup-row__btn" disabled=${exporting} onClick=${handleExport}>
                ${exporting ? '…' : t('exportBackup')}
              </button>
            </div>
            ${exportError ? html`<div className="backup-row__error">${exportError}</div>` : null}
          </div>
          <div className="modal-section">
            <div className="modal-section__title">${t('importSection')}</div>
            <div className="import-sub">${t('importViaFile')}</div>
            <div
              className=${'file-row' + (dragOver ? ' is-dragover' : '')}
              role="button"
              tabIndex="0"
              onClick=${() => fileInputRef.current && fileInputRef.current.click()}
              onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current && fileInputRef.current.click(); } }}
              onDragEnter=${(e) => { e.preventDefault(); e.stopPropagation(); dragDepthRef.current += 1; setDragOver(true); }}
              onDragOver=${(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDragLeave=${(e) => { e.preventDefault(); e.stopPropagation(); dragDepthRef.current = Math.max(0, dragDepthRef.current - 1); if (dragDepthRef.current === 0) setDragOver(false); }}
              onDrop=${(e) => {
                e.preventDefault();
                e.stopPropagation();
                dragDepthRef.current = 0;
                setDragOver(false);
                const file = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
                if (file) loadFile(file);
              }}
            >
              <button
                type="button"
                className="toolbar__button file-row__btn"
                onClick=${(e) => { e.stopPropagation(); fileInputRef.current && fileInputRef.current.click(); }}
              >${t('chooseFile')}</button>
              <span className="file-row__hint">
                <svg className="file-row__icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 16V4"></path>
                  <path d="m7 9 5-5 5 5"></path>
                  <path d="M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"></path>
                </svg>
                ${t('dropHint')}
              </span>
              ${fileName ? html`<span className="file-row__file" title=${fileName}>${t('fileLoaded')}${fileName}</span>` : null}
              <input
                ref=${fileInputRef}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                className="file-row__input"
                onChange=${(e) => {
                  const file = e.target.files && e.target.files[0];
                  if (file) loadFile(file);
                  e.target.value = '';
                }}
              />
            </div>
            ${fileError ? html`<div className="backup-row__error">${fileError}</div>` : null}
            <div className="import-sub">${t('importViaText')}</div>
            <div className="mode-switch">
              <button type="button" className=${'mode-switch__button ' + (mode === 'json' ? 'is-active' : '')} onClick=${() => setMode('json')}>${t('json')}</button>
              <button type="button" className=${'mode-switch__button ' + (mode === 'csv' ? 'is-active' : '')} onClick=${() => setMode('csv')}>${t('csv')}</button>
            </div>
            <textarea className="modal__textarea" value=${text} onInput=${(e) => setText(e.target.value)} placeholder=${t('importPlaceholders')[mode]}></textarea>
          </div>
          <div className="modal__actions">
            <button className="toolbar__button" onClick=${onClose}>${t('close')}</button>
            <button
              className="toolbar__button"
              disabled=${!preview}
              onClick=${() => {
                if (!preview) return;
                if (mode === 'json') {
                  onImportJson(preview);
                } else {
                  onImportCsv(preview);
                }
              }}
            >
              ${t('importAction')}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  const RELATION_TYPES = [
    { value: 'binds', zh: '绑定' },
    { value: 'owns', zh: '拥有' },
    { value: 'belongs_to', zh: '属于' },
    { value: 'login_by', zh: '登录方式' },
    { value: 'related_to', zh: '相关' },
  ];

  function NodePicker(props) {
    const allNodes = props.nodes || [];
    const value = props.value;
    const onPick = props.onPick;
    const excludeId = props.excludeId;
    const placeholder = props.placeholder;
    const onAddNode = props.onAddNode;
    const addLabel = props.addLabel || '+';
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const [addOpen, setAddOpen] = useState(false);
    const [addId, setAddId] = useState('');
    const [addKind, setAddKind] = useState('account');
    const [addName, setAddName] = useState('');
    const keepOpenRef = useRef(false);
    const addIdRef = useRef(null);
    const picked = value ? allNodes.find((n) => n.id === value) : null;
    const candidates = useMemo(() => {
      const q = query.trim().toLowerCase();
      const base = allNodes.filter((n) => n.id !== excludeId);
      const matched = q
        ? base.filter((n) => {
            const label = (nodeLabel(n) || '').toLowerCase();
            return label.includes(q) || String(n.id).toLowerCase().includes(q);
          })
        : base;
      return matched.slice(0, 40);
    }, [allNodes, query, excludeId]);
    useEffect(() => { setHi(0); }, [query, open]);
    useEffect(() => {
      if (addOpen) {
        setAddId(query.trim());
        setAddName(query.trim());
        window.setTimeout(() => { if (addIdRef.current) addIdRef.current.focus(); }, 50);
      }
    }, [addOpen]);
    const choose = (n) => {
      onPick(n ? n.id : null);
      setQuery(n ? nodeLabel(n) : '');
      setOpen(false);
    };
    const toggleAdd = (e) => {
      keepOpenRef.current = true;
      e.preventDefault();
      setOpen(false);
      setAddOpen((v) => !v);
      window.setTimeout(() => { keepOpenRef.current = false; }, 300);
    };
    const submitAdd = (e) => {
      if (e) e.preventDefault();
      const id = addId.trim();
      const name = addName.trim() || id;
      if (!id) return;
      if (allNodes.some((n) => n.id === id)) return;
      if (onAddNode) onAddNode({ id, kind: addKind, name });
      setAddOpen(false);
      setAddId('');
      setAddName('');
      setAddKind('account');
    };
    return html`
      <div className="node-picker">
        <div className="node-picker__wrap">
          <input
            className="node-picker__input"
            autoComplete="off"
            spellcheck=${false}
            value=${open ? query : (picked ? nodeLabel(picked) : query)}
            placeholder=${placeholder}
            onFocus=${(e) => { setAddOpen(false); setOpen(true); setQuery(picked ? nodeLabel(picked) : ''); if (e.target.select) e.target.select(); }}
            onBlur=${() => {
              window.setTimeout(() => {
                if (!keepOpenRef.current) setOpen(false);
              }, 140);
            }}
            onInput=${(e) => { setQuery(e.target.value); setOpen(true); if (value) onPick(null); }}
            onKeyDown=${(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((k) => Math.min(candidates.length - 1, k + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((k) => Math.max(0, k - 1)); }
              else if (e.key === 'Enter') { e.preventDefault(); if (open && candidates[hi]) choose(candidates[hi]); }
              else if (e.key === 'Escape') { setOpen(false); setAddOpen(false); }
            }}
          />
          ${onAddNode ? html`
            <button
              type="button"
              className=${'node-picker__add' + (addOpen ? ' is-active' : '')}
              title=${addLabel}
              onMouseDown=${toggleAdd}
            >${addLabel}</button>` : null}
        </div>
        ${open && !addOpen ? html`
          <div className="node-picker__list">
            ${candidates.length === 0
              ? html`<div className="node-picker__empty">无匹配节点</div>`
              : candidates.map((n, idx) => html`
                <button
                  type="button"
                  key=${n.id}
                  className=${'node-picker__item' + (idx === hi ? ' is-hi' : '') + (n.id === value ? ' is-selected' : '')}
                  onMouseDown=${(e) => { e.preventDefault(); choose(n); }}
                  onMouseEnter=${() => setHi(idx)}
                >
                  <span className="node-picker__kind">${n.kind}</span>
                  <span className="node-picker__name">${nodeLabel(n)}</span>
                  <span className="node-picker__id">${n.id}</span>
                </button>`)}
          </div>` : null}
        ${addOpen ? html`
          <form className="node-picker__add-form" onSubmit=${submitAdd}>
            <div className="node-picker__add-row">
              <input
                ref=${addIdRef}
                className="node-picker__add-input"
                placeholder="ID"
                value=${addId}
                onChange=${(e) => setAddId(e.target.value)}
                autoComplete="off"
                spellcheck=${false}
              />
              <select className="node-picker__add-select" value=${addKind} onChange=${(e) => setAddKind(e.target.value)}>
                ${['account', 'provider', 'platform', 'identifier', 'tag'].map((k) => html`<option key=${k} value=${k}>${k}</option>`)}
              </select>
            </div>
            <div className="node-picker__add-row">
              <input
                className="node-picker__add-input"
                placeholder="Name"
                value=${addName}
                onChange=${(e) => setAddName(e.target.value)}
                autoComplete="off"
                spellcheck=${false}
              />
              <button type="submit" className="node-picker__add-confirm" disabled=${!addId.trim() || allNodes.some((n) => n.id === addId.trim())}>OK</button>
              <button type="button" className="node-picker__add-cancel" onClick=${() => setAddOpen(false)}>✕</button>
            </div>
            ${addId.trim() && allNodes.some((n) => n.id === addId.trim()) ? html`<div className="node-picker__add-err">ID 已存在</div>` : null}
          </form>` : null}
      </div>`;
  }

  // 新增关系: 选择两个已有节点 + 关系类型, 确定即连线
  function AddRelationDialog(props) {
    const open = props.open;
    const onClose = props.onClose;
    const nodes = props.nodes || [];
    const onSubmit = props.onSubmit;
    const onAddNode = props.onAddNode;
    const zh = (props.locale || 'zh') === 'zh';
    const [source, setSource] = useState(null);
    const [target, setTarget] = useState(null);
    const [relType, setRelType] = useState('binds');
    useEffect(() => {
      if (open) { setSource(props.valueSource || null); setTarget(props.valueTarget || null); setRelType('binds'); }
    }, [open]);
    useEffect(() => {
      if (open && props.valueSource) setSource(props.valueSource);
    }, [props.valueSource, open]);
    useEffect(() => {
      if (open && props.valueTarget) setTarget(props.valueTarget);
    }, [props.valueTarget, open]);
    if (!open) return null;
    const same = source && target && source === target;
    const canSubmit = Boolean(source) && Boolean(target) && !same;
    const wrapAddForSource = (nodeData) => {
      if (onAddNode) onAddNode({ ...nodeData, autoPick: 'source' });
    };
    const wrapAddForTarget = (nodeData) => {
      if (onAddNode) onAddNode({ ...nodeData, autoPick: 'target' });
    };
    return html`
      <div className="modal-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal rel-modal">
          <div className="panel__title">${zh ? '// 新增关系 · 连接两个节点' : '// ADD RELATION · LINK TWO NODES'}</div>
          <div className="rel-form">
            <div className="rel-field">
              <span className="rel-field__label">${zh ? '起点节点 SOURCE' : 'SOURCE NODE'}</span>
              <${NodePicker}
                nodes=${nodes}
                value=${source}
                excludeId=${target}
                placeholder=${zh ? '输入名称 / id 搜索并选择起点…' : 'Search source node…'}
                onPick=${setSource}
                onAddNode=${wrapAddForSource}
                addLabel=${zh ? '+新增' : '+New'}
              />
            </div>
            <div className="rel-bridge" aria-hidden="true">── ${relType} ──▶</div>
            <div className="rel-field">
              <span className="rel-field__label">${zh ? '终点节点 TARGET' : 'TARGET NODE'}</span>
              <${NodePicker}
                nodes=${nodes}
                value=${target}
                excludeId=${source}
                placeholder=${zh ? '输入名称 / id 搜索并选择终点…' : 'Search target node…'}
                onPick=${setTarget}
                onAddNode=${wrapAddForTarget}
                addLabel=${zh ? '+新增' : '+New'}
              />
            </div>
            <div className="rel-field">
              <span className="rel-field__label">${zh ? '关系类型 RELATION' : 'RELATION TYPE'}</span>
              <div className="rel-types">
                ${RELATION_TYPES.map((rt) => html`
                  <button
                    type="button"
                    key=${rt.value}
                    className=${'rel-type' + (relType === rt.value ? ' is-active' : '')}
                    onClick=${() => setRelType(rt.value)}
                  >${zh ? rt.zh + ' · ' + rt.value : rt.value}</button>`)}
              </div>
            </div>
            ${same ? html`<div className="rel-hint rel-hint--err">${zh ? '起点和终点不能是同一个节点' : 'Source and target must be different nodes'}</div>` : null}
            <div className="modal__actions">
              <button className="toolbar__button" type="button" onClick=${onClose}>${zh ? '取消' : 'Cancel'}</button>
              <button
                className="toolbar__button rel-submit"
                type="button"
                disabled=${!canSubmit}
                onClick=${() => { if (!canSubmit) return; onSubmit({ source: source, target: target, relation_type: relType }); }}
              >${zh ? '连 接' : 'CONNECT'}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function AddNodeDialog(props) {
    const open = props.open;
    const onClose = props.onClose;
    const nodes = props.nodes || [];
    const onSubmit = props.onSubmit;
    const zh = (props.locale || 'zh') === 'zh';
    const [id, setId] = useState('');
    const [kind, setKind] = useState('account');
    const [name, setName] = useState('');
    const idRef = useRef(null);
    const KINDS = ['account', 'provider', 'platform', 'identifier', 'tag'];
    useEffect(() => {
      if (open) {
        setId(''); setKind('account'); setName('');
        window.setTimeout(() => { if (idRef.current) idRef.current.focus(); }, 50);
      }
    }, [open]);
    if (!open) return null;
    const idTrimmed = id.trim();
    const exists = idTrimmed && nodes.some((n) => n.id === idTrimmed);
    const canSubmit = Boolean(idTrimmed) && !exists;
    return html`
      <div className="modal-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal node-modal">
          <div className="panel__title">${zh ? '// 新增节点' : '// ADD NODE'}</div>
          <form
            className="rel-form"
            onSubmit=${(e) => {
              e.preventDefault();
              if (!canSubmit) return;
              onSubmit({ id: idTrimmed, kind: kind, name: name.trim() || idTrimmed });
              onClose();
            }}
          >
            <div className="rel-field">
              <span className="rel-field__label">ID</span>
              <input
                ref=${idRef}
                className="node-picker__add-input"
                style=${{ width: '100%' }}
                value=${id}
                onChange=${(e) => setId(e.target.value)}
                placeholder=${zh ? '唯一标识, 如 github_user_xxx' : 'Unique id'}
                autoComplete="off"
                spellcheck=${false}
              />
              ${exists ? html`<div className="node-picker__add-err">${zh ? '该 ID 已存在' : 'ID already exists'}</div>` : null}
            </div>
            <div className="rel-field">
              <span className="rel-field__label">${zh ? '类型 KIND' : 'NODE KIND'}</span>
              <div className="rel-types">
                ${KINDS.map((k) => html`
                  <button
                    type="button"
                    key=${k}
                    className=${'rel-type' + (kind === k ? ' is-active' : '')}
                    onClick=${() => setKind(k)}
                  >${k}</button>`)}
              </div>
            </div>
            <div className="rel-field">
              <span className="rel-field__label">${zh ? '名称 NAME (可选)' : 'NAME (optional)'}</span>
              <input
                className="node-picker__add-input"
                style=${{ width: '100%' }}
                value=${name}
                onChange=${(e) => setName(e.target.value)}
                placeholder=${zh ? '显示名称, 留空则使用 ID' : 'Display name, defaults to id'}
                autoComplete="off"
                spellcheck=${false}
              />
            </div>
            <div className="modal__actions">
              <button className="toolbar__button" type="button" onClick=${onClose}>${zh ? '取消' : 'Cancel'}</button>
              <button className="toolbar__button rel-submit" type="submit" disabled=${!canSubmit}>${zh ? '创 建' : 'CREATE'}</button>
            </div>
          </form>
        </div>
      </div>`;
  }

  function GraphCanvas(props) {
    const nodes = props.nodes;
    const relationships = props.relationships;
    const layoutMode = props.layoutMode;
    const selectedNodeId = props.selectedNodeId;
    const focusNodeId = props.focusNodeId;
    const focusNonce = props.focusNonce;
    const enterNonce = props.enterNonce;
    const introDelayMs = props.introDelayMs;
    const highlightIds = props.highlightIds;
    const onSelectNode = props.onSelectNode;
    const onSelectRelationship = props.onSelectRelationship;
    const onClearSelection = props.onClearSelection;
    const onNodeContextMenu = props.onNodeContextMenu;
    const snapshotRef = props.snapshotRef;
    const svgRef = useRef(null);
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const iconCacheRef = useRef(new Map());
    const positionCacheRef = useRef(new Map());
    const transformRef = useRef(d3.zoomIdentity);
    const selectionStateRef = useRef({ selectedNodeId: null, focusNodeId: null, highlightIds: null });
    const renderFnRef = useRef(null);
    const focusFnRef = useRef(null);
    const enterFnRef = useRef(null);
    const introDelayRef = useRef(40);
    useEffect(() => { introDelayRef.current = introDelayMs == null ? 40 : introDelayMs; });
    // 本次挂载内首次 startIntro 是否已触发: true=首挂仍等待入场(节点全隐);
    // false=入场已开始或本组件之前已播过 -> setup effect 重跑(如搜索追加节点导致
    // processed 变化)时直接全显, 避免 introStartTs 重置为 null 后永不触发、节点永久消失
    const introArmedRef = useRef(true);
    const effectIdRef = useRef(0);

    const processed = useMemo(() => {
      const map = new Map(nodes.map((node) => [node.id, { ...node }]));
      const links = relationships
        .map((rel) => ({
          ...rel,
          source: typeof rel.source === 'string' ? rel.source : rel.source?.id,
          target: typeof rel.target === 'string' ? rel.target : rel.target?.id
        }))
        .filter((rel) => map.has(rel.source) && map.has(rel.target));

      return { nodes: [...map.values()], links: links };
    }, [nodes, relationships]);

    // 未选中任何节点时默认点亮的核心节点: 被其它账号用来登录(login_by)的主账号 + YOU
    const defaultCoreIds = useMemo(() => {
      const core = new Set();
      const kindById = new Map(nodes.map((n) => [n.id, n.kind]));
      relationships.forEach((rel) => {
        const type = rel.relation_type || rel.label;
        if (type !== 'login_by') return;
        const targetId = typeof rel.target === 'object' ? rel.target?.id : rel.target;
        if (targetId && kindById.get(targetId) === 'account') core.add(targetId);
      });
      nodes.forEach((n) => { if (n.kind === 'you') core.add(n.id); });
      return core;
    }, [nodes, relationships]);

    const youNodeId = useMemo(() => {
      const you = nodes.find((n) => n.kind === 'you');
      return you ? you.id : null;
    }, [nodes]);

    useEffect(() => {
      selectionStateRef.current = { selectedNodeId, focusNodeId, highlightIds };
      if (renderFnRef.current) renderFnRef.current();
    }, [selectedNodeId, focusNodeId, highlightIds]);

    // 搜索等程序式选中: 把目标节点平滑移动到画布中心
    useEffect(() => {
      if (!focusNodeId) return undefined;
      let tries = 0;
      let timer = null;
      const tryFocus = () => {
        const fn = focusFnRef.current;
        if (fn && fn(focusNodeId)) return;
        if (++tries < 8) timer = setTimeout(tryFocus, 90);
      };
      timer = setTimeout(tryFocus, 80);
      return () => { if (timer) clearTimeout(timer); };
    }, [focusNodeId, focusNonce]);

    // 加载遮罩开始淡出时, 播放一次节点入场动画(从 YOU 向外波纹弹出)
    useEffect(() => {
      if (!enterNonce) return undefined;
      const t = window.setTimeout(() => { if (enterFnRef.current) enterFnRef.current(); }, 40);
      return () => window.clearTimeout(t);
    }, [enterNonce]);

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const _sel = selectionStateRef.current;
      const selectedNodeId = _sel.selectedNodeId;
      const focusNodeId = _sel.focusNodeId;
      const highlightIds = _sel.highlightIds;
      const myEffectId = ++effectIdRef.current;
      const iconCache = iconCacheRef.current;
      processed.nodes.forEach((node) => {
        const candidates = iconCandidatesForNode(node);
        if (!candidates.length || iconCache.has(node.id)) return;
        const entry = { image: new Image(), loaded: false, failed: false, candidates, index: 0 };
        iconCache.set(node.id, entry);
        const loadAt = (index) => {
          if (index >= candidates.length) {
            // 所有候选都失败：标记 failed，渲染层会退回"首字母"样式
            entry.failed = true;
            if (renderFnRef.current) renderFnRef.current();
            return;
          }
          entry.index = index;
          entry.image.onload = () => {
            if (myEffectId !== effectIdRef.current) return;
            entry.loaded = true;
            entry.failed = false;
            if (renderFnRef.current) renderFnRef.current();
          };
          entry.image.onerror = () => {
            if (myEffectId !== effectIdRef.current) return;
            // 关键：一个源失败就换下一个（favicon → 内置 SVG → CDN），
            // 旧实现失败后直接退回首字母，导致有可用 favicon 也不用
            loadAt(index + 1);
          };
          entry.image.src = candidates[index];
        };
        loadAt(0);
      });

      // 导出 HTML：把每个节点在当前布局里的落定坐标交出去。
      // 用 positionCache（tick 时写入）而不是 node.x —— 布局跑完后节点对象可能已换新。
      if (snapshotRef) {
        snapshotRef.current = () => {
          const positions = {};
          processed.nodes.forEach((node) => {
            const cached = positionCacheRef.current.get(node.id);
            const x = cached ? cached.x : node.x;
            const y = cached ? cached.y : node.y;
            if (typeof x === 'number' && typeof y === 'number' && isFinite(x) && isFinite(y)) {
              positions[node.id] = { x: x, y: y };
            }
          });
          return positions;
        };
      }

      const width = container.clientWidth || 1000;
      const height = container.clientHeight || 700;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const idOf = (x) => (x && typeof x === 'object' ? x.id : x);
      const positionCache = positionCacheRef.current;

      processed.nodes.forEach((node) => {
        const cached = positionCache.get(node.id);
        if (cached) {
          node.x = cached.x;
          node.y = cached.y;
          node.vx = cached.vx;
          node.vy = cached.vy;
        }
      });

      const simulation = d3.forceSimulation(processed.nodes)
        .force('link', d3.forceLink(processed.links).id((d) => d.id).distance(layoutMode === 'layered' ? 180 : 120))
        .force('charge', d3.forceManyBody().strength(layoutMode === 'layered' ? -280 : -230))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collide', d3.forceCollide().radius((d) => (d.kind === 'account' ? 26 : d.kind === 'you' ? 34 : 22)));

      const rootNode = processed.nodes.find((node) => node.kind === 'you');
      const shouldPinRoot = rootNode && !positionCache.has(rootNode.id);
      if (shouldPinRoot) {
        rootNode.fx = width / 2;
        rootNode.fy = height / 2;
      }

      if (layoutMode === 'layered') {
        simulation.force(
          'y',
          d3.forceY((d) => {
            if (d.kind === 'you') return height * 0.16;
            if (d.kind === 'provider' || d.kind === 'identifier') return height * 0.34;
            if (d.kind === 'account') return height * 0.58;
            return height * 0.78;
          }).strength(0.16)
        );
      } else {
        simulation.force(
          'radial',
          d3.forceRadial((d) => {
            if (d.kind === 'you') return 0;
            if (d.kind === 'provider' || d.kind === 'identifier') return 140;
            if (d.kind === 'account') return 250;
            return 350;
          }, width / 2, height / 2).strength(0.08)
        );
      }

      const zoom = d3.zoom().scaleExtent([0.2, 3]).on('zoom', (event) => {
        transform = event.transform;
        transformRef.current = event.transform;
        // render 在本 effect 下方才用 const 声明; 恢复 transform 时会同步触发本回调,
        // 经 renderFnRef 间接调用以避免 "Cannot access 'render' before initialization"
        if (renderFnRef.current) renderFnRef.current();
      });
      let transform = transformRef.current || d3.zoomIdentity;
      d3.select(canvas).call(zoom);
      if (transformRef.current && (transformRef.current.x || transformRef.current.y || transformRef.current.k !== 1)) {
        d3.select(canvas).call(zoom.transform, transformRef.current);
      }

      const linked = new Map();
      processed.links.forEach((link) => {
        const key = [link.source, link.target].sort().join('::');
        linked.set(key, link);
      });

      // ---- 入场动画: 从中心 YOU 向外的波纹弹出(<1s), 仅在遮罩淡出时播放 ----
      // YOU 先"咚"地落下, 落定前后其余节点再从中心向外波纹扩散
      const YOU_DROP_MS = 280;     // YOU 坠落 + 落地回弹时长
      const RIPPLE_HOLD = 190;     // 其余节点扩散起点相对动画起点的延迟(与 YOU 落定略重叠)
      const INTRO_MS = 540;        // 单个普通节点自身的弹出时长
      const INTRO_MAX_DELAY = 240; // 最外圈相对扩散起点的最大延迟
      const INTRO_START_DELAY = 580; // 对齐遮罩刚消失的时刻再开始, 保证 YOU 坠落全程可见
      const INTRO_TOTAL = RIPPLE_HOLD + INTRO_MAX_DELAY + INTRO_MS;
      let introStartTs = introArmedRef.current ? null : -1; // 首挂 pending (节点全隐, 等 startIntro); 重跑且已播过则全显
      let introRaf = 0;
      let introMaxDist = 560;
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const easeOutQuad = (v) => 1 - (1 - v) * (1 - v);
      const easeOutBack = (v) => {
        if (v <= 0) return 0;
        if (v >= 1) return 1;
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
      };
      const introElapsed = () => {
        if (introStartTs === null) return -Infinity; // pending → 节点全隐
        if (introStartTs < 0) return INTRO_TOTAL;    // 完成 → 节点全显
        return (typeof performance !== 'undefined' ? performance.now() : Date.now()) - introStartTs;
      };
      const nodeIntro = (node) => {
        const elapsed = introElapsed();
        if (elapsed === -Infinity) return { scale: 0, alpha: 0, dropY: 0 }; // pending
        if (elapsed >= INTRO_TOTAL) return { scale: 1, alpha: 1, dropY: 0 };
        // 中心 YOU: 从上方坠落 + 落地回弹("咚")
        if (rootNode && node.id === rootNode.id) {
          const local = clamp01(elapsed / YOU_DROP_MS);
          return {
            scale: 0.72 + 0.28 * easeOutBack(local),
            alpha: easeOutQuad(local),
            dropY: -64 * (1 - easeOutQuad(local)),
          };
        }
        const rx = rootNode && rootNode.x != null ? rootNode.x : width / 2;
        const ry = rootNode && rootNode.y != null ? rootNode.y : height / 2;
        const dist = Math.hypot((node.x == null ? rx : node.x) - rx, (node.y == null ? ry : node.y) - ry);
        const delay = RIPPLE_HOLD + Math.min(1, dist / introMaxDist) * INTRO_MAX_DELAY;
        const local = clamp01((elapsed - delay) / INTRO_MS);
        return { scale: easeOutBack(local), alpha: easeOutQuad(local), dropY: 0 };
      };
      const startIntro = () => {
        // 按当前布局到 YOU 的真实最大半径归一化, 让波纹从中心均匀扩散到最外缘
        let md = 1;
        if (rootNode && rootNode.x != null) {
          processed.nodes.forEach((n) => {
            if (n.x == null) return;
            md = Math.max(md, Math.hypot(n.x - rootNode.x, n.y - rootNode.y));
          });
        }
        introMaxDist = md;
        // 入场延迟由 App 按场景显式指定: 首启 560ms (对齐 boot overlay 600ms 淡出结束的
        // 瞬间, 避免动画被遮罩挡住), 列表切回图谱 40ms (无遮罩, 立即开始)。
        // 不能用 positionCache 是否有值来判断场景: 启动时画布在遮罩后面已渲染过, 缓存必然非空。
        const startDelay = introDelayRef.current;
        introArmedRef.current = false; // 入场已开始: 之后 setup 重跑直接全显, 不再 pending
        introStartTs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + startDelay;
        if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(introRaf);
        const loop = () => {
          if (renderFnRef.current) renderFnRef.current();
          if (introElapsed() < INTRO_TOTAL + 50) {
            introRaf = requestAnimationFrame(loop);
          } else {
            introStartTs = -1;
            if (renderFnRef.current) renderFnRef.current();
          }
        };
        if (typeof requestAnimationFrame !== 'undefined') introRaf = requestAnimationFrame(loop);
      };

      const render = () => {
        // 每次 render 都读 live 尺寸: 闭包里的 width/height 是初始化时的, ResizeObserver 更新了 canvas.backing store
        // 却没同步更新这两个闭包变量, 容器变大后 clearRect 只清旧区域, 新暴露的底部永远没清 → 节点像素堆积成残影
        const w = canvas.clientWidth || width;
        const h = canvas.clientHeight || height;
        const _rs = selectionStateRef.current;
        const selectedNodeId = _rs.selectedNodeId;
        const highlightIds = _rs.highlightIds;
        const hasSelection = selectedNodeId != null;
        const isYouSelected = selectedNodeId != null && selectedNodeId === youNodeId;
        const activeNodeIds = (hasSelection && !isYouSelected) ? new Set([selectedNodeId, ...(highlightIds ? [...highlightIds] : [])]) : null;
        const isActiveNode = (d) => (!hasSelection || isYouSelected)
          ? defaultCoreIds.has(d.id)
          : (activeNodeIds && activeNodeIds.has(d.id));
        const isActiveLink = (d) => {
          if (hasSelection && !isYouSelected) {
            return idOf(d.source) === selectedNodeId || idOf(d.target) === selectedNodeId;
          }
          const fromYou = idOf(d.source) === youNodeId;
          const toYou = idOf(d.target) === youNodeId;
          return (fromYou && defaultCoreIds.has(idOf(d.target)))
            || (toYou && defaultCoreIds.has(idOf(d.source)));
        };
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#050b14';
        ctx.fillRect(0, 0, w, h);

        ctx.translate(transform.x, transform.y);
        ctx.scale(transform.k, transform.k);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        processed.links.forEach((link) => {
          const sx = link.source?.x;
          const sy0 = link.source?.y;
          const tx = link.target?.x;
          const ty0 = link.target?.y;
          if (sx == null || sy0 == null || tx == null || ty0 == null) return;
          const type = link.relation_type || link.label;
          const style = relationshipStyles[type] || relationshipStyles.default;
          const active = isActiveLink(link);
          const aIntro = link.source && typeof link.source === 'object' ? nodeIntro(link.source) : { alpha: 1, dropY: 0 };
          const bIntro = link.target && typeof link.target === 'object' ? nodeIntro(link.target) : { alpha: 1, dropY: 0 };
          const linkIn = Math.min(aIntro.alpha, bIntro.alpha);
          const alpha = (active ? style.active : style.idle) * linkIn;
          if (alpha <= 0.004) return;
          const sy = sy0 + (aIntro.dropY || 0);
          const ty = ty0 + (bIntro.dropY || 0);
          const dx = tx - sx;
          const dy = ty - sy;
          const dr = Math.sqrt(dx * dx + dy * dy) * 0.82;
          const cx = (sx + tx) / 2;
          const cy = (sy + ty) / 2 - dr * 0.06;

          ctx.strokeStyle = style.rgb + alpha.toFixed(3) + ')';
          ctx.lineWidth = active ? style.width + 0.9 : style.width;
          ctx.setLineDash(style.dash || []);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cx, cy, tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);

          // 只有 login_by 画箭头：它的方向有语义（被登录的服务 → 用来登录的账号/方式）。
          // 其它关系的方向在视觉上不重要，画箭头只会让图更乱。
          if (style.arrow) {
            const targetNode = link.target && typeof link.target === 'object' ? link.target : null;
            const tipRadius = targetNode ? nodeVisualRadius(targetNode) : 12;
            const angle = Math.atan2(ty - cy, tx - cx);
            const tipX = tx - Math.cos(angle) * (tipRadius + 2);
            const tipY = ty - Math.sin(angle) * (tipRadius + 2);
            const size = 7.5;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(tipX - size * Math.cos(angle - 0.42), tipY - size * Math.sin(angle - 0.42));
            ctx.lineTo(tipX - size * Math.cos(angle + 0.42), tipY - size * Math.sin(angle + 0.42));
            ctx.closePath();
            ctx.fillStyle = style.rgb + Math.min(1, alpha * 1.15).toFixed(3) + ')';
            ctx.fill();
          }
        });

        processed.nodes.forEach((node) => {
          const active = isActiveNode(node);
          const hasIcon = iconCandidatesForNode(node).length > 0;
          const r = nodeVisualRadius(node);
          const fill = node.kind === 'you'
            ? '#050608'
            : node.kind === 'account'
              ? 'rgba(248, 250, 252, 0.85)'
              : '#0f172a';
          const stroke = node.kind === 'provider'
            ? '#96e0f7'
            : node.kind === 'identifier'
              ? '#c792ea'
              : node.kind === 'you'
                ? '#ff5c55'
              : node.kind === 'account'
                ? '#96e0f7'
                : '#0a1630';
          const x = node.x;
          const y = node.y;
          if (x == null || y == null) return;

          const intro = nodeIntro(node);
          const dropY = intro.dropY || 0;
          ctx.save();
          ctx.globalAlpha = (active ? 1 : 0.22) * intro.alpha;
          if (intro.scale !== 1 || dropY !== 0) {
            ctx.translate(x, y + dropY);
            ctx.scale(intro.scale, intro.scale);
            ctx.translate(-x, -(y + dropY));
          }
          if (node.id === selectedNodeId) {
            ctx.beginPath();
            ctx.arc(x, y, r + 7, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(96, 165, 250, 0.18)';
            ctx.fill();
          }
          ctx.beginPath();
          if (node.kind === 'identifier') {
            // 标识（手机号/邮箱）画成菱形：和平台/账号的圆形区分开，
            // 形状差异比"紫色描边 vs 青色描边"可靠得多
            ctx.moveTo(x, y - r);
            ctx.lineTo(x + r, y);
            ctx.lineTo(x, y + r);
            ctx.lineTo(x - r, y);
            ctx.closePath();
          } else {
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.lineWidth = node.id === selectedNodeId ? 3 : 1.5;
          ctx.strokeStyle = node.id === selectedNodeId ? '#ffffff' : stroke;
          ctx.stroke();

          const icon = iconCache.get(node.id);
          if (icon && icon.loaded && !icon.failed) {
            // 把图标裁进圆形里，当作"应用图标"来画：
            // 官方 favicon 大多自带白底/彩色底，不裁的话会在深色画布上留一个方块
            const size = r * 2;
            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, r - 0.5, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(icon.image, x - size / 2, y - size / 2, size, size);
            ctx.restore();
            // 裁切会盖住描边，重新描一圈保持节点边界
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.lineWidth = node.id === selectedNodeId ? 3 : 1.5;
            ctx.strokeStyle = node.id === selectedNodeId ? '#ffffff' : stroke;
            ctx.stroke();
          } else if (hasIcon || node.kind === 'provider' || node.kind === 'platform') {
            ctx.fillStyle = '#d7ecff';
            ctx.font = '800 10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(initialsForNode(node), x, y + 1);
          } else if (node.kind === 'account') {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // YOU "咚"落地瞬间的冲击波光环
          if (rootNode && node.id === rootNode.id && introStartTs !== null && introStartTs >= 0) {
            const slam = clamp01((introElapsed() - YOU_DROP_MS) / 230);
            if (slam > 0 && slam < 1) {
              ctx.beginPath();
              ctx.globalAlpha = (1 - slam) * 0.55;
              ctx.strokeStyle = '#96e0f7';
              ctx.lineWidth = 2.2 * (1 - slam) + 0.4;
              ctx.arc(x, y + dropY, r + 6 + slam * 36, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          ctx.restore();

          const shouldLabel = hasSelection
            ? (node.kind === 'you'
              || node.kind === 'provider'
              || node.kind === 'identifier'
              || node.overviewMember
              || node.id === selectedNodeId
              || (activeNodeIds?.has(node.id) && !node.synthetic))
            : (node.kind === 'you' || defaultCoreIds.has(node.id));
          if (shouldLabel) {
            const preferReadableName = !hasSelection && defaultCoreIds.has(node.id);
            const baseLabel = node.kind === 'account'
              ? (preferReadableName
                ? (node.name || node.display_name || node.username || node.id)
                : (node.username || node.name || node.id))
              : (node.display_name || node.name || node.id);
            const label = node.synthetic && node.memberCount > 1
              ? baseLabel + ' (' + node.memberCount + ')'
              : baseLabel;
            ctx.save();
            ctx.globalAlpha = intro.alpha;
            ctx.font = node.kind === 'you' ? '800 13px Inter, sans-serif' : '700 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = node.kind === 'account' ? '#cfe7ff' : (node.id === selectedNodeId ? '#ffffff' : '#d7ecff');
            ctx.fillText(label, x, y + dropY + r + 14);
            ctx.restore();
          }
        });

        if (selectedNodeId) {
          const node = processed.nodes.find((item) => item.id === selectedNodeId);
          if (node) {
            ctx.save();
            ctx.font = '700 12px Inter, sans-serif';
            ctx.fillStyle = node.kind === 'you' ? '#ff5c55' : '#96e0f7';
            ctx.textAlign = 'left';
            ctx.fillText(node.kind.toUpperCase(), node.x + 20, node.y - 20);
            ctx.restore();
          }
        }

        ctx.restore();
      };

      const ticked = () => {
        processed.nodes.forEach((node) => {
          positionCache.set(node.id, { x: node.x, y: node.y, vx: node.vx, vy: node.vy });
        });
        render();
      };
      simulation.on('tick', ticked);
      renderFnRef.current = render;
      enterFnRef.current = startIntro;

      // 将指定节点平滑居中(供搜索聚焦), 节点坐标未就绪时返回 false 由外层重试
      const focusNodeById = (id) => {
        const target = processed.nodes.find((n) => n.id === id);
        if (!target || target.x == null || target.y == null) return false;
        const cw = container.clientWidth || width;
        const ch = container.clientHeight || height;
        // 右侧详情面板会遮挡, 将节点居中到面板左侧的可见区域
        const panelEl = typeof document !== 'undefined' ? document.querySelector('.detail-panel') : null;
        const panelW = panelEl ? panelEl.offsetWidth : 0;
        const centerX = (cw - panelW) / 2;
        const curK = transformRef.current ? transformRef.current.k : 1;
        const k = Math.max(curK || 1, 1.25);
        const nextTransform = d3.zoomIdentity
          .translate(centerX - target.x * k, ch / 2 - target.y * k)
          .scale(k);
        d3.select(canvas).transition().duration(550).call(zoom.transform, nextTransform);
        return true;
      };
      focusFnRef.current = focusNodeById;
      render();

      let dragNode = null;
      let downClientX = 0;
      let downClientY = 0;
      const findNode = (x, y) => {
        const [px, py] = transform.invert([x, y]);
        let closest = null;
        let closestDist = Infinity;
        processed.nodes.forEach((node) => {
          const r = node.kind === 'you' ? 26 : node.kind === 'account' ? 20 : node.kind === 'provider' || node.kind === 'identifier' ? 16 : 13;
          const dx = px - node.x;
          const dy = py - node.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= r + 8 && dist < closestDist) {
            closest = node;
            closestDist = dist;
          }
        });
        return closest;
      };

      const onPointerDown = (event) => {
        downClientX = event.clientX;
        downClientY = event.clientY;
        const rect = canvas.getBoundingClientRect();
        const node = findNode(event.clientX - rect.left, event.clientY - rect.top);
        if (node && node.kind !== 'you') {
          dragNode = node;
          node.fx = node.x;
          node.fy = node.y;
          simulation.alphaTarget(0.25).restart();
        }
      };

      const onPointerMove = (event) => {
        if (!dragNode) return;
        const rect = canvas.getBoundingClientRect();
        const [px, py] = transform.invert([event.clientX - rect.left, event.clientY - rect.top]);
        dragNode.fx = px;
        dragNode.fy = py;
      };

      const onPointerUp = (event) => {
        if (dragNode) {
          dragNode.fx = null;
          dragNode.fy = null;
          dragNode = null;
          simulation.alphaTarget(0);
        }
      };

      const onClick = (event) => {
        const moved = Math.hypot(event.clientX - downClientX, event.clientY - downClientY);
        if (moved > 5) return;
        const rect = canvas.getBoundingClientRect();
        const node = findNode(event.clientX - rect.left, event.clientY - rect.top);
        if (node) {
          onSelectNode(node);
          if (focusFnRef.current) focusFnRef.current(node.id);
          return;
        }
        const [px, py] = transform.invert([event.clientX - rect.left, event.clientY - rect.top]);
        let picked = null;
        processed.links.forEach((link) => {
          if (link.source?.x == null || link.target?.x == null) return;
          const mx = (link.source.x + link.target.x) / 2;
          const my = (link.source.y + link.target.y) / 2;
          const dx = px - mx;
          const dy = py - my;
          if (Math.sqrt(dx * dx + dy * dy) < 20) {
            picked = link;
          }
        });
        if (picked) {
          onSelectRelationship(picked);
        } else if (onClearSelection) {
          onClearSelection();
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointerleave', onPointerUp);
      canvas.addEventListener('click', onClick);

      // 右键节点弹出上下文菜单 (编辑/删除)
      const onContextMenu = (event) => {
        const rect = canvas.getBoundingClientRect();
        const node = findNode(event.clientX - rect.left, event.clientY - rect.top);
        if (!node || node.synthetic) return;
        event.preventDefault();
        if (onNodeContextMenu) onNodeContextMenu(node, event.clientX, event.clientY);
      };
      canvas.addEventListener('contextmenu', onContextMenu);

      const resizeObserver = new ResizeObserver(() => {
        const nextWidth = container.clientWidth || width;
        const nextHeight = container.clientHeight || height;
        canvas.width = nextWidth * dpr;
        canvas.height = nextHeight * dpr;
        canvas.style.width = nextWidth + 'px';
        canvas.style.height = nextHeight + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        simulation.force('center', d3.forceCenter(nextWidth / 2, nextHeight / 2));
        if (shouldPinRoot) {
          rootNode.fx = nextWidth / 2;
          rootNode.fy = nextHeight / 2;
        }
        processed.nodes.forEach((node) => {
          positionCache.set(node.id, { x: node.x, y: node.y, vx: node.vx, vy: node.vy });
        });
        simulation.alpha(0.35).restart();
      });
      resizeObserver.observe(container);

      return () => {
        if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(introRaf);
        simulation.stop();
        renderFnRef.current = null;
        focusFnRef.current = null;
        enterFnRef.current = null;
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointerleave', onPointerUp);
        canvas.removeEventListener('click', onClick);
        canvas.removeEventListener('contextmenu', onContextMenu);
      };
    }, [processed, layoutMode, onSelectNode, onSelectRelationship, onClearSelection, onNodeContextMenu]);

    return html`
      <div ref=${containerRef} className="graph-canvas-wrap">
        <canvas ref=${canvasRef} className="graph-canvas"></canvas>
      </div>
    `;
  }

  class ErrorBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
      return { error: error };
    }
    componentDidCatch(error, info) {
      try { console.error('[IdentityGraph] render error:', error, info); } catch (e) {}
    }
    render() {
      if (this.state.error) {
        const message = (this.state.error && this.state.error.message) || String(this.state.error);
        return html`
          <div style=${{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'rgba(3,8,16,0.92)', color: '#d7ecff', fontFamily: 'Inter, system-ui, sans-serif' }}>
            <div style=${{ maxWidth: 480, width: '100%', background: '#0f172a', border: '1px solid #23324a', borderRadius: 12, padding: '28px', textAlign: 'center', boxShadow: '0 18px 60px rgba(0,0,0,0.5)' }}>
              <div style=${{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>图谱渲染出现异常</div>
              <pre style=${{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12, color: '#fda4a4', background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12, margin: '0 0 18px', textAlign: 'left' }}>${message}</pre>
              <button type="button" onClick=${() => window.location.reload()} style=${{ cursor: 'pointer', padding: '9px 22px', borderRadius: 8, border: '1px solid #96e0f7', background: 'rgba(150,224,247,0.12)', color: '#d7ecff', fontWeight: 700 }}>重新加载图谱</button>
            </div>
          </div>`;
      }
      return this.props.children;
    }
  }

  const BOOT_LINES = [
    { text: 'INITIALIZING IDENTITY MAP...', ok: false },
    { text: 'FETCHING NODES & LINKS [OK]', ok: true },
    { text: 'WARMING ICON CACHE...', ok: false },
    { text: 'CALIBRATING FORCE LAYOUT...', ok: false },
    { text: 'LINKING RELATIONS [OK]', ok: true },
    { text: 'ALL SYSTEMS NOMINAL - MAP ONLINE', ok: true },
  ];

  function preloadImageUrls(urls, timeoutMs) {
    const uniq = Array.from(new Set((urls || []).filter(Boolean)));
    if (!uniq.length) return Promise.resolve();
    const loadOne = (u) => new Promise((resolve) => {
      const img = new Image();
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      img.onload = finish;
      img.onerror = finish;
      img.src = u;
      if (img.complete && img.naturalWidth > 0) finish();
    });
    return Promise.race([
      Promise.all(uniq.map(loadOne)),
      new Promise((resolve) => { window.setTimeout(resolve, timeoutMs); }),
    ]);
  }

  const LLM_REL_TYPES = ['owns', 'belongs_to', 'binds', 'verifies', 'login_by'];
  const LLM_NODE_KINDS = ['account', 'provider', 'identifier', 'you'];

  // LLM 自然语言导入：本地模型抽取 → 对齐 → 人工勾选/修正 → 确认后才写库
  const LLM_LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '0.0.0.0', '[::1]'];

  const LLM_PRESETS = [
    { name: 'Ollama 本机', base_url: 'http://localhost:11434/v1', model: 'qwen2.5:7b', allow_remote: false,
      models: [
        'qwen2.5:7b', 'qwen2.5:14b', 'qwen2.5:32b', 'qwen2.5:72b',
        'qwen3:8b', 'qwen3:14b', 'qwen3:32b',
        'llama3.1:8b', 'llama3.1:70b', 'llama3.3:70b',
        'deepseek-r1:7b', 'deepseek-r1:14b', 'deepseek-r1:32b',
        'qwen2.5-coder:7b', 'qwen2.5-coder:14b', 'qwen2.5-coder:32b',
        'gemma2:9b', 'gemma2:27b',
        'mistral:7b', 'mistral-nemo:12b',
        'phi3.5:14b', 'yi:34b', 'glm4:9b',
      ] },
    { name: 'LM Studio 本机', base_url: 'http://localhost:1234/v1', model: 'qwen2.5-7b-instruct', allow_remote: false,
      models: [
        'qwen2.5-7b-instruct', 'qwen2.5-14b-instruct', 'qwen2.5-32b-instruct',
        'qwen3-8b-instruct', 'qwen3-14b-instruct',
        'llama-3.2-3b-instruct', 'llama-3.1-8b-instruct', 'llama-3.1-70b-instruct', 'llama-3.3-70b-instruct',
        'deepseek-r1-distill-qwen-7b', 'deepseek-r1-7b', 'deepseek-r1-14b',
        'gemma-2-9b-it', 'gemma-2-27b-it',
        'mistral-7b-instruct', 'mistral-nemo-12b-instruct',
        'phi-3.5-mini-instruct', 'phi-3.5-14b-instruct',
      ] },
    { name: 'DeepSeek', base_url: 'https://api.deepseek.com/v1', model: 'deepseek-flash', allow_remote: true,
      models: [
        'deepseek-flash',       // V4.1 Flash（最新，推荐）
        'deepseek-v4-pro',      // V4 Pro
        'deepseek-v4-flash',    // 旧名兼容（路由到 V4.1 Flash）
        'deepseek-chat',        // 旧名（将弃用）
        'deepseek-reasoner',    // 旧名（将弃用）
      ] },
    { name: '智谱 GLM', base_url: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', allow_remote: true,
      models: [
        'glm-4-flash', 'glm-4', 'glm-4-plus', 'glm-4-air', 'glm-4-airx', 'glm-4-long',
        'glm-4-0520', 'glm-4-plus-0111', 'glm-4v-plus', 'glm-4.6',
      ] },
    { name: 'Kimi', base_url: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', allow_remote: true,
      models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k', 'moonshot-v1-auto'] },
    { name: 'OpenAI', base_url: 'https://api.openai.com/v1', model: 'gpt-4o-mini', allow_remote: true,
      models: [
        'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo',
        'gpt-4.1', 'gpt-4.1-mini', 'gpt-4.1-nano',
        'o1', 'o1-mini', 'o1-preview', 'o3', 'o3-mini',
      ] },
  ];

  function LlmImportDialog(props) {
    const open = props.open;
    const onClose = props.onClose;
    const onApplied = props.onApplied;
    const t = props.t;

    const [text, setText] = useState('');
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(false);
    const [applying, setApplying] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [nodeChecks, setNodeChecks] = useState({});
    const [nodeEdits, setNodeEdits] = useState({});
    const [relChecks, setRelChecks] = useState({});
    const [relEdits, setRelEdits] = useState({});
    // 模型设置子面板
    const [setOpen, setSetOpen] = useState(false);
    const [setForm, setSetForm] = useState(null);
    const [setBusy, setSetBusy] = useState(false);
    const [setMsg, setSetMsg] = useState(null);   // { ok: bool, text: string }
    const [testMsg, setTestMsg] = useState(null); // { ok: bool, text: string }
    const [modelDropdownOpen, setModelDropdownOpen] = useState(false);

    useEffect(() => {
      if (!open) return;
      setResult(null);
      setError('');
      setNotice('');
      setText('');
      setNodeChecks({});
      setNodeEdits({});
      setRelChecks({});
      setRelEdits({});
      getLlmStatus()
        .then(setStatus)
        .catch((e) => setError(`${t('llmStatusFail')}：${e.message}`));
    }, [open]);

    if (!open) return null;

    const edit = (setter, key, field, value) =>
      setter((prev) => ({ ...prev, [key]: { ...(prev[key] || {}), [field]: value } }));

    const setFormField = (field, value) => setSetForm((f) => ({ ...f, [field]: value }));

    const openSettings = () => {
      setError('');
      getLlmSettings()
        .then((s) => {
          setSetForm({
            base_url: s.base_url || '',
            model: s.model || '',
            api_key: '',
            api_key_set: !!s.api_key_set,
            api_key_hint: s.api_key_hint || '',
            allow_remote: !!s.allow_remote,
            timeout: s.timeout || 60,
          });
          setSetMsg(null);
          setTestMsg(null);
          setSetOpen(true);
        })
        .catch((e) => setError(`${t('llmSettingsFail')}：${e.message}`));
    };

    const saveSettings = async () => {
      if (!setForm) return;
      setSetBusy(true);
      setSetMsg(null);
      setTestMsg(null);
      try {
        const saved = await saveLlmSettings({
          base_url: setForm.base_url,
          model: setForm.model,
          api_key: setForm.api_key ? setForm.api_key : null, // 留空=保留已存
          allow_remote: !!setForm.allow_remote,
          timeout: Number(setForm.timeout) || 60,
        });
        setSetForm((f) => ({ ...f, api_key: '', api_key_set: saved.api_key_set, api_key_hint: saved.api_key_hint }));
        setSetMsg({ ok: true, text: t('llmSaved') });
        getLlmStatus().then(setStatus).catch(() => {}); // 刷新状态徽标
      } catch (e) {
        setSetMsg({ ok: false, text: e.message });
      } finally {
        setSetBusy(false);
      }
    };

    const testSettings = async () => {
      if (!setForm) return;
      setSetBusy(true);
      setTestMsg(null);
      try {
        const r = await testLlmSettings({
          base_url: setForm.base_url,
          model: setForm.model,
          api_key: setForm.api_key ? setForm.api_key : null,
          allow_remote: !!setForm.allow_remote,
          timeout: Number(setForm.timeout) || 60,
        });
        setTestMsg({ ok: r.ok, text: (r.ok ? t('llmTestOk') : t('llmTestFail')) + (r.message ? '：' + r.message : '') });
      } catch (e) {
        setTestMsg({ ok: false, text: t('llmTestFail') + '：' + e.message });
      } finally {
        setSetBusy(false);
      }
    };

    const runExtract = async () => {
      if (!text.trim()) return;
      setLoading(true);
      setError('');
      setNotice('');
      try {
        const data = await extractWithLlm(text.trim());
        setResult(data);
        const nc = {};
        data.nodes.forEach((n, i) => { nc[i] = n.align_status === 'new'; });
        setNodeChecks(nc);
        const rc = {};
        data.relationships.forEach((r, i) => { rc[i] = r.status !== 'duplicate'; });
        setRelChecks(rc);
        setNodeEdits({});
        setRelEdits({});
      } catch (e) {
        setError(`${t('llmExtractFail')}：${e.message}`);
      } finally {
        setLoading(false);
      }
    };

    const confirmApply = async () => {
      if (!result) return;
      const nodes = result.nodes
        .map((n, i) => ({ n, i }))
        .filter(({ i }) => nodeChecks[i])
        .map(({ n, i }) => ({ ...n, ...(nodeEdits[i] || {}) }));
      const rels = result.relationships
        .map((r, i) => ({ r, i }))
        .filter(({ i }) => relChecks[i])
        .map(({ r, i }) => ({ ...r, ...(relEdits[i] || {}) }));
      if (!nodes.length && !rels.length) return;
      setApplying(true);
      setError('');
      setNotice('');
      try {
        const applied = await applyLlmChanges({ nodes, relationships: rels });
        if (onApplied) await onApplied(applied);
        if (applied.skipped_relationships > 0) {
          setNotice(`${t('llmApplySkipped')}（${applied.skipped_relationships}）`);
        } else {
          setResult(null);
          setText('');
          onClose();
        }
      } catch (e) {
        setError(`${t('llmApplyFail')}：${e.message}`);
      } finally {
        setApplying(false);
      }
    };

    const checkedCount =
      (result ? result.nodes.filter((_, i) => nodeChecks[i]).length : 0) +
      (result ? result.relationships.filter((_, i) => relChecks[i]).length : 0);

    const pct = (v) => Math.round((v ?? 0) * 100) + '%';

    let formHost = '';
    let formIsLocal = true;
    let modelOptions = [];
    if (setForm) {
      try { formHost = new URL(setForm.base_url).hostname.toLowerCase(); } catch (e) { formHost = ''; }
      formIsLocal = LLM_LOCAL_HOSTS.indexOf(formHost) !== -1;
      const matched = LLM_PRESETS.find((p) => p.base_url === setForm.base_url);
      if (matched && matched.models) modelOptions = matched.models;
      else if (setForm.model) modelOptions = [setForm.model];
    }

    return html`
      <div className="modal-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal modal--wide">
          <div className="panel__title">${t('llmTitle')}</div>
          <div className="llm-status">
            ${status
              ? (status.available
                ? html`<span className="llm-status__badge llm-status__badge--ok">${t('llmModelOk')} · ${status.model}</span>`
                : html`<span className="llm-status__badge llm-status__badge--warn" title=${status.reason || ''}>${t('llmModelWarn')}</span>`)
              : null}
            ${result
              ? html`<span className="llm-status__badge">
                  ${t('llmEngine')}：${result.source === 'llm' ? result.model : t('llmRuleEngine')}
                </span>`
              : null}
            <button type="button" className="llm-status__gear" onClick=${openSettings}>⚙ ${t('llmSettings')}</button>
          </div>

          <textarea
            className="modal__textarea"
            value=${text}
            onInput=${(e) => setText(e.target.value)}
            placeholder=${t('llmPlaceholder')}
          ></textarea>
          <div className="modal__actions">
            <button className="toolbar__button" onClick=${onClose}>${t('close')}</button>
            <button className="toolbar__button" onClick=${runExtract} disabled=${loading || !text.trim()}>
              ${loading ? t('llmExtracting') : t('llmExtract')}
            </button>
          </div>

          ${error ? html`<div className="llm-warning">${error}</div>` : null}
          ${notice ? html`<div className="llm-warning">⚠ ${notice}</div>` : null}

          ${result && result.warnings && result.warnings.length > 0
            ? html`<div className="llm-warning">
                ${result.warnings.map((w, i) => html`<div key=${i}>⚠ ${w}</div>`)}
              </div>`
            : null}

          ${result ? html`
            <div className="llm-confirm">
              <div className="llm-section-title">${t('llmNodesTitle')}</div>
              ${result.nodes.length === 0 ? html`<div className="llm-empty">${t('llmNoEntity')}</div>` : null}
              <div className="llm-list">
                ${result.nodes.map((node, i) => html`
                  <div className=${'llm-item' + (nodeChecks[i] ? ' is-checked' : '')} key=${node.id + ':' + i}>
                    <label className="llm-check">
                      <input
                        type="checkbox"
                        checked=${!!nodeChecks[i]}
                        onChange=${(e) => setNodeChecks((prev) => ({ ...prev, [i]: e.target.checked }))}
                      />
                      <span className=${'llm-badge llm-badge--' + node.align_status}>
                        ${node.align_status === 'new' ? t('llmNew') : t('llmExisting')}
                      </span>
                    </label>
                    <div className="llm-item__body">
                      <div className="llm-item__row">
                        ${node.align_status === 'new' ? html`
                          <input
                            className="llm-edit llm-edit--id"
                            value=${(nodeEdits[i]?.id) ?? node.id}
                            onChange=${(e) => edit(setNodeEdits, i, 'id', e.target.value)}
                            title="ID"
                          />
                          <input
                            className="llm-edit"
                            value=${(nodeEdits[i]?.name) ?? node.name}
                            onChange=${(e) => edit(setNodeEdits, i, 'name', e.target.value)}
                          />
                          <select
                            className="llm-edit llm-edit--select"
                            value=${(nodeEdits[i]?.kind) ?? node.kind}
                            onChange=${(e) => edit(setNodeEdits, i, 'kind', e.target.value)}
                            title=${t('llmKind')}
                          >
                            ${LLM_NODE_KINDS.map((k) => html`<option key=${k} value=${k}>${k}</option>`)}
                          </select>
                        ` : html`
                          <span className="llm-item__name">${node.name} <em>${node.id}</em></span>
                          <span className="llm-item__meta">${t('llmKind')}: ${node.kind}</span>
                        `}
                      </div>
                      ${node.align_status === 'new' && ((nodeEdits[i]?.kind) ?? node.kind) === 'identifier' ? html`
                        <div className="llm-item__row">
                          <input
                            className="llm-edit llm-edit--id"
                            value=${(nodeEdits[i]?.phone) ?? node.phone ?? ''}
                            onChange=${(e) => edit(setNodeEdits, i, 'phone', e.target.value)}
                            placeholder="phone"
                          />
                          <input
                            className="llm-edit llm-edit--id"
                            value=${(nodeEdits[i]?.email) ?? node.email ?? ''}
                            onChange=${(e) => edit(setNodeEdits, i, 'email', e.target.value)}
                            placeholder="email"
                          />
                        </div>` : null}
                      ${node.align_status === 'new' && ['provider', 'account'].includes((nodeEdits[i]?.kind) ?? node.kind) ? html`
                        <div className="llm-item__row">
                          <input
                            className="llm-edit llm-edit--id"
                            value=${(nodeEdits[i]?.platform) ?? node.platform ?? ''}
                            onChange=${(e) => edit(setNodeEdits, i, 'platform', e.target.value)}
                            placeholder="platform"
                          />
                        </div>` : null}
                      <div className="llm-item__note">
                        ${t('llmConf')} ${pct(node.confidence)} · ${node.reason}
                        ${node.align_status === 'existing' && node.matched_node_id
                          ? ` · ${t('llmAlignedTo')} ${node.matched_node_id}` : ''}
                        ${node.mentions && node.mentions.length > 1 ? ` · 原文：${node.mentions.join(' / ')}` : ''}
                      </div>
                    </div>
                  </div>
                `)}
              </div>

              <div className="llm-section-title">${t('llmRelsTitle')}</div>
              ${result.relationships.length === 0 ? html`<div className="llm-empty">${t('llmNoRel')}</div>` : null}
              <div className="llm-list">
                ${result.relationships.map((rel, i) => html`
                  <div className=${'llm-item' + (relChecks[i] ? ' is-checked' : '')} key=${rel.id + ':' + i}>
                    <label className="llm-check">
                      <input
                        type="checkbox"
                        checked=${!!relChecks[i]}
                        onChange=${(e) => setRelChecks((prev) => ({ ...prev, [i]: e.target.checked }))}
                      />
                      <span className=${'llm-badge llm-badge--' + (rel.status === 'duplicate' ? 'dup' : 'new')}>
                        ${rel.status === 'duplicate' ? t('llmDup') : t('llmRelNew')}
                      </span>
                    </label>
                    <div className="llm-item__body">
                      <div className="llm-item__row">
                        <select
                          className="llm-edit llm-edit--select"
                          value=${(relEdits[i]?.source) ?? rel.source}
                          onChange=${(e) => edit(setRelEdits, i, 'source', e.target.value)}
                        >
                          ${result.nodes.map((n) => html`<option key=${n.id} value=${n.id}>${n.id}</option>`)}
                        </select>
                        <span className="llm-item__arrow">→</span>
                        <select
                          className="llm-edit llm-edit--select"
                          value=${(relEdits[i]?.relation_type) ?? rel.relation_type}
                          onChange=${(e) => edit(setRelEdits, i, 'relation_type', e.target.value)}
                        >
                          ${LLM_REL_TYPES.map((tp) => html`<option key=${tp} value=${tp}>${tp}</option>`)}
                        </select>
                        <span className="llm-item__arrow">→</span>
                        <select
                          className="llm-edit llm-edit--select"
                          value=${(relEdits[i]?.target) ?? rel.target}
                          onChange=${(e) => edit(setRelEdits, i, 'target', e.target.value)}
                        >
                          ${result.nodes.map((n) => html`<option key=${n.id} value=${n.id}>${n.id}</option>`)}
                        </select>
                        <span className="llm-item__meta">${t('llmConf')} ${pct(rel.confidence)}</span>
                      </div>
                      ${rel.note ? html`<div className="llm-item__note">${rel.note}</div>` : null}
                    </div>
                  </div>
                `)}
              </div>

              <div className="modal__actions">
                <span className="llm-count">${t('llmChecked')} ${checkedCount}</span>
                <button
                  className="toolbar__button"
                  onClick=${confirmApply}
                  disabled=${applying || checkedCount === 0}
                >
                  ${applying ? t('llmApplying') : t('llmApply')}
                </button>
              </div>
            </div>` : null}
        </div>

        ${setOpen && setForm ? html`
          <div
            className="modal-backdrop modal-backdrop--top"
            onMouseDown=${(e) => { if (e.target === e.currentTarget) setSetOpen(false); }}
          >
            <div className="modal">
              <div className="panel__title">${t('llmSettings')}</div>

              <div className="llm-set__field">
                <label className="detail-edit__label">${t('llmPreset')}</label>
                <div className="llm-set__presets">
                  ${LLM_PRESETS.map((p) => html`
                    <button
                      key=${p.name}
                      type="button"
                      className=${'llm-set__preset' + (setForm.base_url === p.base_url && setForm.model === p.model ? ' is-active' : '')}
                      onClick=${() => setSetForm((f) => ({ ...f, base_url: p.base_url, model: p.model, allow_remote: p.allow_remote }))}
                    >${p.name}</button>`)}
                </div>
              </div>

              <div className="llm-set__field">
                <label className="detail-edit__label">${t('llmBaseUrl')}</label>
                <input
                  className="detail-edit__input"
                  value=${setForm.base_url}
                  placeholder="http://localhost:11434/v1"
                  onInput=${(e) => setFormField('base_url', e.target.value)}
                  spellcheck=${false}
                  autoComplete="off"
                />
              </div>

              <div className="llm-set__row">
                <div className="llm-set__field llm-set__field--grow">
                  <label className="detail-edit__label">${t('llmModelName')}</label>
                  <div className="llm-set__combo">
                    <input
                      className="detail-edit__input llm-set__combo-input"
                      value=${setForm.model}
                      placeholder="qwen2.5:7b"
                      onFocus=${() => setModelDropdownOpen(true)}
                      onInput=${(e) => { setFormField('model', e.target.value); setModelDropdownOpen(true); }}
                      onBlur=${() => setTimeout(() => setModelDropdownOpen(false), 150)}
                      spellcheck=${false}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="llm-set__combo-btn"
                      onMouseDown=${(e) => { e.preventDefault(); setModelDropdownOpen((o) => !o); }}
                      tabIndex=${-1}
                    >▾</button>
                    ${modelDropdownOpen ? html`
                      <div className="llm-set__dropdown">
                        ${modelOptions.length
                          ? modelOptions.map((m) => html`
                              <div
                                className=${'llm-set__dropdown-item' + (m === setForm.model ? ' is-active' : '')}
                                onMouseDown=${(e) => { e.preventDefault(); setFormField('model', m); setModelDropdownOpen(false); }}
                              >${m}</div>`)
                          : html`<div className="llm-set__dropdown-empty">（可手动输入模型名）</div>`}
                      </div>
                    ` : null}
                  </div>
                </div>
                <div className="llm-set__field llm-set__field--small">
                  <label className="detail-edit__label">${t('llmTimeout')}</label>
                  <input
                    className="detail-edit__input"
                    type="number"
                    min="5"
                    max="300"
                    value=${setForm.timeout}
                    onInput=${(e) => setFormField('timeout', e.target.value)}
                  />
                </div>
              </div>

              <div className="llm-set__field">
                <label className="detail-edit__label">${t('llmApiKey')}</label>
                <input
                  className="detail-edit__input"
                  type="password"
                  value=${setForm.api_key}
                  placeholder=${setForm.api_key_set ? (setForm.api_key_hint + ' · ' + t('llmApiKeyKeep')) : ''}
                  onInput=${(e) => setFormField('api_key', e.target.value)}
                  autoComplete="new-password"
                  spellcheck=${false}
                />
              </div>

              <label className="llm-check">
                <input
                  type="checkbox"
                  checked=${setForm.allow_remote}
                  onChange=${(e) => setFormField('allow_remote', e.target.checked)}
                />
                <span>${t('llmAllowRemote')}</span>
              </label>

              ${formIsLocal
                ? html`<div className="llm-set__hint">✓ ${t('llmLocalOk')}</div>`
                : (setForm.allow_remote
                  ? html`<div className="llm-warning llm-warning--danger">⚠ ${t('llmRemoteWarn')}</div>`
                  : html`<div className="llm-warning">⚠ ${t('llmRemoteBlocked')}</div>`)}

              ${setMsg ? html`<div className=${'llm-warning' + (setMsg.ok ? ' llm-set__msg-ok' : '')}>${setMsg.ok ? '✓ ' : ''}${setMsg.text}</div>` : null}
              ${testMsg ? html`<div className=${'llm-warning' + (testMsg.ok ? ' llm-set__msg-ok' : '')}>${testMsg.ok ? '✓ ' : ''}${testMsg.text}</div>` : null}

              <div className="modal__actions">
                <button className="toolbar__button" onClick=${() => setSetOpen(false)}>${t('close')}</button>
                <button className="toolbar__button" onClick=${testSettings} disabled=${setBusy}>
                  ${setBusy && !setMsg ? t('llmTesting') : t('llmTest')}
                </button>
                <button className="toolbar__button" onClick=${saveSettings} disabled=${setBusy}>
                  ${setBusy ? t('llmSaving') : t('llmSave')}
                </button>
              </div>
            </div>
          </div>` : null}
      </div>
    `;
  }

  function App() {
    const [locale, setLocale] = useState('zh');
    const [query, setQuery] = useState('');
    // 搜索结果循环导航: { term, matches, index } 放 ref 避免 Enter 连按闭包过期; searchNav 驱动 UI 计数
    const searchNavRef = useRef({ term: '', matches: [], index: -1 });
    const [searchNav, setSearchNav] = useState({ total: 0, index: -1 });
    const [layoutMode, setLayoutMode] = useState('spider');
    const [displayMode, setDisplayMode] = useState('full');
    const [viewMode, setViewMode] = useState('graph');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [filters, setFilters] = useState({ kinds: visibleKinds, depth: 1 });
    const [graph, setGraph] = useState({ nodes: [], relationships: [] });
    const [selectedNode, setSelectedNode] = useState(null);
    const [focusReq, setFocusReq] = useState({ id: null, nonce: 0 });
    const [selectedRelationship, setSelectedRelationship] = useState(null);
    const [neighbors, setNeighbors] = useState(null);
    const [importOpen, setImportOpen] = useState(false);
    const [llmImportOpen, setLlmImportOpen] = useState(false);
    const [addNodeOpen, setAddNodeOpen] = useState(false);
    const [addRelOpen, setAddRelOpen] = useState(false);
    const [addRelSource, setAddRelSource] = useState(null);
    const [addRelTarget, setAddRelTarget] = useState(null);
    const [contextMenu, setContextMenu] = useState(null);
    const [pendingDeleteNode, setPendingDeleteNode] = useState(null);
    const [editNonce, setEditNonce] = useState(0);
    const [dataState, setDataState] = useState('loading');
    const [searchState, setSearchState] = useState('idle');
    const [bootFading, setBootFading] = useState(false);
    const [bootDone, setBootDone] = useState(false);
    const [enterNonce, setEnterNonce] = useState(0);
    const [introDelayMs, setIntroDelayMs] = useState(560); // 首启对齐 overlay 600ms 淡出; 切换视图时改 40
    const loadRetryRef = useRef(null);
    const bootStartedRef = useRef(false);
    const bootTimersRef = useRef([]);
    const neighborReqRef = useRef(0);
    // GraphCanvas 挂载后写进来的"当前坐标快照"取数函数，导出 HTML 时用
    const exportSnapshotRef = useRef(null);
    const t = createT(locale);

    const clearLoadRetry = useCallback(() => {
      if (loadRetryRef.current) {
        window.clearTimeout(loadRetryRef.current);
        loadRetryRef.current = null;
      }
    }, []);

    const loadGraph = async (attempt = 1) => {
      clearLoadRetry();
      setDataState('loading');
      try {
        const data = await getOverview(1000);
        if (Array.isArray(data?.nodes) && Array.isArray(data?.relationships)) {
          setGraph({ nodes: data.nodes, relationships: data.relationships });
          setDataState(data.nodes.length > 0 ? 'ready' : 'empty');
          return;
        }
        throw new Error('Invalid graph response');
      } catch {
        if (attempt < 10) {
          setDataState('loading');
          loadRetryRef.current = window.setTimeout(() => {
            loadGraph(attempt + 1);
          }, 1500);
          return;
        }
        setGraph({ nodes: [], relationships: [] });
        setDataState('error');
      }
    };

    useEffect(() => {
      loadGraph();
      return () => {
        clearLoadRetry();
      };
    }, []);

    const displayGraph = useMemo(() => graph, [graph]);

    const neighborIds = useMemo(() => {
      if (!neighbors?.nodes) return null;
      return new Set(neighbors.nodes.map((node) => node.id));
    }, [neighbors]);

    const graphHighlightIds = useMemo(() => {
      const localNeighborIds = selectedNode
        ? new Set(displayGraph.relationships
            .filter((rel) => rel.source === selectedNode.id || rel.target === selectedNode.id)
            .map((rel) => rel.source === selectedNode.id ? rel.target : rel.source))
        : null;
      const sourceIds = neighborIds || localNeighborIds;
      if (!sourceIds || displayMode !== 'overview') return sourceIds;
      const accountGroupIds = new Map();
      displayGraph.nodes.filter((node) => node.synthetic && node.memberCount === 1).forEach((group) => {
        (group.members || []).forEach((member) => accountGroupIds.set(member.id, group.id));
      });
      return new Set([...sourceIds].map((id) => accountGroupIds.get(id) || id));
    }, [neighborIds, displayGraph, displayMode, selectedNode]);

    const filteredGraph = useMemo(() => {
      const nodes = displayGraph.nodes.filter((node) => filters.kinds.includes(node.kind));
      const nodeIds = new Set(nodes.map((node) => node.id));
      const relationships = displayGraph.relationships.filter(
        (rel) => nodeIds.has(rel.source) && nodeIds.has(rel.target)
      );
      return { nodes: nodes, relationships: relationships };
    }, [displayGraph, filters]);

    const displayStats = useMemo(() => ({
      nodes: filteredGraph.nodes.length,
      relationships: filteredGraph.relationships.length
    }), [filteredGraph]);

    // First-load boot overlay: keep the "INITIALIZING MAP" screen up until node
    // icons are warmed in the cache (with a hard timeout) and the force layout has
    // had a moment to settle, so the user never sees icons popping in one by one.
    useEffect(() => {
      if (bootDone || bootStartedRef.current) return;
      if (dataState !== 'ready' || !Array.isArray(filteredGraph.nodes) || filteredGraph.nodes.length === 0) return;
      bootStartedRef.current = true;
      const startedAt = Date.now();
      const minVisibleMs = 1400;
      const iconUrls = filteredGraph.nodes.map((n) => iconUrlForNode(n));
      let cancelled = false;
      preloadImageUrls(iconUrls, 4200).then(() => {
        if (cancelled) return;
        const rest = Math.max(0, minVisibleMs - (Date.now() - startedAt));
        const t1 = window.setTimeout(() => {
          if (cancelled) return;
          setBootFading(true);
          setEnterNonce(Date.now());
          const t2 = window.setTimeout(() => { if (!cancelled) setBootDone(true); }, 650);
          bootTimersRef.current.push(t2);
        }, rest);
        bootTimersRef.current.push(t1);
      });
      return () => {
        cancelled = true;
        bootTimersRef.current.forEach((tid) => window.clearTimeout(tid));
        bootTimersRef.current = [];
      };
    }, [bootDone, dataState, filteredGraph.nodes]);

    const searchMessage = searchState === 'empty'
      ? t('noSearchResults')
      : searchState === 'error'
        ? t('searchFailed')
        : null;

    // direction: 1 = 下一个 (Enter), -1 = 上一个 (Shift+Enter); 同一关键词连按在结果内循环
    const handleSearch = async (direction = 1) => {
      const term = query.trim();
      if (!term) {
        setSearchState('idle');
        setSearchNav({ total: 0, index: -1 });
        return;
      }
      clearLoadRetry();
      const nav = searchNavRef.current;
      let matches;
      let idx;
      if (nav.term === term && nav.matches.length > 0) {
        // 同一关键词: 纯本地循环, 不再请求
        matches = nav.matches;
        idx = (nav.index + direction + matches.length) % matches.length;
      } else {
        try {
          const results = await searchNodes(term);
          if (!Array.isArray(results) || results.length === 0) {
            searchNavRef.current = { term, matches: [], index: -1 };
            setSearchNav({ total: 0, index: -1 });
            setSearchState('empty');
            return;
          }
          matches = results;
          idx = direction >= 0 ? 0 : matches.length - 1;
        } catch {
          setSearchState('error');
          return;
        }
      }
      searchNavRef.current = { term, matches, index: idx };
      setSearchNav({ total: matches.length, index: idx });
      setSearchState('ready');
      // 后端曾经连不上而进入 error 态时，搜索成功说明它已恢复：
      // 必须把 dataState 拉回 ready，否则画布永远不渲染，看起来"搜索没反应"。
      setDataState('ready');
      setDisplayMode('full');
      // 整批结果并入图谱, 循环切换时目标节点都已存在
      setGraph((prev) => ({ nodes: dedupeById([...prev.nodes, ...matches]), relationships: prev.relationships }));
      const node = matches[idx];
      setSelectedNode(node);
      setSelectedRelationship(null);
      setIsDetailsOpen(true);
      setFocusReq({ id: node.id, nonce: Date.now() });
      const reqId = ++neighborReqRef.current;
      try {
        const data = await getNeighbors(node.id, 1);
        if (reqId === neighborReqRef.current) setNeighbors(data);
      } catch {
        if (reqId === neighborReqRef.current) setNeighbors(null);
      }
    };

    const handleQueryChange = (value) => {
      setQuery(value);
      // 关键词变了就清掉旧的 N/M 计数
      if (value.trim() !== searchNavRef.current.term) {
        setSearchNav({ total: 0, index: -1 });
      }
    };

    const handleSelectNode = useCallback(async (node) => {
      if (!node) return;
      clearLoadRetry();
      if (!node.synthetic) {
        setGraph((prev) => {
          const exists = prev.nodes.some((n) => n.id === node.id);
          if (exists) return prev;
          return { ...prev, nodes: dedupeById([...prev.nodes, node]) };
        });
      }
      setSelectedNode(node);
      setSelectedRelationship(null);
      setNeighbors(null);
      setIsDetailsOpen(true);
      if (node.synthetic) return;
      const reqId = ++neighborReqRef.current;
      try {
        const data = await getNeighbors(node.id, 1);
        if (reqId !== neighborReqRef.current) return;
        setNeighbors(data);
      } catch {
        if (reqId === neighborReqRef.current) setNeighbors(null);
      }
    }, [clearLoadRetry]);

    const handleSelectMember = useCallback(async (node) => {
      setDisplayMode('full');
      await handleSelectNode(node);
    }, [handleSelectNode]);

    const handleSelectRelationship = useCallback((relationship) => {
      neighborReqRef.current++;
      setSelectedRelationship(relationship);
      setSelectedNode(null);
      setNeighbors(null);
      setIsDetailsOpen(true);
    }, []);

    const handleClearSelection = useCallback(() => {
      neighborReqRef.current++;
      setSelectedNode(null);
      setSelectedRelationship(null);
      setNeighbors(null);
      setIsDetailsOpen(false);
    }, []);

    const handleAddNode = async (payload) => {
      if (!payload || typeof payload !== 'object') return;
      const id = payload.id;
      const kind = payload.kind || 'account';
      const name = payload.name;
      const autoPick = payload.autoPick;
      if (!id) return;
      const node = { id: id, kind: kind, name: name };
      try {
        await createNode(node);
      } catch {
      }
      setGraph((prev) => {
        const exists = prev.nodes.some((n) => n.id === node.id);
        if (exists) return prev;
        return { ...prev, nodes: dedupeById([...prev.nodes, node]) };
      });
      if (autoPick === 'source') {
        setAddRelSource(node.id);
      } else if (autoPick === 'target') {
        setAddRelTarget(node.id);
      }
    };

    const handleCreateRelationship = async (payload) => {
      const source = payload.source;
      const target = payload.target;
      const relation_type = payload.relation_type || 'related_to';
      if (!source || !target || source === target) return;
      const ridOf = (x) => (x && typeof x === 'object' ? x.id : x);
      const duplicated = graph.relationships.some((r) => {
        const a = ridOf(r.source);
        const b = ridOf(r.target);
        const sameType = (r.relation_type || r.label) === relation_type;
        return sameType && ((a === source && b === target) || (a === target && b === source));
      });
      if (duplicated) { setAddRelOpen(false); return; }
      const id = 'rel_' + source + '__' + relation_type + '__' + target + '_' + Date.now().toString(36);
      const rel = { id: id, source: source, target: target, relation_type: relation_type, label: relation_type };
      try {
        await createRelationship(rel);
      } catch {
        // local fallback
      }
      setGraph((prev) => ({ ...prev, relationships: [...prev.relationships, rel] }));
      setAddRelOpen(false);
    };

    // 右键菜单"编辑": 选中节点 + 打开详情面板 + 通知面板进入内联编辑态
    const handleRequestEditNode = useCallback((node) => {
      if (!node || node.synthetic) return;
      setContextMenu(null);
      handleSelectNode(node);
      setIsDetailsOpen(true);
      setEditNonce(Date.now());
    }, [handleSelectNode]);

    const handleNodeContextMenu = useCallback((node, x, y) => {
      if (!node || node.synthetic) return;
      setContextMenu({
        node: node,
        x: Math.min(x, window.innerWidth - 160),
        y: Math.min(y, window.innerHeight - 130),
      });
    }, []);

    const handleUpdateNode = async (nodeId, payload) => {
      if (!nodeId || !payload) return;
      try {
        await updateNode(nodeId, payload);
      } catch {
        // 后端不可用时本地兜底
      }
      setGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, ...payload } : n)),
      }));
      setSelectedNode((prev) => (prev && prev.id === nodeId ? { ...prev, ...payload } : prev));
    };

    // 删除节点 (DETACH DELETE 会一并删除其所有关系)
    const handleDeleteNode = async (node) => {
      if (!node) return;
      const nodeId = node.id;
      try {
        await deleteNode(nodeId);
      } catch {
        // 后端不可用时本地兜底
      }
      setGraph((prev) => {
        const ridOf = (x) => (x && typeof x === 'object' ? x.id : x);
        return {
          nodes: prev.nodes.filter((n) => n.id !== nodeId),
          relationships: prev.relationships.filter((r) => ridOf(r.source) !== nodeId && ridOf(r.target) !== nodeId),
        };
      });
      neighborReqRef.current++;
      if (selectedNode && selectedNode.id === nodeId) {
        setSelectedNode(null);
        setNeighbors(null);
        setIsDetailsOpen(false);
      }
      setPendingDeleteNode(null);
      setContextMenu(null);
    };

    const handleImportJson = async (payload) => {
      try {
        await importJson(payload);
      } catch {
        // local fallback
      }
      await loadGraph();
      setImportOpen(false);
    };

    const handleImportCsv = async (csvText) => {
      try {
        await importCsv(csvText);
      } catch {
        // local fallback
      }
      await loadGraph();
      setImportOpen(false);
    };

    // 导出"现在看到的效果"：当前筛选后的节点 + 画布上的落定坐标 + 图标候选，
    // 打包成一个不依赖后端、双击就能看的 HTML 文件。
    const handleExportHtml = () => {
      const exporter = window.IdentityLoomExport;
      if (!exporter || typeof exporter.buildHtml !== 'function') {
        window.alert(t('exportHtmlMissing'));
        return;
      }
      try {
        const nodes = filteredGraph.nodes;
        if (!nodes.length) return;
        const snapshot = exportSnapshotRef.current ? exportSnapshotRef.current() : null;
        const fallback = radialFallbackPositions(nodes);
        const payloadNodes = nodes.map((node) => {
          const pos = (snapshot && snapshot[node.id]) || fallback[node.id] || {};
          return {
            id: node.id,
            kind: node.kind,
            name: node.name || node.id,
            display_name: node.display_name || null,
            platform: node.platform || null,
            username: node.username || null,
            memberCount: node.memberCount,
            x: typeof pos.x === 'number' ? Math.round(pos.x * 100) / 100 : null,
            y: typeof pos.y === 'number' ? Math.round(pos.y * 100) / 100 : null,
            icons: iconCandidatesForNode(node).slice(0, 3)
          };
        });
        const links = filteredGraph.relationships.map((rel) => ({
          source: typeof rel.source === 'object' ? rel.source.id : rel.source,
          target: typeof rel.target === 'object' ? rel.target.id : rel.target,
          type: rel.relation_type || rel.label || 'related_to'
        }));
        const stamp = localDateParts();
        const htmlText = exporter.buildHtml({
          title: t('appName'),
          exportedAt: stamp.label,
          layout: layoutMode === 'layered' ? t('layered') : t('spider'),
          selected: selectedNode ? selectedNode.id : null,
          nodes: payloadNodes,
          links: links
        });
        downloadTextFile(htmlText, 'identity-loom-' + stamp.date + '.html', 'text/html');
      } catch (err) {
        window.alert(t('exportHtmlFailed'));
      }
    };

    return html`
      <div className="app-shell">
        <${Toolbar}
          query=${query}
          onQueryChange=${handleQueryChange}
          onSearch=${handleSearch}
          searchTotal=${searchNav.total}
          searchIndex=${searchNav.index}
          onToggleLayout=${() => setLayoutMode((mode) => (mode === 'spider' ? 'layered' : 'spider'))}
          layoutMode=${layoutMode}
          displayMode=${displayMode}
          onToggleDisplayMode=${() => {
            const next = displayMode === 'overview' ? 'full' : 'overview';
            setDisplayMode(next);
            setSelectedNode(null);
            setSelectedRelationship(null);
            setNeighbors(null);
          }}
          viewMode=${viewMode}
          onToggleView=${() => {
            const next = viewMode === 'graph' ? 'list' : 'graph';
            setViewMode(next);
            // 切回图谱视图时触发入场动画 (无遮罩, 40ms 立即开始)
            if (next === 'graph') {
              setIntroDelayMs(40);
              setEnterNonce(Date.now());
            }
          }}
          locale=${locale}
          t=${t}
          onToggleLanguage=${() => setLocale((current) => (current === 'zh' ? 'en' : 'zh'))}
          onAddNode=${() => setAddNodeOpen(true)}
          onAddRelationship=${() => { setAddRelSource(null); setAddRelTarget(null); setAddRelOpen(true); }}
          onImport=${() => setImportOpen(true)}
          onExportHtml=${handleExportHtml}
          onLlmImport=${() => setLlmImportOpen(true)}
          onToggleSidebar=${() => setIsSidebarOpen((open) => !open)}
          isSidebarOpen=${isSidebarOpen}
          searchMessage=${searchMessage}
        />

        <div className="content">
          <div className="theme-radar" aria-hidden="true"></div>
          ${isSidebarOpen
            ? html`<${Sidebar}
                filters=${filters}
                setFilters=${setFilters}
                stats=${displayStats}
                locale=${locale}
                t=${t}
                onClose=${() => setIsSidebarOpen(false)}
              />`
            : null}
          <main className="graph-area">
            ${dataState !== 'ready'
              ? html`<div
                  className=${'graph-status graph-status--' + dataState}
                  onClick=${dataState === 'error' ? () => loadGraph() : null}
                  title=${dataState === 'error' ? (locale === 'zh' ? '点击重试' : 'Click to retry') : null}
                >
                  ${t(dataState === 'loading' ? 'loading' : dataState === 'empty' ? 'emptyGraph' : 'loadFailed')}
                  ${dataState === 'error'
                    ? html`<span className="graph-status__retry">${locale === 'zh' ? '（点击重试）' : ' (click to retry)'}</span>`
                    : null}
                </div>`
              : viewMode === 'graph'
              ? html`
                  <${GraphCanvas}
                    nodes=${filteredGraph.nodes}
                    relationships=${filteredGraph.relationships}
                    layoutMode=${layoutMode}
                    selectedNodeId=${selectedNode?.id}
                    focusNodeId=${focusReq.id}
                    focusNonce=${focusReq.nonce}
                    enterNonce=${enterNonce}
                    introDelayMs=${introDelayMs}
                    highlightIds=${graphHighlightIds}
                    onSelectNode=${handleSelectNode}
                    onSelectRelationship=${handleSelectRelationship}
                    onClearSelection=${handleClearSelection}
                    onNodeContextMenu=${handleNodeContextMenu}
                    snapshotRef=${exportSnapshotRef}
                  />
                `
              : html`
                  <${ListView}
                    nodes=${filteredGraph.nodes}
                    relationships=${filteredGraph.relationships}
                    selectedId=${selectedNode?.id}
                    onSelectNode=${handleSelectNode}
                    locale=${locale}
                    t=${t}
                  />
                `}
          </main>
          ${isDetailsOpen
            ? html`<${DetailPanel}
                node=${selectedNode}
                relationship=${selectedRelationship}
                neighbors=${neighbors}
                graphNodes=${filteredGraph.nodes}
                graphRelationships=${filteredGraph.relationships}
                onSelectNode=${handleSelectNode}
                onSelectMember=${handleSelectMember}
                onUpdateNode=${handleUpdateNode}
                editNonce=${editNonce}
                onClose=${() => setIsDetailsOpen(false)}
                locale=${locale}
                t=${t}
              />`
            : null}
        </div>

        <${ImportDialog}
          open=${importOpen}
          onClose=${() => setImportOpen(false)}
          onImportJson=${handleImportJson}
          onImportCsv=${handleImportCsv}
          locale=${locale}
          t=${t}
        />

        <${LlmImportDialog}
          open=${llmImportOpen}
          onClose=${() => setLlmImportOpen(false)}
          onApplied=${async () => { await loadGraph(); }}
          locale=${locale}
          t=${t}
        />

        <${AddNodeDialog}
          open=${addNodeOpen}
          onClose=${() => setAddNodeOpen(false)}
          nodes=${graph.nodes}
          onSubmit=${handleAddNode}
          locale=${locale}
        />

        <${AddRelationDialog}
          open=${addRelOpen}
          onClose=${() => setAddRelOpen(false)}
          nodes=${graph.nodes}
          onSubmit=${handleCreateRelationship}
          onAddNode=${handleAddNode}
          valueSource=${addRelSource}
          valueTarget=${addRelTarget}
          locale=${locale}
        />

        ${contextMenu ? html`
          <div
            className="ctx-overlay"
            onMouseDown=${(e) => { if (e.target === e.currentTarget) setContextMenu(null); }}
            onContextMenu=${(e) => { e.preventDefault(); setContextMenu(null); }}
          >
            <div className="ctx-menu" style=${{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }}>
              <div className="ctx-menu__title">${nodeLabel(contextMenu.node)}</div>
              <button className="ctx-menu__item" onClick=${() => handleRequestEditNode(contextMenu.node)}>
                <span className="ctx-menu__icon">✎</span>${t('edit')}
              </button>
              <button className="ctx-menu__item ctx-menu__item--danger" onClick=${() => { setPendingDeleteNode(contextMenu.node); setContextMenu(null); }}>
                <span className="ctx-menu__icon">✕</span>${t('delete')}
              </button>
            </div>
          </div>`
        : null}

        ${pendingDeleteNode ? html`
          <div className="modal-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) setPendingDeleteNode(null); }}>
            <div className="modal confirm-modal">
              <div className="panel__title">${locale === 'zh' ? '// 删除节点' : '// DELETE NODE'}</div>
              <div className="confirm-text">
                ${locale === 'zh' ? '确定删除节点' : 'Delete node'}
                <b> ${nodeLabel(pendingDeleteNode)} </b>
                ${locale === 'zh' ? '及其所有关系吗？此操作不可恢复。' : 'and all its relationships? This cannot be undone.'}
              </div>
              <div className="modal__actions">
                <button className="toolbar__button" onClick=${() => setPendingDeleteNode(null)}>${locale === 'zh' ? '取消' : 'Cancel'}</button>
                <button className="toolbar__button rel-submit confirm-danger" onClick=${() => handleDeleteNode(pendingDeleteNode)}>
                  ${locale === 'zh' ? '删 除' : 'DELETE'}
                </button>
              </div>
            </div>
          </div>`
        : null}

        ${!bootDone && (dataState === 'loading' || dataState === 'ready') ? html`
          <div className=${'init-overlay' + (bootFading ? ' init-overlay--fading' : '')} role="status" aria-label="Initializing map">
            <div className="init-dangle" aria-hidden="true">
              <div className="init-web"></div>
              <img className="init-spider" src=${spideyAvatarUrl} alt="" draggable="false" />
            </div>
            <div className="init-body">
              <div className="init-caption">INITIALIZING MAP...</div>
              <div className="init-boot">
                ${BOOT_LINES.map((line, idx) => html`<div
                    key=${idx}
                    className=${'init-boot__line' + (line.ok ? ' init-boot__line--ok' : '')}
                    style=${{ animationDelay: `${350 + idx * 190}ms` }}
                  >${line.text}</div>`)}
              </div>
            </div>
          </div>` : null}
      </div>
    `;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${ErrorBoundary}><${App} /><//>`);
})();
