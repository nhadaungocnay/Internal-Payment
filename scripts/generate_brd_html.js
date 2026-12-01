const fs = require('fs');
const path = require('path');

const kbPath = path.join(__dirname, '../_workspace/5-Knowledge_Base/InternalPaymentSystem');
const outHtmlPath = path.join(kbPath, 'index.html');

// Read all subdirectories to find BRDs
const modules = fs.readdirSync(kbPath).filter(f => fs.statSync(path.join(kbPath, f)).isDirectory() && !f.startsWith('.'));

let htmlContent = `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Internal Payment System - Knowledge Base</title>
    
    <!-- Load Marked.js for Markdown parsing -->
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
    
    <!-- Load Mermaid.js for diagrams -->
    <script src="https://cdn.jsdelivr.net/npm/mermaid@11.16.1/dist/mermaid.min.js"></script>

    <!-- Load svg-pan-zoom for ERD zooming -->
    <script src="https://cdn.jsdelivr.net/npm/svg-pan-zoom/dist/svg-pan-zoom.min.js"></script>
    
    <style>
        :root {
            --primary-color: #0366d6;
            --bg-color: #ffffff;
            --sidebar-bg: #f6f8fa;
            --text-color: #24292e;
            --border-color: #eaecef;
        }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; 
            margin: 0; 
            display: flex;
            height: 100vh;
            overflow: hidden;
            color: var(--text-color); 
        }
        .sidebar {
            width: 250px;
            background: var(--sidebar-bg);
            border-right: 1px solid var(--border-color);
            padding: 1rem;
            overflow-y: auto;
        }
        .sidebar h2 {
            font-size: 1.2rem;
            margin-top: 0;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 0.5rem;
        }
        .sidebar ul {
            list-style: none;
            padding: 0;
            margin: 0;
        }
        .sidebar li {
            margin-bottom: 0.5rem;
        }
        .sidebar a {
            text-decoration: none;
            color: var(--primary-color);
            cursor: pointer;
            display: block;
            padding: 0.5rem;
            border-radius: 4px;
        }
        .sidebar a:hover, .sidebar a.active {
            background: #e1e4e8;
        }
        .content {
            flex: 1;
            padding: 2rem 4rem;
            overflow-y: auto;
            background: var(--bg-color);
        }
        .content-inner {
            max-width: 900px;
            margin: 0 auto;
            line-height: 1.6;
        }
        h1, h2, h3, h4, h5, h6 {
            margin-top: 24px;
            margin-bottom: 16px;
            font-weight: 600;
        }
        h1 { font-size: 2em; border-bottom: 1px solid var(--border-color); padding-bottom: 0.3em; }
        h2 { font-size: 1.5em; border-bottom: 1px solid var(--border-color); padding-bottom: 0.3em; margin-top: 2em; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
        table th, table td { padding: 6px 13px; border: 1px solid var(--border-color); }
        table th { background-color: #f6f8fa; text-align: left; }
        code { background-color: rgba(27,31,35,0.05); padding: 0.2em 0.4em; border-radius: 3px; font-family: monospace; }
        pre { background-color: #f6f8fa; padding: 16px; border-radius: 3px; overflow: auto; }
        .mermaid { margin: 20px 0; display: flex; justify-content: center; }
        .module-section { display: none; }
        .module-section.active { display: block; }
    </style>
</head>
<body>
    <div class="sidebar">
        <h2>Modules (BRD)</h2>
        <ul id="menuList">
`;

let contentSections = `<div class="content"><div class="content-inner" id="mainContent">`;

modules.forEach((mod, index) => {
    // Try to find BRD file
    let brdFile = path.join(kbPath, mod, `BRD_${mod}.md`);
    if (!fs.existsSync(brdFile)) {
        const dir = path.join(kbPath, mod);
        if (fs.existsSync(dir)) {
            const files = fs.readdirSync(dir);
            const found = files.find(f => f.toLowerCase().startsWith('brd_') && f.endsWith('.md'));
            if (found) brdFile = path.join(dir, found);
        }
    }

    if (fs.existsSync(brdFile)) {
        const md = fs.readFileSync(brdFile, 'utf-8');
        const isActive = index === 0 ? 'active' : '';
        htmlContent += `<li><a class="${isActive}" onclick="showModule('${mod}', this)">${mod}</a></li>\n`;
        contentSections += `
        <div id="section-${mod}" class="module-section ${isActive}">
            <script type="text/markdown" id="md-${mod}">\n${md.replace(/</g, '&lt;').replace(/>/g, '&gt;')}\n</script>
            <div id="html-${mod}"></div>
        </div>\n`;
    }
});

htmlContent += `
        </ul>
    </div>
    ${contentSections}
    </div></div>
    
    <script>
        // Setup marked and mermaid
        mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });

        // Storage for original mermaid definitions to allow filtering
        window.originalMermaidData = {};

        function initSvgPanZoom(svgEl) {
            if (typeof svgPanZoom !== 'undefined') {
                svgPanZoom(svgEl, {
                    zoomEnabled: true,
                    controlIconsEnabled: true,
                    fit: true,
                    center: true,
                    minZoom: 0.1
                });
            }
        }

        function filterERD(targetDiv, rawMd, query) {
            query = query.trim().toLowerCase();
            if (!query) return rawMd;

            // Simple parser for mermaid erDiagram
            const lines = rawMd.split('\\n');
            if (lines[0].trim() !== 'erDiagram') return rawMd; // only filter ERD

            let inEntity = false;
            let currentEntity = '';
            const entities = {};
            const rels = [];

            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                const trimmed = line.trim();
                
                if (trimmed === '}') {
                    inEntity = false;
                    continue;
                }
                
                if (!inEntity && trimmed.includes('{')) {
                    const match = trimmed.match(/([A-Za-z0-9_]+)\\s*\\{/);
                    if (match) {
                        currentEntity = match[1];
                        inEntity = true;
                        entities[currentEntity] = [line];
                    }
                } else if (inEntity) {
                    entities[currentEntity].push(line);
                } else if (trimmed !== '') {
                    rels.push(line);
                }
            }
            
            // Find related entities
            const keepEntities = new Set();
            // find exact match or partial match
            const targetEntityObj = Object.keys(entities).find(e => e.toLowerCase() === query) || Object.keys(entities).find(e => e.toLowerCase().includes(query));
            
            if (targetEntityObj) {
                keepEntities.add(targetEntityObj);
                rels.forEach(rel => {
                    if (rel.includes(targetEntityObj)) {
                        // basic extract: A }o--|| B : "text"
                        const parts = rel.trim().split(/\\s+/);
                        if (parts.length >= 3) {
                            if (parts[0] === targetEntityObj) keepEntities.add(parts[2]);
                            if (parts[2] === targetEntityObj) keepEntities.add(parts[0]);
                        }
                    }
                });
            } else {
                return rawMd; // no match, return original
            }

            let newMd = 'erDiagram\\n';
            keepEntities.forEach(e => {
                if (entities[e]) {
                    newMd += entities[e].join('\\n') + '\\n    }\\n';
                }
            });
            rels.forEach(rel => {
                const parts = rel.trim().split(/\\s+/);
                if (parts.length >= 3 && keepEntities.has(parts[0]) && keepEntities.has(parts[2])) {
                    newMd += rel + '\\n';
                }
            });

            return newMd;
        }

        async function renderModule(mod) {
            const mdScript = document.getElementById('md-' + mod);
            if (!mdScript) return;
            const targetDiv = document.getElementById('html-' + mod);
            
            // decode html entities
            const txt = document.createElement('textarea');
            txt.innerHTML = mdScript.innerHTML;
            const mdText = txt.value;

            // Inject search box if it's the database module
            let extraHTML = '';
            if (mod.toLowerCase().includes('database')) {
                extraHTML = \`<div style="margin: 20px 0; padding: 15px; background: #f6f8fa; border-radius: 6px; border: 1px solid #eaecef;">
                    <label style="font-weight: bold;">🔎 TÌM KIẾM BẢNG (ERD Filter):</label>
                    <input type="text" id="erdSearch" placeholder="VD: Request, Transaction..." style="padding: 8px; width: 300px; margin-left: 10px; border: 1px solid #ccc; border-radius: 4px;">
                    <button onclick="applyERDFilter('\${mod}')" style="padding: 8px 15px; background: #0366d6; color: white; border: none; border-radius: 4px; cursor: pointer;">Lọc</button>
                    <button onclick="document.getElementById('erdSearch').value=''; applyERDFilter('\${mod}')" style="padding: 8px 15px; background: #e1e4e8; color: #24292e; border: none; border-radius: 4px; cursor: pointer;">Reset</button>
                    <div style="margin-top: 10px; font-size: 0.9em; color: #586069;">Sau khi render, bạn có thể cuộn chuột để <b>Zoom</b> và kéo để <b>Pan</b> (Di chuyển) sơ đồ.</div>
                </div>\`;
            }

            targetDiv.innerHTML = extraHTML + marked.parse(mdText);
            
            // Store original mermaid text
            targetDiv.querySelectorAll('pre code.language-mermaid').forEach(function(el, i) {
                if (!window.originalMermaidData[mod + '_' + i]) {
                    window.originalMermaidData[mod + '_' + i] = el.textContent;
                }
                const div = document.createElement('div');
                div.className = 'mermaid';
                div.id = 'mermaid-' + mod + '-' + i;
                div.textContent = el.textContent;
                el.parentElement.replaceWith(div);
            });
            
            try {
                await mermaid.run({ nodes: targetDiv.querySelectorAll('.mermaid') });
                // apply pan/zoom to svg
                targetDiv.querySelectorAll('.mermaid svg').forEach(svg => {
                    svg.style.maxWidth = '100%';
                    svg.style.height = '600px';
                    initSvgPanZoom(svg);
                });
            } catch (e) {
                console.error('Mermaid render error', e);
            }
            targetDiv.dataset.rendered = 'true';
        }

        async function applyERDFilter(mod) {
            const query = document.getElementById('erdSearch').value;
            const targetDiv = document.getElementById('html-' + mod);
            
            // We need to re-render only the mermaid blocks. For simplicity, we just find the div.mermaid and re-run.
            // Since marked.parse wipes it, we should ideally re-parse or just replace the inner text of .mermaid blocks
            // But we already replaced them. So let's just trigger a full re-render of this module but inject the filtered text.
            
            const mdScript = document.getElementById('md-' + mod);
            const txt = document.createElement('textarea');
            txt.innerHTML = mdScript.innerHTML;
            const mdText = txt.value;
            
            // We'll replace the mermaid block in mdText with the filtered one
            let newMdText = mdText.replace(/\\\`\\\`\\\`mermaid([\\s\\S]*?)\\\`\\\`\\\`/g, (match, p1) => {
                if (p1.trim().startsWith('erDiagram')) {
                    const filtered = filterERD(targetDiv, p1.trim(), query);
                    return '\\\`\\\`\\\`mermaid\\n' + filtered + '\\n\\\`\\\`\\\`';
                }
                return match;
            });
            
            // Temporarily replace md content and re-render
            const originalInner = mdScript.innerHTML;
            mdScript.innerHTML = newMdText.replace(/</g, '&lt;').replace(/>/g, '&gt;');
            targetDiv.dataset.rendered = 'false';
            await renderModule(mod);
            // Restore script
            mdScript.innerHTML = originalInner;
            // Restore input value
            document.getElementById('erdSearch').value = query;
        }

        function showModule(mod, el) {
            document.querySelectorAll('.module-section').forEach(sec => sec.classList.remove('active'));
            document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
            
            document.getElementById('section-' + mod).classList.add('active');
            el.classList.add('active');
            
            renderModule(mod);
        }

        // Render first active module
        const activeMod = document.querySelector('.module-section.active');
        if (activeMod) {
            const modId = activeMod.id.replace('section-', '');
            renderModule(modId);
        }
    </script>
</body>
</html>
`;

fs.writeFileSync(outHtmlPath, htmlContent);
console.log('HTML Generated at:', outHtmlPath);
