return {
  inject: ['timer'],
  apply(ctx) {
    const slots = ctx.get('slots')
    const timer = ctx.get('timer')
    if (slots === undefined) return
    const NL = String.fromCharCode(10)
    const BS = String.fromCharCode(92)
    const css = [
      '.mcmod-panel { font-family: inherit; color: inherit; }',
      '.mcmod-panel .mcmod-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }',
      '.mcmod-panel .mcmod-title { font-weight: 600; font-size: 14px; }',
      '.mcmod-panel .mcmod-loaders { display: flex; gap: 6px; margin-bottom: 10px; }',
      '.mcmod-panel .mcmod-tab { padding: 4px 14px; border-radius: 6px; border: 1px solid var(--dsh-border, #444); background: transparent; color: inherit; cursor: pointer; font-size: 13px; }',
      '.mcmod-panel .mcmod-tab.active { background: #3b82f6; color: #fff; border-color: transparent; }',
      '.mcmod-panel .mcmod-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; margin-bottom: 4px; }',
      '.mcmod-panel .mcmod-field { display: flex; flex-direction: column; gap: 3px; font-size: 12px; min-width: 0; }',
      '.mcmod-panel .mcmod-field label { opacity: 0.75; }',
      '.mcmod-panel input, .mcmod-panel select, .mcmod-panel textarea { background: rgba(127,127,127,0.12); color: inherit; border: 1px solid var(--dsh-border, #444); border-radius: 6px; padding: 5px 8px; font-size: 13px; font-family: inherit; width: 100%; box-sizing: border-box; }',
      '.mcmod-panel .mcmod-full { grid-column: 1 / -1; }',
      '.mcmod-panel .mcmod-btns { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }',
      '.mcmod-panel button.mcmod-btn { padding: 5px 12px; border-radius: 6px; border: 1px solid var(--dsh-border, #444); background: rgba(127,127,127,0.18); color: inherit; cursor: pointer; font-size: 13px; }',
      '.mcmod-panel button.mcmod-btn:disabled { opacity: 0.5; cursor: not-allowed; }',
      '.mcmod-panel button.mcmod-primary { background: #3b82f6; color: #fff; border-color: transparent; }',
      '.mcmod-panel .mcmod-err { color: #f87171; white-space: pre-wrap; font-size: 12px; margin: 6px 0; }',
      '.mcmod-panel .mcmod-ok { color: #4ade80; font-size: 12px; margin: 6px 0; white-space: pre-wrap; }',
      '.mcmod-panel .mcmod-note { opacity: 0.7; font-size: 12px; }',
      '.mcmod-panel .mcmod-chip { font-size: 11px; padding: 2px 8px; border-radius: 10px; border: 1px solid var(--dsh-border, #444); margin-right: 6px; }',
      '.mcmod-panel .mcmod-log { background: #0b0f14; color: #d1d5db; border-radius: 8px; padding: 8px 10px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11.5px; max-height: 260px; overflow: auto; white-space: pre-wrap; word-break: break-all; margin-top: 8px; }',
      '.mcmod-panel .mcmod-files { font-size: 12px; opacity: 0.85; margin: 4px 0; }',
      '.mcmod-panel .mcmod-files code { background: rgba(127,127,127,0.15); padding: 1px 5px; border-radius: 4px; margin-right: 4px; }'
    ].join(NL)
    styles.insert(css)

    function Panel(props) {
      const h = React.createElement
      const [loader, setLoader] = React.useState('fabric')
      const [mcVersion, setMcVersion] = React.useState('')
      const [mcOptions, setMcOptions] = React.useState([])
      const [loaderVersion, setLoaderVersion] = React.useState('')
      const [mappings, setMappings] = React.useState('auto')
      const [yarnMappings, setYarnMappings] = React.useState('')
      const [loomVersion, setLoomVersion] = React.useState('')
      const [fabricApi, setFabricApi] = React.useState('')
      const [neogradleVersion, setNeogradleVersion] = React.useState('')
      const [mirror, setMirror] = React.useState('official')
      const [customMirror, setCustomMirror] = React.useState('')
      const [projectName, setProjectName] = React.useState('my-mod')
      const [modId, setModId] = React.useState('mymod')
      const [group, setGroup] = React.useState('com.example')
      const [modName, setModName] = React.useState('My Mod')
      const [author, setAuthor] = React.useState('Author')
      const [license, setLicense] = React.useState('MIT')
      const [modVersion, setModVersion] = React.useState('1.0.0')
      const [description, setDescription] = React.useState('A Minecraft mod.')
      const [outDir, setOutDir] = React.useState('')
      const [env, setEnv] = React.useState(null)
      const [note, setNote] = React.useState('')
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState('')
      const [scaffold, setScaffold] = React.useState(null)
      const [build, setBuild] = React.useState(null)
      const logRef = React.useRef(null)

      function call(method, args) {
        setError('')
        return host.call(method, args || {}).catch(function (e) {
          setError(String((e && e.message) || e))
          return null
        })
      }
      function applyResolve(rs) {
        if (!rs) return
        setLoaderVersion(rs.loaderVersion || '')
        setMappings(rs.mappings || 'auto')
        setYarnMappings(rs.yarnMappings || '')
        setLoomVersion(rs.loomVersion || '')
        setFabricApi(rs.fabricApi || '')
        setNeogradleVersion(rs.neogradleVersion || '')
      }
      function loadEnv() {
        setBusy('env')
        return call('mcmod/env').then(function (r) {
          setBusy('')
          if (r && r.ok) { setEnv(r); if (!outDir && r.defaultOutDir) setOutDir(r.defaultOutDir) }
        })
      }
      function refresh(ldr, mc, force) {
        setBusy('versions')
        return call('mcmod/versions', { loader: ldr, mcVersion: mc || '', refresh: !!force }).then(function (r) {
          setBusy('')
          if (r && r.ok) {
            setNote((r.note || '') + (r.source === 'live' ? '' : '锛堢绾垮唴缃増鏈〃锛屽彲鐐瑰埛鏂板皾璇曡仈缃戯級'))
            if (!mc) {
              setMcOptions(r.mcVersions || [])
              if (!mcVersion && r.resolve && r.resolve.mcVersion) setMcVersion(r.resolve.mcVersion)
            }
            if (r.resolve) applyResolve(r.resolve)
          }
        })
      }
      React.useEffect(function () {
        loadEnv()
        refresh('fabric', '', false)
      }, [])

      function onLoader(l) {
        setLoader(l)
        setMcVersion('')
        setMcOptions([])
        setScaffold(null)
        refresh(l, '', false)
      }
      function onMc(mc) {
        setMcVersion(mc)
        setScaffold(null)
        if (!mc) return
        setBusy('resolve')
        call('mcmod/versions', { loader: loader, mcVersion: mc }).then(function (r) {
          setBusy('')
          if (r && r.ok && r.resolve) applyResolve(r.resolve)
        })
      }
      function doScaffold() {
        setBusy('scaffold')
        const payload = {
          loader: loader, mcVersion: mcVersion, loaderVersion: loaderVersion,
          mappings: mappings === 'auto' ? '' : mappings, yarnMappings: yarnMappings,
          loomVersion: loomVersion, fabricApi: fabricApi === 'no' ? '' : fabricApi,
          neogradleVersion: neogradleVersion,
          mirror: mirror, customMirror: customMirror,
          projectName: projectName, modId: modId, group: group, modName: modName,
          author: author, license: license, modVersion: modVersion, description: description,
          outDir: outDir
        }
        call('mcmod/scaffold', payload).then(function (r) {
          setBusy('')
          if (r && r.ok) { setScaffold(r); setError('') }
          else if (r && r.errors) setError(r.errors.join(NL))
          else if (r && r.error) setError(r.error)
        })
      }
      function stripSlash(p) {
        let s = String(p || '')
        while (s.length > 1 && (s.charAt(s.length - 1) === '/' || s.charAt(s.length - 1) === BS)) s = s.slice(0, -1)
        return s
      }
      function doBuild() {
        const dir = (scaffold && scaffold.projectDir) || (outDir ? stripSlash(outDir) + '/' + projectName : '')
        if (!dir) { setError('璇峰厛鐐瑰嚮銆岀敓鎴愰」鐩€?); return }
        setBusy('build')
        call('mcmod/build', { projectDir: dir, mirror: mirror, customMirror: customMirror }).then(function (r) {
          setBusy('')
          if (r && r.ok) setBuild({ id: r.buildId, status: 'running', phase: 'running', log: '', exitCode: null, done: false, projectDir: dir })
          else if (r && r.error) setError(r.error)
        })
      }
      function doKill() {
        if (!build) return
        call('mcmod/buildKill', { buildId: build.id })
      }
      function doPoll() {
        if (!build) return
        call('mcmod/buildPoll', { buildId: build.id }).then(function (r) {
          if (r && r.ok) setBuild(function (b) { return b ? { id: b.id, status: r.status, phase: r.phase, done: r.done, exitCode: r.exitCode, log: r.tail, projectDir: b.projectDir } : b })
        })
      }

      const buildActive = !!(build && build.status === 'running')
      React.useEffect(function () {
        if (!buildActive || !timer) return
        const dispose = timer.interval(doPoll, 900)
        return dispose
      }, [buildActive, build ? build.id : ''])
      React.useEffect(function () {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
      }, [build ? build.log : ''])

      const field = function (label, control, full) {
        return h('div', { className: 'mcmod-field' + (full ? ' mcmod-full' : ''), key: label },
          h('label', null, label), control)
      }
      const text = function (value, onChange, ph) {
        return h('input', { value: value || '', placeholder: ph || '', onChange: function (e) { onChange(e.target.value) } })
      }
      const sel = function (value, onChange, options, ph) {
        return h('select', { value: value || '', onChange: function (e) { onChange(e.target.value) } },
          h('option', { key: '__ph', value: '' }, ph || '璇烽€夋嫨鈥?),
          (options || []).map(function (o) { return h('option', { key: o.v, value: o.v }, o.l) }))
      }
      const btn = function (label, onClick, disabled, primary) {
        return h('button', { className: 'mcmod-btn' + (primary ? ' mcmod-primary' : ''), onClick: onClick, disabled: !!disabled }, label)
      }

      const loaderNames = { fabric: 'Fabric', neoforge: 'NeoForge', forge: 'Forge' }
      const tabs = ['fabric', 'neoforge', 'forge'].map(function (l) {
        return h('button', { key: l, className: 'mcmod-tab' + (loader === l ? ' active' : ''), onClick: function () { onLoader(l) } }, loaderNames[l])
      })

      const mcSel = sel(mcVersion, onMc, mcOptions.map(function (o) { return { v: o, l: o } }), '閫夋嫨鎴栬緭鍏?MC 鐗堟湰鈥?)
      const mcManual = text(mcVersion, onMc, '鎴栨墜鍔ㄨ緭鍏ュ 1.21.4')
      const grid = []
      grid.push(field('Minecraft 鐗堟湰', h('div', null, mcSel, mcManual), true))
      grid.push(field('鍔犺浇鍣ㄧ増鏈紙鐣欑┖鑷姩锛?, text(loaderVersion, setLoaderVersion, '鑷姩瑙ｆ瀽'), false))
      grid.push(field('闀滃儚婧愶紙闄勫姞锛屼笉鏇挎崲瀹樻柟婧愶級', sel(mirror, setMirror, [{ v: 'official', l: '瀹樻柟婧愶紙榛樿锛? }, { v: 'aliyun', l: '闃块噷浜? }, { v: 'tencent', l: '鑵捐浜? }, { v: 'huawei', l: '鍗庝负浜? }, { v: 'custom', l: '鑷畾涔? }], '瀹樻柟婧?), false))
      if (mirror === 'custom') grid.push(field('鑷畾涔夐暅鍍?Maven 鍦板潃', text(customMirror, setCustomMirror, 'https://maven.example.com/repository/maven-public/'), true))
      if (loader === 'fabric') {
        grid.push(field('鏄犲皠鏂瑰紡', sel(mappings, setMappings, [{ v: 'auto', l: '鑷姩' }, { v: 'official', l: '瀹樻柟鏄犲皠' }, { v: 'yarn', l: 'Yarn' }], '鑷姩'), false))
        grid.push(field('Loom 鐗堟湰', text(loomVersion, setLoomVersion, '鑷姩'), false))
        grid.push(field('Fabric API锛堝～ no 鍏抽棴锛?, text(fabricApi, setFabricApi, '鑷姩'), false))
        if (mappings === 'yarn') grid.push(field('Yarn 鏄犲皠鐗堟湰', text(yarnMappings, setYarnMappings, '濡?1.21.4+build.14'), true))
      }
      if (loader === 'neoforge') grid.push(field('NeoGradle 鐗堟湰', text(neogradleVersion, setNeogradleVersion, '鑷姩'), true))

      const proj = []
      proj.push(field('椤圭洰鍚嶏紙鐩綍鍚嶏級', text(projectName, setProjectName, 'my-mod')))
      proj.push(field('妯＄粍 ID', text(modId, setModId, 'mymod')))
      proj.push(field('鍖呭悕 group', text(group, setGroup, 'com.example')))
      proj.push(field('鏄剧ず鍚?, text(modName, setModName, 'My Mod')))
      proj.push(field('浣滆€?, text(author, setAuthor, 'Author')))
      proj.push(field('璁稿彲璇?, text(license, setLicense, 'MIT')))
      proj.push(field('妯＄粍鐗堟湰', text(modVersion, setModVersion, '1.0.0')))
      proj.push(field('杈撳嚭鐩綍', text(outDir, setOutDir, '榛樿 <宸ヤ綔鍖?/mcmods')))
      proj.push(field('鎻忚堪', h('textarea', { value: description, rows: 2, onChange: function (e) { setDescription(e.target.value) } }), true))

      const chips = []
      if (env) {
        chips.push(h('span', { key: 'j', className: 'mcmod-chip' }, env.java && env.java.found ? 'Java ' + env.java.major + (env.java.version ? ' (' + env.java.version + ')' : '') : 'Java 鏈畨瑁?))
        chips.push(h('span', { key: 'g', className: 'mcmod-chip' }, env.gradle && env.gradle.found ? 'Gradle ' + env.gradle.version : 'Gradle 鏈畨瑁?))
      }
      const mirrorNames = { official: '瀹樻柟婧?, aliyun: '闃块噷浜?, tencent: '鑵捐浜?, huawei: '鍗庝负浜?, custom: '鑷畾涔? }
      chips.push(h('span', { key: 'm', className: 'mcmod-chip' }, '闀滃儚: ' + (mirrorNames[mirror] || mirror) + (mirror === 'official' ? '' : '锛堝畼鏂规簮浠嶄繚鐣欙級')))

      const statusText = build ? (build.phase === 'running' ? '鏋勫缓涓€? : build.phase === 'success' ? '鏋勫缓鎴愬姛 鉁? : build.phase === 'failed' ? '鏋勫缓澶辫触锛堥€€鍑虹爜 ' + build.exitCode + '锛? : build.phase === 'sandbox-blocked' ? '鏋勫缓琚矙绠辨嫤鎴紙鍙兘鍐欏叆宸ヤ綔鍖哄璺緞锛? : '鏋勫缓宸插仠姝?) : ''

      return h('div', { className: 'mcmod-panel' },
        h('div', { className: 'mcmod-head' },
          h('span', { className: 'mcmod-title' }, 'Minecraft 妯＄粍鐜閰嶇疆鍣?),
          h('span', { className: 'mcmod-note' }, 'Pkg ' + props.packageId)
        ),
        h('div', { className: 'mcmod-loaders' }, tabs),
        h('div', { className: 'mcmod-grid' }, grid),
        h('div', { className: 'mcmod-grid' }, proj),
        h('div', { className: 'mcmod-btns' },
          btn('鐜妫€娴?, loadEnv, busy === 'env'),
          btn('鍒锋柊鐗堟湰', function () { refresh(loader, mcVersion, true) }, busy === 'versions'),
          btn('鐢熸垚椤圭洰', doScaffold, busy === 'scaffold' || busy === 'resolve', true),
          btn('鏋勫缓', doBuild, busy === 'build' || buildActive),
          btn('鍋滄鏋勫缓', doKill, !buildActive),
          btn('鍒锋柊鏃ュ織', doPoll, !build)
        ),
        h('div', null, chips, h('span', { className: 'mcmod-note' }, ' ' + note)),
        error ? h('div', { className: 'mcmod-err' }, error) : null,
        scaffold ? h('div', { className: 'mcmod-ok' },
          '鉁?椤圭洰宸茬敓鎴? ' + scaffold.projectDir,
          h('div', { className: 'mcmod-files' }, '鍏?' + scaffold.files.length + ' 涓枃浠讹細', scaffold.files.map(function (f) { return h('code', { key: f }, f) })),
          scaffold.warnings && scaffold.warnings.length ? h('div', { className: 'mcmod-note' }, '鎻愮ず锛? + scaffold.warnings.join('锛?)) : null,
          h('div', { className: 'mcmod-note' }, '涓嬩竴姝ワ細' + scaffold.next.join('锛?))
        ) : null,
        build ? h('div', null,
          h('div', { className: 'mcmod-note' }, statusText + (build.exitCode != null ? '锛堥€€鍑虹爜 ' + build.exitCode + '锛? : '')),
          h('pre', { className: 'mcmod-log', ref: logRef }, build.log || '绛夊緟杈撳嚭鈥?)
        ) : null
      )
    }

    slots.inject('tool.view.cordis', function () {
      return slots.register(
        { name: 'tool.view.cordis', key: 'self' },
        function (props) {
          return React.createElement(Panel, { pluginId: props.pluginId, packageId: props.packageId, pluginRunId: props.pluginRunId })
        }
      )
    })
  }
}
