return {
  inject: ['fs', 'shell', 'timer'],
  apply(ctx) {
    const NL = String.fromCharCode(10)
    const BS = String.fromCharCode(92)
    const fs = ctx.fs
    const shell = ctx.shell
    const timer = ctx.timer
    const web = ctx.get('web')
    const sandboxPolicy = ctx.get('sandboxPolicy')
    const workspaceRoot = sandboxPolicy && sandboxPolicy.workspaceRoot ? norm(String(sandboxPolicy.workspaceRoot)) : ''

    function norm(p) { return String(p == null ? '' : p).split(BS).join('/') }
    function joinPath() {
      const parts = Array.prototype.slice.call(arguments).filter(function (x) { return x != null && String(x) !== '' })
      return parts.map(norm).join('/').replace(/\/+\//g, '/')
    }
    function baseName(p) { const n = norm(p).replace(/\/+$/, ''); const i = n.lastIndexOf('/'); return i < 0 ? n : n.slice(i + 1) }
    function mcNum(mc) { const p = String(mc || '').split('.').map(function (x) { return parseInt(x, 10) || 0 }); return p[0] * 100000 + (p[1] || 0) * 1000 + (p[2] || 0) }
    function isMcVersion(s) { if (!s) return false; const p = String(s).split('.'); if (p.length < 2 || p.length > 3) return false; return p.every(function (x) { return /^[0-9]+$/.test(x) }) }
    function sortDesc(arr) {
      return (arr || []).slice().sort(function (a, b) {
        const ka = String(a).split(/[^0-9]+/).filter(Boolean).map(function (n) { return String(parseInt(n, 10) || 0).padStart(6, '0') }).join('.')
        const kb = String(b).split(/[^0-9]+/).filter(Boolean).map(function (n) { return String(parseInt(n, 10) || 0).padStart(6, '0') }).join('.')
        return kb.localeCompare(ka)
      })
    }
    function eraOf(mc) { const n = mcNum(mc); if (n < 117000) return { java: 8, label: '1_8', gradle: '6.8.3' }; if (n < 120050) return { java: 17, label: '17', gradle: '8.5' }; return { java: 21, label: '21', gradle: '8.10.2' } }
    function loomFor(mc) { const n = mcNum(mc); if (n < 117000) return '0.12.322'; if (n < 120050) return '1.6.13'; return '1.9-SNAPSHOT' }
    function fgFor(mc) { const n = mcNum(mc); if (n < 116000) return '4.1.+'; if (n < 117000) return '[5.0,5.2)'; return '[6.0,6.2)' }
    function neogradleFor(mc) { const n = mcNum(mc); if (n < 120050) return '7.0.80'; if (n < 121050) return '7.0.145'; return '8.0.9' }
    function pascal(s) { return String(s || '').split(/[^A-Za-z0-9]+/).filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1) }).join('') || 'Main' }
    function javaMajor(v) {
      const s = String(v || '').trim()
      if (!s) return 0
      let num = ''
      for (let i = 0; i < s.length; i++) { const ch = s.charAt(i); if (ch >= '0' && ch <= '9') num += ch; else break }
      if (!num) return 0
      let n = parseInt(num, 10)
      if (n === 1) {
        if (s.indexOf('1.') === 0) {
          let num2 = ''
          for (let i = 2; i < s.length; i++) { const ch = s.charAt(i); if (ch >= '0' && ch <= '9') num2 += ch; else break }
          if (num2) return parseInt(num2, 10)
        }
        return 8
      }
      return n
    }
    function gradleVersionOf(text) {
      const i = String(text || '').indexOf('Gradle ')
      if (i < 0) return ''
      const rest = String(text).slice(i + 7).trim()
      const m = rest.match(/^[0-9][0-9.]*/)
      return m ? m[0] : ''
    }
    function distVersionOf(text) {
      const i = String(text || '').indexOf('gradle-')
      if (i < 0) return ''
      const s = String(text).slice(i + 7)
      let v = ''
      for (let k = 0; k < s.length; k++) { const ch = s.charAt(k); if ((ch >= '0' && ch <= '9') || ch === '.') v += ch; else break }
      return v
    }
    function withTimeout(p, ms) {
      if (!timer) return p
      return Promise.race([p, timer.timeout(ms || 8000).then(function () { throw new Error('璇锋眰瓒呮椂') })])
    }
    function safeJson(url, ms) {
      if (!web) return Promise.resolve(null)
      return withTimeout(web.fetch({ url: url }), ms || 8000).then(function (res) {
        if (!res || res.statusCode < 200 || res.statusCode >= 300) return null
        try { return JSON.parse(res.body.content) } catch (e) { return null }
      }).catch(function () { return null })
    }
    function safeXml(url, ms) {
      if (!web) return Promise.resolve(null)
      return withTimeout(web.fetch({ url: url }), ms || 8000).then(function (res) {
        if (!res || res.statusCode < 200 || res.statusCode >= 300) return null
        return String(res.body.content || '')
      }).catch(function () { return null })
    }
    function xmlVersions(xml) {
      const out = []
      const re = new RegExp('<version>([^<]+)</version>', 'g')
      let m
      while ((m = re.exec(xml))) out.push(m[1])
      return out
    }

    const BUNDLED = {
      fabric: {
        loader: '0.16.10',
        fabricApi: { '1.21.4': '0.110.0+1.21.4', '1.21.3': '0.108.0+1.21.3', '1.21.1': '0.102.0+1.21.1', '1.21': '0.100.7+1.21', '1.20.6': '0.100.3+1.20.6', '1.20.5': '0.100.1+1.20.5', '1.20.4': '0.97.2+1.20.4', '1.20.1': '0.92.2+1.20.1', '1.19.4': '0.87.0+1.19.4', '1.18.2': '0.77.0+1.18.2', '1.17.1': '0.64.0+1.17.1', '1.16.5': '0.42.0+1.16' },
        mcVersions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.5', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.17.1', '1.16.5', '1.15.2', '1.14.4']
      },
      forge: {
        forge: { '1.21.1': '52.0.1', '1.20.6': '50.0.23', '1.20.4': '49.1.0', '1.20.2': '48.1.0', '1.20.1': '47.2.0', '1.19.4': '45.1.0', '1.18.2': '40.1.0', '1.17.1': '37.0.104', '1.16.5': '36.2.39', '1.15.2': '31.2.57', '1.14.4': '28.2.26', '1.12.2': '14.23.5.2860' },
        mcp: { '1.12.2': '20171003', '1.13.2': '20180921', '1.14.4': '20190719', '1.15.2': '20200514' },
        mcVersions: ['1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.17.1', '1.16.5', '1.15.2', '1.14.4', '1.12.2']
      },
      neoforge: {
        neoforge: { '1.21.4': '21.4.44', '1.21.3': '21.3.12', '1.21.1': '21.1.142', '1.21': '21.0.183', '1.20.6': '20.6.119', '1.20.4': '20.4.237', '1.20.2': '20.2.86', '1.20.1': '20.1.85' },
        mcVersions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.4', '1.20.2', '1.20.1']
      },
      packFormats: { '1.21.4': 46, '1.21.3': 42, '1.21.1': 34, '1.21': 34, '1.20.6': 32, '1.20.5': 32, '1.20.4': 22, '1.20.2': 18, '1.20.1': 15, '1.19.4': 13, '1.18.2': 9, '1.17.1': 8, '1.16.5': 6, '1.15.2': 5, '1.14.4': 4, '1.12.2': 3 }
    }
    const MIRRORS = {
      official: { label: '瀹樻柟婧?, gradle: '', maven: [] },
      aliyun: { label: '闃块噷浜?, gradle: 'https://mirrors.aliyun.com/macports/distfiles/gradle', maven: ['https://maven.aliyun.com/repository/public', 'https://maven.aliyun.com/repository/gradle-plugin'] },
      tencent: { label: '鑵捐浜?, gradle: 'https://mirrors.cloud.tencent.com/gradle', maven: ['https://mirrors.cloud.tencent.com/nexus/repository/maven-public/'] },
      huawei: { label: '鍗庝负浜?, gradle: '', maven: ['https://repo.huaweicloud.com/repository/maven/'] },
      custom: { label: '鑷畾涔?, gradle: '', maven: [] }
    }
    const GRADLE_OFFICIAL_DIST = 'https://services.gradle.org/distributions'
    function mirrorOf(key, custom) {
      const k = MIRRORS[key] ? key : 'official'
      const m = MIRRORS[k]
      if (k === 'custom') {
        const u = String(custom || '').trim()
        return { key: k, label: '鑷畾涔?, gradle: '', maven: u ? [u] : [] }
      }
      return { key: k, label: m.label, gradle: m.gradle, maven: m.maven }
    }
    function mirrorMavenLines(mr, indent) {
      const pad = indent || '        '
      return (mr.maven || []).map(function (u, i) {
        return pad + 'maven { name = ' + JSON.stringify(mr.label + (mr.maven.length > 1 ? ' ' + (i + 1) : '')) + '; url = ' + JSON.stringify(u) + ' }'
      })
    }

    const liveCache = { loader: null, data: null, at: 0 }
    async function fetchLiveData(loader, force) {
      const now = Date.now()
      if (!force && liveCache.loader === loader && liveCache.data && now - liveCache.at < 10 * 60 * 1000) return liveCache.data
      const d = { games: [], loaders: [], yarn: {}, loom: [], fabricApi: [], promos: {}, forgeMeta: [], neoMeta: [], neoGradle: [] }
      if (loader === 'fabric') {
        const games = await safeJson('https://meta.fabricmc.net/v2/versions/game')
        d.games = sortDesc((games || []).filter(function (g) { return g && g.stable && isMcVersion(g.version) }).map(function (g) { return g.version }))
        const loaders = await safeJson('https://meta.fabricmc.net/v2/versions/loader')
        d.loaders = sortDesc((loaders || []).filter(function (l) { return l && l.stable }).map(function (l) { return l.version }))
        const yarn = await safeJson('https://meta.fabricmc.net/v2/versions/yarn')
        if (yarn) { yarn.forEach(function (y) { if (!y || !y.gameVersion) return; (d.yarn[y.gameVersion] = d.yarn[y.gameVersion] || []).push(y.version) }) }
        const loomXml = await safeXml('https://maven.fabricmc.net/net/fabricmc/fabric-loom/maven-metadata.xml')
        d.loom = sortDesc(xmlVersions(loomXml || '').filter(function (v) { return String(v).indexOf('SNAPSHOT') < 0 && String(v).indexOf('ALPHA') < 0 && String(v).indexOf('RC') < 0 }))
        const apiXml = await safeXml('https://maven.fabricmc.net/net/fabricmc/fabric-api/fabric-api/maven-metadata.xml')
        d.fabricApi = sortDesc(xmlVersions(apiXml || '').filter(function (v) { return String(v).indexOf('+1.') >= 0 }))
      } else if (loader === 'forge') {
        const promos = await safeJson('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json')
        d.promos = (promos && promos.promos) || {}
        const meta = await safeXml('https://maven.minecraftforge.net/net/minecraftforge/forge/maven-metadata.xml')
        d.forgeMeta = sortDesc(xmlVersions(meta || ''))
      } else {
        const meta = await safeXml('https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml')
        d.neoMeta = sortDesc(xmlVersions(meta || ''))
        const ng = await safeXml('https://maven.neoforged.net/releases/net/neoforged/gradle/userdev/net.neoforged.gradle.userdev.gradle.plugin/maven-metadata.xml')
        d.neoGradle = sortDesc(xmlVersions(ng || ''))
      }
      liveCache.loader = loader; liveCache.data = d; liveCache.at = now
      return d
    }

    function mcListFor(loader, live) {
      if (loader === 'fabric') return live.games.length ? live.games : BUNDLED.fabric.mcVersions
      if (loader === 'forge') {
        const set = {}
        live.forgeMeta.forEach(function (v) { const mc = String(v).split('-')[0]; if (isMcVersion(mc)) set[mc] = 1 })
        const list = Object.keys(set)
        return list.length ? sortDesc(list) : BUNDLED.forge.mcVersions
      }
      const set = {}
      live.neoMeta.forEach(function (v) {
        const p = String(v).split('.')
        if (p.length === 3 && /^[0-9]+$/.test(p[0]) && /^[0-9]+$/.test(p[1])) set['1.' + p[0] + '.' + p[1]] = 1
      })
      const list = Object.keys(set)
      return list.length ? sortDesc(list) : BUNDLED.neoforge.mcVersions
    }
    function loaderVersionsFor(loader, mc, live) {
      if (loader === 'fabric') return live.loaders.length ? live.loaders : [BUNDLED.fabric.loader]
      if (loader === 'forge') {
        const p = mc + '-'
        const list = live.forgeMeta.filter(function (v) { return String(v).indexOf(p) === 0 }).map(function (v) { return String(v).slice(p.length) })
        return list.length ? sortDesc(list) : [BUNDLED.forge.forge[mc] || '']
      }
      const pref = mc.replace(/^1\./, '') + '.'
      const list = live.neoMeta.filter(function (v) { return String(v).indexOf(pref) === 0 && String(v).indexOf('-') < 0 })
      return list.length ? sortDesc(list) : [BUNDLED.neoforge.neoforge[mc] || '']
    }
    function recommendFor(loader, mc, live) {
      const era = eraOf(mc)
      const r = { mcVersion: mc, javaVersion: era.java, gradleVersion: era.gradle, packFormat: BUNDLED.packFormats[mc] || (mcNum(mc) < 117000 ? 3 : mcNum(mc) < 120050 ? 8 : 34), loaderVersion: '', mappings: 'official', yarnMappings: '', loomVersion: '', fabricApi: '', neogradleVersion: '', forgeGradle: '', note: '' }
      if (loader === 'fabric') {
        r.mappings = mcNum(mc) >= 120050 ? 'official' : 'yarn'
        r.loomVersion = loomFor(mc)
        r.loaderVersion = (live.loaders && live.loaders[0]) || BUNDLED.fabric.loader
        const suf = '+' + mc
        const cand = sortDesc((live.fabricApi || []).filter(function (v) { return String(v).indexOf(suf) === String(v).length - suf.length }))
        r.fabricApi = cand[0] || BUNDLED.fabric.fabricApi[mc] || ''
        if (r.mappings === 'yarn') {
          const ys = live.yarn[mc]
          r.yarnMappings = (ys && sortDesc(ys)[0]) || ''
          if (!r.yarnMappings) { r.mappings = 'official'; r.note = '鏈兘鑾峰彇 Yarn 鏄犲皠鐗堟湰锛屽凡鏀圭敤瀹樻柟鏄犲皠(Mojmap)' }
        }
      } else if (loader === 'forge') {
        r.forgeGradle = fgFor(mc)
        r.loaderVersion = live.promos[mc + '-recommended'] || live.promos[mc + '-latest'] || BUNDLED.forge.forge[mc] || ''
        if (!r.loaderVersion) r.note = '鏈壘鍒拌 MC 鐗堟湰鐨?Forge 鏋勫缓锛岃鎵嬪姩濉啓'
      } else {
        r.neogradleVersion = neogradleFor(mc)
        const pref = mc.replace(/^1\./, '') + '.'
        const cand = sortDesc((live.neoMeta || []).filter(function (v) { return String(v).indexOf(pref) === 0 && String(v).indexOf('-') < 0 }))
        r.loaderVersion = cand[0] || BUNDLED.neoforge.neoforge[mc] || ''
        if (!r.loaderVersion) r.note = '鏈壘鍒板尮閰嶇殑 NeoForge 鐗堟湰锛岃鎵嬪姩濉啓'
      }
      return r
    }
    async function versionsFor(loader, mc, force) {
      const live = await fetchLiveData(loader, force)
      const liveOk = !!(live.games.length || Object.keys(live.promos).length || live.neoMeta.length || live.loaders.length)
      const source = liveOk ? 'live' : 'bundled'
      const mcList = mcListFor(loader, live)
      const target = mc || mcList[0] || ''
      const resolve = target ? recommendFor(loader, target, live) : null
      const loaderVersions = target ? loaderVersionsFor(loader, target, live).slice(0, 50) : []
      return { ok: true, loader: loader, source: source, note: liveOk ? '鍦ㄧ嚎鐗堟湰鏁版嵁' : '绂荤嚎鍐呯疆鐗堟湰琛紙缃戠粶涓嶅彲鐢ㄦ垨鏈埛鏂帮紝鍙墜鍔ㄥ～鍐欑増鏈級', mcVersions: mcList, loaderVersions: loaderVersions, resolve: resolve }
    }

    async function probeGradle() {
      if (!shell) return { found: false, version: '' }
      try {
        const gr = await shell.run(shell.resolve({ command: 'gradle --version', timeoutMs: 15000 }))
        const gt = ((gr.stdout && gr.stdout.text) || '') + NL + ((gr.stderr && gr.stderr.text) || '')
        return { found: gr.exitCode === 0, version: gradleVersionOf(gt) }
      } catch (e) { return { found: false, version: '' } }
    }
    async function probeEnv() {
      const out = { ok: true, java: { found: false, version: '', major: 0, home: '' }, gradle: { found: false, version: '' }, workspace: workspaceRoot, defaultOutDir: workspaceRoot ? joinPath(workspaceRoot, 'mcmods') : '' }
      if (!shell) { out.note = 'shell 鏈嶅姟涓嶅彲鐢紝鏃犳硶妫€娴嬬幆澧?; return out }
      try {
        const jr = await shell.run(shell.resolve({ command: 'java -version', timeoutMs: 15000 }))
        const jt = ((jr.stdout && jr.stdout.text) || '') + NL + ((jr.stderr && jr.stderr.text) || '')
        out.java.found = jr.exitCode === 0
        const i = jt.indexOf('version "')
        if (i >= 0) { const rest = jt.slice(i + 9); const j2 = rest.indexOf('"'); out.java.version = j2 < 0 ? rest : rest.slice(0, j2) }
        out.java.major = javaMajor(out.java.version)
        const h = await shell.run(shell.resolve({ command: 'Write-Output $env:JAVA_HOME', timeoutMs: 10000 }))
        out.java.home = ((h.stdout && h.stdout.text) || '').trim()
        if (!out.java.home) {
          const gp = await shell.run(shell.resolve({ command: '(Get-Command java -ErrorAction SilentlyContinue).Source', timeoutMs: 10000 }))
          const src = ((gp.stdout && gp.stdout.text) || '').trim()
          if (src) {
            const parts = norm(src).split('/'); parts.pop(); parts.pop()
            out.java.home = parts.join('/')
          }
        }
      } catch (e) { out.java.error = String((e && e.message) || e) }
      const g = await probeGradle()
      out.gradle = g
      return out
    }

    function settingsGradle(archivesName, mr) {
      const lines = ['pluginManagement {', '    repositories {']
      const names = ['Fabric', 'NeoForged', 'Forge']
      const urls = ['https://maven.fabricmc.net/', 'https://maven.neoforged.net/releases/', 'https://maven.minecraftforge.net/']
      for (let i = 0; i < urls.length; i++) lines.push('        maven { name = ' + JSON.stringify(names[i]) + '; url = ' + JSON.stringify(urls[i]) + ' }')
      if (mr.key !== 'official') mirrorMavenLines(mr, '        ').forEach(function (l) { lines.push(l) })
      lines.push('        mavenCentral()')
      lines.push('        gradlePluginPortal()')
      lines.push('    }')
      lines.push('}')
      lines.push('rootProject.name = ' + JSON.stringify(archivesName))
      lines.push('')
      return lines.join(NL)
    }
    function gitignore() { return ['.gradle/', 'build/', 'out/', '.idea/', '*.iml', 'run/', 'bin/', '.classpath', '.project', '.settings/'].join(NL) + NL }
    function licenseText(author) {
      return ['MIT License', '', 'Copyright (c) 2026 ' + author, '', 'Permission is hereby granted, free of charge, to any person obtaining a copy', 'of this software and associated documentation files (the "Software"), to deal', 'in the Software without restriction, including without limitation the rights', 'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell', 'copies of the Software, and to permit persons to whom the Software is', 'furnished to do so, subject to the following conditions:', '', 'The above copyright notice and this permission notice shall be included in all', 'copies or substantial portions of the Software.', '', 'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR', 'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,', 'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE', 'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER', 'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,', 'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE', 'SOFTWARE.'].join(NL) + NL
    }
    function packMcmeta(modName, packFormat) {
      return JSON.stringify({ pack: { description: modName + ' resources', pack_format: packFormat } }, null, 2) + NL
    }

    async function doScaffold(args) {
      const errors = []
      const warnings = []
      const loader = String(args.loader || '').toLowerCase()
      const mcVersion = String(args.mcVersion || '').trim()
      let loaderVersion = String(args.loaderVersion || '').trim()
      const projectName = String(args.projectName || '').trim()
      let modId = String(args.modId || '').trim()
      const group = String(args.group || '').trim() || 'com.example'
      const modName = String(args.modName || '').trim() || (projectName || 'My Mod')
      const author = String(args.author || '').trim() || 'Author'
      const license = String(args.license || '').trim() || 'MIT'
      const modVersion = String(args.modVersion || '').trim() || '1.0.0'
      const description = String(args.description || '').trim() || 'A Minecraft mod.'
      const outDir = String(args.outDir || '').trim()
      const mr = mirrorOf(String(args.mirror || ''), String(args.customMirror || ''))

      if (['fabric', 'neoforge', 'forge'].indexOf(loader) < 0) errors.push('loader 蹇呴』鏄?fabric / neoforge / forge')
      if (!isMcVersion(mcVersion)) errors.push('MC 鐗堟湰鏍煎紡涓嶆纭紙濡?1.21.4 / 1.20.1锛?)
      if (!projectName) errors.push('缂哄皯椤圭洰鍚?projectName')
      else if (!/^[A-Za-z0-9._-]{1,80}$/.test(projectName)) errors.push('椤圭洰鍚嶅彧鑳藉寘鍚瓧姣嶃€佹暟瀛椼€佺偣銆佷笅鍒掔嚎銆佷腑鍒掔嚎')
      if (!modId) modId = String(projectName || 'mymod').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^[0-9_]/, 'm')
      if (!/^[a-z][a-z0-9_]{0,63}$/.test(modId)) errors.push('modId 闇€涓哄皬鍐欏瓧姣嶅紑澶达紝浠呭惈灏忓啓瀛楁瘝/鏁板瓧/涓嬪垝绾?)
      if (!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(group)) errors.push('group 鏍煎紡涓嶆纭紙濡?com.example锛?)
      if (!/^[0-9]+\.[0-9]+\.[0-9]+([-+].*)?$/.test(modVersion)) errors.push('妯＄粍鐗堟湰鏍煎紡涓嶆纭紙濡?1.0.0锛?)
      if (mr.key === 'custom' && !mr.maven.length) errors.push('鑷畾涔夐暅鍍忛渶濉啓 Maven 鍦板潃 customMirror')

      const era = eraOf(mcVersion)
      const javaVersion = args.javaVersion ? parseInt(String(args.javaVersion), 10) : era.java
      const javaLabel = javaVersion === 8 ? '1_8' : String(javaVersion)
      const gradleVersion = String(args.gradleVersion || '').trim() || era.gradle
      const mainClass = String(args.mainClass || '').trim() || pascal(projectName)
      const clientClass = mainClass + 'Client'
      const archivesName = projectName
      const packFormat = BUNDLED.packFormats[mcVersion] || (mcNum(mcVersion) < 117000 ? 3 : mcNum(mcVersion) < 120050 ? 8 : 34)

      let mappings = String(args.mappings || '').trim()
      let yarnMappings = String(args.yarnMappings || '').trim()
      let loomVersion = String(args.loomVersion || '').trim()
      let fabricApi = String(args.fabricApi || '').trim()
      let neogradleVersion = String(args.neogradleVersion || '').trim()
      let forgeGradle = String(args.forgeGradle || '').trim()
      let mcpMappings = ''

      if (loader === 'fabric') {
        if (!loomVersion) loomVersion = loomFor(mcVersion)
        if (!mappings) mappings = mcNum(mcVersion) >= 120050 ? 'official' : 'yarn'
        if (mappings === 'yarn') {
          if (!yarnMappings) {
            const live = await fetchLiveData('fabric', false)
            const ys = live.yarn[mcVersion]
            yarnMappings = (ys && sortDesc(ys)[0]) || ''
          }
          if (!yarnMappings) { mappings = 'official'; warnings.push('鏈壘鍒?' + mcVersion + ' 鐨?Yarn 鏄犲皠鐗堟湰锛屽凡鏀圭敤瀹樻柟鏄犲皠(Mojmap)') }
        }
        if (!loaderVersion) {
          const live = await fetchLiveData('fabric', false)
          loaderVersion = (live.loaders && live.loaders[0]) || BUNDLED.fabric.loader
        }
        if (!fabricApi) {
          const live = await fetchLiveData('fabric', false)
          const suf = '+' + mcVersion
          const cand = sortDesc((live.fabricApi || []).filter(function (v) { return String(v).indexOf(suf) === String(v).length - suf.length }))
          fabricApi = cand[0] || BUNDLED.fabric.fabricApi[mcVersion] || ''
          if (!fabricApi) warnings.push('鏈壘鍒?' + mcVersion + ' 瀵瑰簲鐨?Fabric API 鐗堟湰锛屽凡鐪佺暐 fabric-api 渚濊禆锛堝熀纭€妯＄粍鏃犻渶 API锛?)
        }
        if (!/^[0-9]+\.[0-9]+(\.[0-9]+)?([-+].*)?$/.test(loaderVersion)) errors.push('Fabric Loader 鐗堟湰鏍煎紡涓嶆纭? ' + loaderVersion)
      } else if (loader === 'neoforge') {
        if (!neogradleVersion) neogradleVersion = neogradleFor(mcVersion)
        if (!loaderVersion) {
          const live = await fetchLiveData('neoforge', false)
          const pref = mcVersion.replace(/^1\./, '') + '.'
          const cand = sortDesc((live.neoMeta || []).filter(function (v) { return String(v).indexOf(pref) === 0 && String(v).indexOf('-') < 0 }))
          loaderVersion = cand[0] || BUNDLED.neoforge.neoforge[mcVersion] || ''
          if (!loaderVersion) errors.push('鏈壘鍒?' + mcVersion + ' 鐨?NeoForge 鐗堟湰锛岃鎵嬪姩濉啓 loaderVersion')
        }
        if (!/^[0-9]+\.[0-9]+(\.[0-9]+)?(-.*)?$/.test(loaderVersion)) errors.push('NeoForge 鐗堟湰鏍煎紡涓嶆纭? ' + loaderVersion)
      } else if (loader === 'forge') {
        if (!forgeGradle) forgeGradle = fgFor(mcVersion)
        if (!loaderVersion) {
          const live = await fetchLiveData('forge', false)
          loaderVersion = live.promos[mcVersion + '-recommended'] || live.promos[mcVersion + '-latest'] || BUNDLED.forge.forge[mcVersion] || ''
          if (!loaderVersion) errors.push('鏈壘鍒?' + mcVersion + ' 鐨?Forge 鐗堟湰锛岃鎵嬪姩濉啓 loaderVersion锛堝 47.2.0锛?)
        }
        if (!/^[0-9]+(\.[0-9]+)*$/.test(loaderVersion)) errors.push('Forge 鐗堟湰鏍煎紡涓嶆纭? ' + loaderVersion)
        if (mcNum(mcVersion) < 116000) mcpMappings = BUNDLED.forge.mcp[mcVersion] || '20171003'
      }
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(mainClass)) errors.push('涓荤被鍚嶆牸寮忎笉姝ｇ‘: ' + mainClass)

      const finalOutDir = outDir || (workspaceRoot ? joinPath(workspaceRoot, 'mcmods') : '')
      if (!finalOutDir) errors.push('鏃犳硶纭畾杈撳嚭鐩綍锛堢己灏?outDir 鎴栧伐浣滃尯锛?)
      else if (workspaceRoot && norm(finalOutDir).indexOf(norm(workspaceRoot)) !== 0) errors.push('杈撳嚭鐩綍蹇呴』鍦ㄥ伐浣滃尯鍐? ' + workspaceRoot)

      if (errors.length) return { ok: false, errors: errors, warnings: warnings }

      const projectDir = joinPath(finalOutDir, projectName)
      const groupPath = group.split('.').join('/')
      const files = []

      files.push({ path: 'settings.gradle', content: settingsGradle(archivesName, mr) })
      files.push({ path: '.gitignore', content: gitignore() })
      files.push({ path: 'LICENSE', content: licenseText(author) })
      files.push({ path: 'src/main/resources/pack.mcmeta', content: packMcmeta(modName, packFormat) })

      if (loader === 'fabric') {
        const props = ['org.gradle.jvmargs=-Xmx2G', '', '# Fabric', 'minecraft_version=' + mcVersion, 'loader_version=' + loaderVersion]
        if (mappings === 'yarn') props.push('yarn_mappings=' + yarnMappings)
        if (fabricApi) props.push('fabric_version=' + fabricApi)
        props.push('', '# Mod', 'mod_version=' + modVersion, 'maven_group=' + group, 'archives_base_name=' + archivesName, '')
        files.push({ path: 'gradle.properties', content: props.join(NL) })
        const g = []
        g.push('plugins {')
        g.push('    id ' + JSON.stringify('fabric-loom') + ' version ' + JSON.stringify(loomVersion))
        g.push('    id ' + JSON.stringify('maven-publish'))
        g.push('}')
        g.push('')
        g.push('version = project.mod_version')
        g.push('group = project.maven_group')
        g.push('')
        g.push('base {')
        g.push('    archivesName = project.archives_base_name')
        g.push('}')
        g.push('')
        g.push('repositories {')
        if (mr.key !== 'official') mirrorMavenLines(mr, '    ').forEach(function (l) { g.push(l) })
        g.push('    maven { name = ' + JSON.stringify('Fabric') + '; url = ' + JSON.stringify('https://maven.fabricmc.net/') + ' }')
        if (mr.key !== 'official') g.push('    mavenCentral()')
        g.push('}')
        g.push('')
        g.push('dependencies {')
        g.push('    minecraft ' + JSON.stringify('com.mojang:minecraft:${project.minecraft_version}'))
        if (mappings === 'yarn') g.push('    mappings ' + JSON.stringify('net.fabricmc:yarn:${project.yarn_mappings}:v2'))
        else g.push('    mappings loom.officialMojangMappings()')
        g.push('    modImplementation ' + JSON.stringify('net.fabricmc:fabric-loader:${project.loader_version}'))
        if (fabricApi) g.push('    modImplementation ' + JSON.stringify('net.fabricmc.fabric-api:fabric-api:${project.fabric_version}'))
        g.push('}')
        g.push('')
        g.push('tasks.withType(JavaCompile).configureEach {')
        g.push('    it.options.encoding = ' + JSON.stringify('UTF-8'))
        g.push('    it.options.release = ' + javaVersion)
        g.push('}')
        g.push('')
        g.push('java {')
        g.push('    withSourcesJar()')
        g.push('    sourceCompatibility = JavaVersion.VERSION_' + javaLabel)
        g.push('    targetCompatibility = JavaVersion.VERSION_' + javaLabel)
        g.push('}')
        g.push('')
        g.push('jar {')
        g.push('    from(' + JSON.stringify('LICENSE') + ') {')
        g.push('        rename { "${it}_${project.base.archivesName.get()}" }')
        g.push('    }')
        g.push('}')
        g.push('')
        g.push('publishing {')
        g.push('    publications {')
        g.push('        mavenJava(MavenPublication) {')
        g.push('            from components.java')
        g.push('        }')
        g.push('    }')
        g.push('    repositories { }')
        g.push('}')
        files.push({ path: 'build.gradle', content: g.join(NL) + NL })

        const fmj = { schemaVersion: 1, id: modId, version: modVersion, name: modName, description: description, authors: [author], contact: {}, license: license, icon: 'assets/' + modId + '/icon.png', environment: '*', entrypoints: { main: [group + '.' + mainClass], client: [group + '.' + clientClass] }, depends: { fabricloader: '>=' + loaderVersion, minecraft: '~' + mcVersion, java: '>=' + javaVersion }, suggests: {} }
        if (fabricApi) fmj.depends['fabric-api'] = '*'
        files.push({ path: 'src/main/resources/fabric.mod.json', content: JSON.stringify(fmj, null, 2) + NL })

        const j = []
        j.push('package ' + group + ';')
        j.push('')
        j.push('import net.fabricmc.api.ModInitializer;')
        j.push('import org.slf4j.Logger;')
        j.push('import org.slf4j.LoggerFactory;')
        j.push('')
        j.push('public class ' + mainClass + ' implements ModInitializer {')
        j.push('    public static final String MOD_ID = ' + JSON.stringify(modId) + ';')
        j.push('    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);')
        j.push('')
        j.push('    @Override')
        j.push('    public void onInitialize() {')
        j.push('        LOGGER.info(' + JSON.stringify(modName + ' loading on Minecraft ' + mcVersion + ' (Fabric)') + ');')
        j.push('    }')
        j.push('}')
        files.push({ path: 'src/main/java/' + groupPath + '/' + mainClass + '.java', content: j.join(NL) + NL })

        const c = []
        c.push('package ' + group + ';')
        c.push('')
        c.push('import net.fabricmc.api.ClientModInitializer;')
        c.push('')
        c.push('public class ' + clientClass + ' implements ClientModInitializer {')
        c.push('    @Override')
        c.push('    public void onInitializeClient() {')
        c.push('    }')
        c.push('}')
        files.push({ path: 'src/main/java/' + groupPath + '/' + clientClass + '.java', content: c.join(NL) + NL })
      } else if (loader === 'neoforge') {
        const props = ['org.gradle.jvmargs=-Xmx2G', '', '# NeoForge', 'minecraft_version=' + mcVersion, 'neoforge_version=' + loaderVersion, 'neogradle_version=' + neogradleVersion, '', '# Mod', 'mod_version=' + modVersion, 'maven_group=' + group, 'archives_base_name=' + archivesName, '']
        files.push({ path: 'gradle.properties', content: props.join(NL) })
        const g = []
        g.push('plugins {')
        g.push('    id ' + JSON.stringify('java-library'))
        g.push('    id ' + JSON.stringify('eclipse'))
        g.push('    id ' + JSON.stringify('idea'))
        g.push('    id ' + JSON.stringify('net.neoforged.gradle.userdev') + ' version ' + JSON.stringify(neogradleVersion))
        g.push('}')
        g.push('')
        g.push('version = project.mod_version')
        g.push('group = project.maven_group')
        g.push('')
        g.push('base {')
        g.push('    archivesName = project.archives_base_name')
        g.push('}')
        g.push('')
        g.push('java {')
        g.push('    toolchain {')
        g.push('        languageVersion = JavaLanguageVersion.of(' + javaVersion + ')')
        g.push('    }')
        g.push('}')
        g.push('')
        g.push('neoForge {')
        g.push('    version = project.neoforge_version')
        g.push('')
        g.push('    runs {')
        g.push('        configureEach {')
        g.push('            systemProperty ' + JSON.stringify('forge.logging.markers') + ', ' + JSON.stringify('REGISTRIES'))
        g.push('            systemProperty ' + JSON.stringify('forge.logging.console.level') + ', ' + JSON.stringify('debug'))
        g.push('        }')
        g.push('        client { client() }')
        g.push('        server { server() }')
        g.push('        data {')
        g.push('            data()')
        g.push('            programArguments.addAll ' + JSON.stringify('--mod') + ', ' + JSON.stringify(modId) + ', ' + JSON.stringify('--all') + ', ' + JSON.stringify('--output') + ', file(' + JSON.stringify('src/generated/resources/') + ').getAbsolutePath(), ' + JSON.stringify('--existing') + ', file(' + JSON.stringify('src/main/resources/') + ').getAbsolutePath()')
        g.push('        }')
        g.push('    }')
        g.push('')
        g.push('    mods {')
        g.push('        ' + JSON.stringify(modId) + ' {')
        g.push('            sourceSet sourceSets.main')
        g.push('        }')
        g.push('    }')
        g.push('}')
        g.push('')
        g.push('sourceSets.main.resources { srcDir ' + JSON.stringify('src/generated/resources') + ' }')
        g.push('')
        g.push('repositories {')
        if (mr.key !== 'official') mirrorMavenLines(mr, '    ').forEach(function (l) { g.push(l) })
        g.push('    maven { name = ' + JSON.stringify('NeoForged') + '; url = ' + JSON.stringify('https://maven.neoforged.net/releases/') + ' }')
        if (mr.key !== 'official') g.push('    mavenCentral()')
        g.push('}')
        g.push('')
        g.push('dependencies {')
        g.push('}')
        g.push('')
        g.push('jar {')
        g.push('    manifest {')
        g.push('        attributes([')
        g.push('            ' + JSON.stringify('Specification-Title') + '   : ' + JSON.stringify(modName) + ',')
        g.push('            ' + JSON.stringify('Specification-Version') + ' : ' + JSON.stringify('1') + ',')
        g.push('            ' + JSON.stringify('Implementation-Title') + '  : ' + JSON.stringify(modName) + ',')
        g.push('            ' + JSON.stringify('Implementation-Version') + ': project.jar.archiveVersion,')
        g.push('            ' + JSON.stringify('Implementation-Vendor') + ' : ' + JSON.stringify(author))
        g.push('        ])')
        g.push('    }')
        g.push('}')
        files.push({ path: 'build.gradle', content: g.join(NL) + NL })

        const toml = ['modLoader="javafml"', 'loaderVersion="[4,)"', 'license="' + license + '"', '', '[[mods]]', 'modId="' + modId + '"', 'version="${file.jarVersion}"', 'displayName="' + modName + '"', 'description=' + JSON.stringify(description), '', '[[dependencies.' + modId + ']]', 'modId="neoforge"', 'mandatory=true', 'versionRange="[' + mcVersion + ',)"', 'ordering="NONE"', 'side="BOTH"', '']
        files.push({ path: 'src/main/resources/META-INF/neoforge.mods.toml', content: toml.join(NL) })

        const j = []
        j.push('package ' + group + ';')
        j.push('')
        j.push('import net.neoforged.bus.api.IEventBus;')
        j.push('import net.neoforged.fml.common.Mod;')
        j.push('import org.slf4j.Logger;')
        j.push('import org.slf4j.LoggerFactory;')
        j.push('')
        j.push('@Mod(MOD_ID)')
        j.push('public class ' + mainClass + ' {')
        j.push('    public static final String MOD_ID = ' + JSON.stringify(modId) + ';')
        j.push('    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);')
        j.push('')
        j.push('    public ' + mainClass + '(IEventBus modEventBus) {')
        j.push('        LOGGER.info(' + JSON.stringify(modName + ' loading on NeoForge ' + mcVersion) + ');')
        j.push('    }')
        j.push('}')
        files.push({ path: 'src/main/java/' + groupPath + '/' + mainClass + '.java', content: j.join(NL) + NL })
      } else {
        const props = ['org.gradle.jvmargs=-Xmx2G', '', '# Forge', 'minecraft_version=' + mcVersion, 'forge_version=' + loaderVersion, '', '# Mod', 'mod_version=' + modVersion, 'maven_group=' + group, 'archives_base_name=' + archivesName, '']
        files.push({ path: 'gradle.properties', content: props.join(NL) })
        const g = []
        if (mcNum(mcVersion) < 116000) {
          g.push('buildscript {')
          g.push('    repositories {')
          g.push('        maven { url = ' + JSON.stringify('https://maven.minecraftforge.net/') + ' }')
          if (mr.key !== 'official') mirrorMavenLines(mr, '        ').forEach(function (l) { g.push(l) })
          g.push('        mavenCentral()')
          g.push('    }')
          g.push('    dependencies {')
          g.push('        classpath group: ' + JSON.stringify('net.minecraftforge.gradle') + ', name: ' + JSON.stringify('ForgeGradle') + ', version: ' + JSON.stringify(forgeGradle) + ', changing: true')
          g.push('    }')
          g.push('}')
          g.push('apply plugin: ' + JSON.stringify('net.minecraftforge.gradle'))
          g.push('')
          g.push('version = project.mod_version')
          g.push('group = project.maven_group')
          g.push('')
          g.push('minecraft {')
          g.push('    version = ' + JSON.stringify(mcVersion + '-' + loaderVersion))
          g.push('    mappings channel: ' + JSON.stringify('snapshot') + ', version: ' + JSON.stringify(mcpMappings))
          g.push('    runDir = ' + JSON.stringify('run'))
          g.push('}')
          g.push('')
          g.push('dependencies {')
          g.push('    compile ' + JSON.stringify('net.minecraftforge:forge:' + mcVersion + '-' + loaderVersion))
          g.push('}')
          g.push('')
          g.push('processResources {')
          g.push('    inputs.property ' + JSON.stringify('version') + ', project.version')
          g.push('    inputs.property ' + JSON.stringify('mcversion') + ', project.minecraft.version')
          g.push('    from(sourceSets.main.resources.srcDirs) {')
          g.push('        include ' + JSON.stringify('mcmod.info'))
          g.push('        expand ' + JSON.stringify('version') + ': project.version, ' + JSON.stringify('mcversion') + ': project.minecraft.version')
          g.push('    }')
          g.push('}')
          g.push('')
          g.push('jar {')
          g.push('    manifest {')
          g.push('        attributes(' + JSON.stringify('FMLCorePluginContainsFMLMod') + ': ' + JSON.stringify('true'))
          g.push('    }')
          g.push('}')
        } else {
          g.push('plugins {')
          g.push('    id ' + JSON.stringify('eclipse'))
          g.push('    id ' + JSON.stringify('idea'))
          g.push('    id ' + JSON.stringify('net.minecraftforge.gradle') + ' version ' + JSON.stringify(forgeGradle))
          g.push('}')
          g.push('')
          g.push('version = project.mod_version')
          g.push('group = project.maven_group')
          g.push('')
          g.push('base {')
          g.push('    archivesName = project.archives_base_name')
          g.push('}')
          g.push('')
          g.push('java {')
          g.push('    toolchain {')
          g.push('        languageVersion = JavaLanguageVersion.of(' + javaVersion + ')')
          g.push('    }')
          g.push('}')
          g.push('')
          g.push('minecraft {')
          g.push('    mappings channel: ' + JSON.stringify('official') + ', version: ' + JSON.stringify(mcVersion))
          g.push('')
          g.push('    copyIdeResources = true')
          g.push('')
          g.push('    runs {')
          g.push('        configureEach {')
          g.push('            workingDirectory project.file(' + JSON.stringify('run') + ')')
          g.push('            property ' + JSON.stringify('forge.logging.markers') + ', ' + JSON.stringify('REGISTRIES'))
          g.push('            property ' + JSON.stringify('forge.logging.console.level') + ', ' + JSON.stringify('debug'))
          g.push('            mods {')
          g.push('                ' + JSON.stringify(modId) + ' {')
          g.push('                    source sourceSets.main')
          g.push('                }')
          g.push('            }')
          g.push('        }')
          g.push('        client {')
          g.push('            property ' + JSON.stringify('forge.enabledGameTestNamespaces') + ', ' + JSON.stringify(modId))
          g.push('        }')
          g.push('        server {')
          g.push('            property ' + JSON.stringify('forge.enabledGameTestNamespaces') + ', ' + JSON.stringify(modId))
          g.push('            args ' + JSON.stringify('--nogui'))
          g.push('        }')
          g.push('        data {')
          g.push('            args ' + JSON.stringify('--mod') + ', ' + JSON.stringify(modId) + ', ' + JSON.stringify('--all') + ', ' + JSON.stringify('--output') + ', file(' + JSON.stringify('src/generated/resources/') + '), ' + JSON.stringify('--existing') + ', file(' + JSON.stringify('src/main/resources/') + ')')
          g.push('        }')
          g.push('    }')
          g.push('}')
          g.push('')
          g.push('sourceSets.main.resources { srcDir ' + JSON.stringify('src/generated/resources') + ' }')
          g.push('')
          g.push('repositories {')
          if (mr.key !== 'official') mirrorMavenLines(mr, '    ').forEach(function (l) { g.push(l) })
          g.push('    maven { name = ' + JSON.stringify('Forge') + '; url = ' + JSON.stringify('https://maven.minecraftforge.net/') + ' }')
          if (mr.key !== 'official') g.push('    mavenCentral()')
          g.push('}')
          g.push('')
          g.push('dependencies {')
          g.push('    minecraft ' + JSON.stringify('net.minecraftforge:forge:${project.minecraft_version}-${project.forge_version}'))
          g.push('}')
          g.push('')
          g.push('jar {')
          g.push('    manifest {')
          g.push('        attributes([')
          g.push('            ' + JSON.stringify('Specification-Title') + '   : ' + JSON.stringify(modName) + ',')
          g.push('            ' + JSON.stringify('Specification-Version') + ' : ' + JSON.stringify('1') + ',')
          g.push('            ' + JSON.stringify('Implementation-Title') + '  : ' + JSON.stringify(modName) + ',')
          g.push('            ' + JSON.stringify('Implementation-Version') + ': project.jar.archiveVersion,')
          g.push('            ' + JSON.stringify('Implementation-Vendor') + ' : ' + JSON.stringify(author))
          g.push('        ])')
          g.push('    }')
          g.push('}')
        }
        files.push({ path: 'build.gradle', content: g.join(NL) + NL })

        const forgeMajor = String(loaderVersion).split('.')[0]
        if (mcNum(mcVersion) < 116000) {
          const info = [{ modid: modId, name: modName, description: description, version: '${version}', mcversion: '${mcversion}', authors: [author], credits: '', logoFile: '', url: '' }]
          files.push({ path: 'src/main/resources/META-INF/mcmod.info', content: JSON.stringify(info, null, 2) })
        } else {
          const toml = ['modLoader="javafml"', 'loaderVersion="[' + forgeMajor + ',)"', 'license="' + license + '"', '', '[[mods]]', 'modId="' + modId + '"', 'version="${file.jarVersion}"', 'displayName="' + modName + '"', 'description=' + JSON.stringify(description), '', '[[dependencies.' + modId + ']]', 'modId="forge"', 'mandatory=true', 'versionRange="[' + mcVersion + ',)"', 'ordering="NONE"', 'side="BOTH"', '']
          files.push({ path: 'src/main/resources/META-INF/mods.toml', content: toml.join(NL) })
        }

        const j = []
        j.push('package ' + group + ';')
        j.push('')
        if (mcNum(mcVersion) < 116000) {
          j.push('import net.minecraftforge.fml.common.Mod;')
          j.push('import net.minecraftforge.fml.common.event.FMLInitializationEvent;')
          j.push('')
          j.push('@Mod(modid = MOD_ID, name = ' + JSON.stringify(modName) + ', version = ' + JSON.stringify(modVersion) + ')')
          j.push('public class ' + mainClass + ' {')
          j.push('    public static final String MOD_ID = ' + JSON.stringify(modId) + ';')
          j.push('')
          j.push('    @Mod.EventHandler')
          j.push('    public void init(FMLInitializationEvent event) {')
          j.push('    }')
          j.push('}')
        } else {
          j.push('import net.minecraftforge.fml.common.Mod;')
          j.push('import org.slf4j.Logger;')
          j.push('import org.slf4j.LoggerFactory;')
          j.push('')
          j.push('@Mod(MOD_ID)')
          j.push('public class ' + mainClass + ' {')
          j.push('    public static final String MOD_ID = ' + JSON.stringify(modId) + ';')
          j.push('    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);')
          j.push('')
          j.push('    public ' + mainClass + '() {')
          j.push('        LOGGER.info(' + JSON.stringify(modName + ' loading on Forge ' + mcVersion) + ');')
          j.push('    }')
          j.push('}')
        }
        files.push({ path: 'src/main/java/' + groupPath + '/' + mainClass + '.java', content: j.join(NL) + NL })
      }

      try {
        for (let i = 0; i < files.length; i++) {
          const f = files[i]
          const t = await fs.resolve(joinPath(projectDir, f.path))
          await fs.writeText(t, f.content)
        }
      } catch (e) {
        return { ok: false, errors: ['鍐欏叆鏂囦欢澶辫触: ' + String((e && e.message) || e)], warnings: warnings }
      }

      const env = await probeEnv()
      if (env.java.found && env.java.major !== javaVersion) warnings.push('褰撳墠 JDK 涓?' + env.java.major + '锛岃 MC 鐗堟湰寤鸿 JDK ' + javaVersion)
      if (!env.gradle.found) warnings.push('鏈娴嬪埌 Gradle锛岄渶鍏堝畨瑁?Gradle 鎴栫敱 IDE 鐢熸垚 wrapper 鎵嶈兘鏋勫缓')
      if (mr.key !== 'official') warnings.push('宸查檮鍔犻暅鍍忔簮: ' + mr.label + '锛堝畼鏂规簮浠嶄繚鐣欙紝闀滃儚浼樺厛銆佸畼鏂瑰厹搴? + (mr.gradle ? '锛汫radle 鍙戣鐗堜篃璧伴暅鍍忓苟鍦ㄩ厤缃腑淇濈暀瀹樻柟鍦板潃娉ㄩ噴' : '') + '锛?)

      const next = ['鐢?IDEA / VS Code 鎵撳紑 ' + projectDir]
      if (!env.gradle.found) next.unshift('瀹夎 JDK ' + javaVersion + ' 涓?Gradle 8.x锛岀劧鍚庡湪椤圭洰鐩綍杩愯: gradle wrapper --gradle-version ' + gradleVersion)
      next.push('杩愯 gradlew build 缂栬瘧鍑烘ā缁?JAR锛堥暅鍍忔簮: ' + mr.label + '锛?)
      next.push('杩愯 gradlew runClient 鍚姩娓告垙娴嬭瘯锛團abric/NeoForge/Forge 鍧囨敮鎸侊級')

      return { ok: true, loader: loader, projectDir: projectDir, projectName: projectName, files: files.map(function (f) { return f.path }), warnings: warnings, next: next, config: { mcVersion: mcVersion, loaderVersion: loaderVersion, mappings: mappings, loomVersion: loomVersion, fabricApi: fabricApi, neogradleVersion: neogradleVersion, forgeGradle: forgeGradle, javaVersion: javaVersion, gradleVersion: gradleVersion, mirror: mr.key, mirrorLabel: mr.label } }
    }

    async function applyWrapperMirror(projectDir, version, mr) {
      if (!mr.gradle || !fs) return ''
      try {
        const p = joinPath(projectDir, 'gradle', 'wrapper', 'gradle-wrapper.properties')
        const t = await fs.resolve(p)
        const txt = await fs.readText(t)
        const base = mr.gradle.replace(/\/+$/, '')
        const url = base + '/gradle-' + version + '-bin.zip'
        const esc = function (u) { return u.split(':').join(BS + ':') }
        const lines2 = txt.split(NL)
        const out = []
        let changed = false
        lines2.forEach(function (line) {
          if (line.indexOf('distributionUrl=') === 0) {
            out.push('# 瀹樻柟婧愶紙濡傞渶鍒囧洖锛屽彇娑堟敞閲婂苟鍒犻櫎涓嬮潰涓€琛岋級: distributionUrl=' + esc(GRADLE_OFFICIAL_DIST + '/gradle-' + version + '-bin.zip'))
            out.push('distributionUrl=' + esc(url))
            changed = true
          } else out.push(line)
        })
        if (changed) await fs.writeText(t, out.join(NL))
        return url
      } catch (e) { return '' }
    }

    const builds = new Map()
    let buildSeq = 0
    async function startBuild(args) {
      const projectDir = norm(String(args.projectDir || '').trim())
      if (!projectDir) return { ok: false, error: '缂哄皯 projectDir' }
      if (!fs || !shell) return { ok: false, error: 'fs/shell 鏈嶅姟涓嶅彲鐢? }
      const mr = mirrorOf(String(args.mirror || ''), String(args.customMirror || ''))
      let root
      try { root = await fs.resolve(projectDir) } catch (e) { return { ok: false, error: '鏃犳硶瑙ｆ瀽鐩綍: ' + String((e && e.message) || e) } }
      const st = await fs.stat(root)
      if (!st) return { ok: false, error: '椤圭洰鐩綍涓嶅瓨鍦? ' + projectDir }
      const env = {}
      if (workspaceRoot) env.GRADLE_USER_HOME = joinPath(workspaceRoot, '.gradle-user-home')
      const ep = await probeEnv()
      if (ep.java.home) env.JAVA_HOME = ep.java.home
      let cmd = ''
      let distMirror = ''
      const gw = await fs.stat(await fs.resolve(joinPath(projectDir, 'gradlew.bat')))
      if (gw) {
        cmd = '& ' + JSON.stringify(joinPath(projectDir, 'gradlew.bat')) + ' --no-daemon --console=plain build'
        try {
          const wt = await fs.readText(await fs.resolve(joinPath(projectDir, 'gradle', 'wrapper', 'gradle-wrapper.properties')))
          const dv = distVersionOf(wt)
          if (dv) distMirror = await applyWrapperMirror(projectDir, dv, mr)
        } catch (e) { /* ignore */ }
      } else {
        const gv = await probeGradle()
        if (gv.found) {
          const ver = String(args.gradleVersion || '').trim() || '8.10.2'
          const gen = await shell.run(shell.resolve({ command: 'gradle wrapper --gradle-version ' + ver, workdir: projectDir, timeoutMs: 240000, env: env }))
          const gerr = ((gen.stderr && gen.stderr.text) || '') + NL + ((gen.stdout && gen.stdout.text) || '')
          if (gen.exitCode !== 0) return { ok: false, error: 'gradle wrapper 鐢熸垚澶辫触: ' + String(gerr).slice(-800) }
          cmd = '& ' + JSON.stringify(joinPath(projectDir, 'gradlew.bat')) + ' --no-daemon --console=plain build'
          distMirror = await applyWrapperMirror(projectDir, ver, mr)
        } else {
          return { ok: false, error: '鏈壘鍒?Gradle 涓旈」鐩病鏈?gradlew.bat銆傝瀹夎 JDK 涓?Gradle锛屾垨鍦ㄩ」鐩洰褰曡繍琛?gradle wrapper 鍚庨噸璇曘€?, next: ['瀹夎 JDK锛堟寜 MC 鐗堟湰闇€瑕?8/17/21锛?, '瀹夎 Gradle 8.x', '鍦ㄩ」鐩洰褰曡繍琛? gradle wrapper --gradle-version 8.10.2', '鐒跺悗閲嶆柊鐐瑰嚮鏋勫缓'] }
        }
      }
      const spec = shell.resolve({ command: cmd, workdir: projectDir, env: env })
      let proc
      try { proc = shell.start(spec) } catch (e) { return { ok: false, error: '鍚姩鏋勫缓澶辫触: ' + String((e && e.message) || e) } }
      const id = 'mcmod-' + (++buildSeq)
      builds.set(id, { proc: proc, log: '', projectDir: projectDir })
      return { ok: true, buildId: id, projectDir: projectDir, message: '鏋勫缓宸插惎鍔紙鍚庡彴杩愯锛岄娆℃瀯寤洪渶涓嬭浇渚濊禆锛屽彲鑳借€楁椂杈冮暱锛? + (distMirror ? '锛圙radle 鍙戣鐗堣蛋闀滃儚: ' + distMirror + '锛屽畼鏂瑰湴鍧€宸叉敞閲婁繚鐣欙級' : '') }
    }
    async function pollBuild(args) {
      const b = builds.get(String((args && args.buildId) || ''))
      if (!b) return { ok: false, error: '鏈煡鐨勬瀯寤轰换鍔? }
      try {
        const read = b.proc.readOutput()
        if (read.delta) b.log += read.delta
      } catch (e) { /* ignore */ }
      const status = b.proc.status
      const done = status !== 'running'
      const exitCode = b.proc.exitCode
      const sb = b.proc.sandbox
      const sandbox = sb ? { mode: sb.mode, denied: !!sb.denied } : null
      const all = b.log.split('\n')
      const tail = all.slice(-400).join('\n')
      let phase = 'running'
      if (sandbox && sandbox.denied && !done) phase = 'sandbox-blocked'
      else if (done) phase = exitCode === 0 ? 'success' : 'failed'
      const result = { ok: true, buildId: String((args && args.buildId) || ''), status: status, done: done, exitCode: exitCode, sandbox: sandbox, phase: phase, tail: tail, logLength: b.log.length }
      if (done && exitCode === 0 && b.log.indexOf('BUILD SUCCESSFUL') >= 0) result.artifact = joinPath(b.projectDir, 'build', 'libs')
      return result
    }
    async function killBuild(args) {
      const b = builds.get(String((args && args.buildId) || ''))
      if (!b) return { ok: false, error: '鏈煡鐨勬瀯寤轰换鍔? }
      b.proc.kill()
      return { ok: true }
    }

    function guard(fn) {
      return async function (args) {
        try { return await fn(args || {}) } catch (e) { return { ok: false, error: String((e && e.message) || e) } }
      }
    }

    harness.handle('mcmod/versions', guard(function (args) { return versionsFor(String(args.loader || 'fabric'), String(args.mcVersion || ''), !!args.refresh) }))
    harness.handle('mcmod/env', guard(function () { return probeEnv() }))
    harness.handle('mcmod/scaffold', guard(function (args) { return doScaffold(args) }))
    harness.handle('mcmod/build', guard(function (args) { return startBuild(args) }))
    harness.handle('mcmod/buildPoll', guard(function (args) { return pollBuild(args) }))
    harness.handle('mcmod/buildKill', guard(function (args) { return killBuild(args) }))

    const tool = harness.defineTool({
      name: 'mcmod',
      description: '鍒涘缓/閰嶇疆 Minecraft 妯＄粍寮€鍙戠幆澧冿紙Fabric / NeoForge / Forge锛屾敮鎸佸叏鐗堟湰锛夈€俛ction=scaffold 鑷姩瑙ｆ瀽鐗堟湰骞剁敓鎴愬畬鏁?Gradle 椤圭洰锛沘ction=build 鍚姩 Gradle 鏋勫缓锛沘ction=status 鏌ヨ鏋勫缓杩涘害锛沘ction=versions 鏌ヨ鍙€夌増鏈紱action=env 妫€娴嬫湰鏈?Java/Gradle銆傞暅鍍忔簮涓恒€岄檮鍔犮€嶈€岄潪鏇挎崲锛屽畼鏂规簮濮嬬粓淇濈暀锛屽浗澶栫敤鎴峰彲鐩存帴鐢ㄥ畼鏂规簮銆?,
      parameters: {
        action: { type: 'string', enum: ['scaffold', 'build', 'status', 'versions', 'env'], description: '瑕佹墽琛岀殑鎿嶄綔锛岄粯璁?scaffold' },
        loader: { type: 'string', enum: ['fabric', 'neoforge', 'forge'], description: '妯＄粍鍔犺浇鍣? },
        mcVersion: { type: 'string', description: 'Minecraft 鐗堟湰锛屽 1.21.4 / 1.20.1' },
        loaderVersion: { type: 'string', description: '鍔犺浇鍣ㄧ増鏈紱鐣欑┖鑷姩瑙ｆ瀽锛團orge 涓烘瀯寤哄彿濡?47.2.0锛孨eoForge 濡?21.1.142锛? },
        mappings: { type: 'string', enum: ['official', 'yarn'], description: 'Fabric 鏄犲皠鏂瑰紡锛岄粯璁?1.20.5+ 鐢ㄥ畼鏂规槧灏勶紝鍏朵綑鐢?Yarn' },
        yarnMappings: { type: 'string', description: 'Fabric Yarn 鏄犲皠鐗堟湰锛屽 1.21.4+build.14' },
        loomVersion: { type: 'string', description: 'Fabric Loom 鐗堟湰锛岄粯璁ゆ寜 MC 鐗堟湰鑷姩閫夋嫨' },
        fabricApi: { type: 'string', description: 'Fabric API 鐗堟湰锛岀暀绌鸿嚜鍔ㄨВ鏋愶紱濉?no 琛ㄧず涓嶄緷璧?Fabric API' },
        neogradleVersion: { type: 'string', description: 'NeoGradle userdev 鐗堟湰锛岄粯璁よ嚜鍔? },
        mirror: { type: 'string', enum: ['official', 'aliyun', 'tencent', 'huawei', 'custom'], description: '闄勫姞闀滃儚婧愶紙涓嶆浛鎹㈠畼鏂规簮锛夛細official 瀹樻柟婧?/ aliyun 闃块噷浜?/ tencent 鑵捐浜?/ huawei 鍗庝负浜?/ custom 鑷畾涔? },
        customMirror: { type: 'string', description: 'mirror=custom 鏃剁殑鑷畾涔?Maven 闀滃儚鍦板潃' },
        projectName: { type: 'string', description: '椤圭洰鐩綍鍚嶏紝榛樿 my-mod' },
        modId: { type: 'string', description: '妯＄粍 ID锛堝皬鍐欙級锛岄粯璁ょ敱椤圭洰鍚嶇敓鎴? },
        group: { type: 'string', description: 'Java 鍖呭悕锛岄粯璁?com.example' },
        mainClass: { type: 'string', description: '涓荤被鍚嶏紝榛樿鐢遍」鐩悕鐢熸垚' },
        author: { type: 'string', description: '浣滆€呭悕锛岄粯璁?Author' },
        license: { type: 'string', description: '璁稿彲璇侊紝榛樿 MIT' },
        modVersion: { type: 'string', description: '妯＄粍鐗堟湰锛岄粯璁?1.0.0' },
        modName: { type: 'string', description: '妯＄粍鏄剧ず鍚嶏紝榛樿鍙栭」鐩悕' },
        description: { type: 'string', description: '妯＄粍鎻忚堪' },
        outDir: { type: 'string', description: '杈撳嚭鐩綍锛岄粯璁?<宸ヤ綔鍖?/mcmods' },
        projectDir: { type: 'string', description: 'action=build/status 鏃剁殑椤圭洰鐩綍' },
        buildId: { type: 'string', description: 'action=status 鏃剁殑鏋勫缓 ID' },
        gradleVersion: { type: 'string', description: '鐢熸垚 wrapper 鐨?Gradle 鐗堟湰锛岄粯璁ゆ寜 MC 鐗堟湰鑷姩' }
      },
      output: {
        schema: { type: 'json' },
        render: function (_args, value) { return [{ type: 'text', text: JSON.stringify(value, null, 2) }] }
      },
      execute: async function (args) {
        const a = args || {}
        const action = a.action || 'scaffold'
        try {
          if (action === 'env') return await probeEnv()
          if (action === 'versions') {
            const v = await versionsFor(String(a.loader || 'fabric'), String(a.mcVersion || ''), false)
            return { loader: v.loader, source: v.source, note: v.note, mcVersions: v.mcVersions.slice(0, 40), loaderVersions: v.loaderVersions.slice(0, 20), resolve: v.resolve }
          }
          if (action === 'scaffold') return await doScaffold(a)
          if (action === 'build') return await startBuild(a)
          if (action === 'status') return await pollBuild(a)
          return { ok: false, error: '鏈煡 action: ' + action }
        } catch (e) { return { ok: false, error: String((e && e.message) || e) } }
      }
    })
    harness.registerTool(ctx, tool)
  }
}
