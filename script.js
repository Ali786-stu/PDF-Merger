lucide.createIcons();
let currentMode = 'simple';
let selectedFiles = [];

document.getElementById('themeToggle').addEventListener('click', () => document.documentElement.classList.toggle('dark'));

function setMode(mode) {
    currentMode = mode;
    selectedFiles = [];
    renderFileList();
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${mode}`).classList.add('active');

    const s = {
        simple: { desc: "Normal Merge: Combine all files together", color: "bg-blue-600", icon: "zap" },
        range: { desc: "Smart Select: Pick specific pages", color: "bg-emerald-600", icon: "grid" }
    };

    document.getElementById('modeDesc').innerText = s[mode].desc;
    const box = document.getElementById('modeIconBox');
    box.className = `w-14 h-14 md:w-20 md:h-20 mb-4 md:mb-6 rounded-2xl flex items-center justify-center text-white shadow-xl transition-all ${s[mode].color}`;
    box.innerHTML = `<i data-lucide="${s[mode].icon}" class="w-6 h-6 md:w-10 md:h-10"></i>`;
    lucide.createIcons();
}

const fileInput = document.getElementById('fileInput');
document.getElementById('dropzone').addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        try {
            const pdf = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
            selectedFiles.push({
                id: Math.random().toString(36).substr(2, 9),
                file: file,
                buffer: arrayBuffer,
                pageCount: pdf.getPageCount(),
                selectedPages: Array(pdf.getPageCount()).fill(true)
            });
        } catch (e) { alert("Encrypted files not supported in this mode."); }
    }
    renderFileList();
});

function renderFileList() {
    const container = document.getElementById('fileListContainer');
    const list = document.getElementById('fileList');
    if (selectedFiles.length === 0) { container.classList.add('hidden'); return; }
    container.classList.remove('hidden');

    list.innerHTML = selectedFiles.map((item) => `
        <li class="file-item p-4 md:p-6 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl md:rounded-[2rem] shadow-sm">
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 overflow-hidden">
                    <div class="p-2 bg-blue-500/10 text-blue-500 rounded-lg shrink-0"><i data-lucide="file-text" class="w-4 h-4"></i></div>
                    <div class="overflow-hidden">
                        <p class="text-xs font-bold truncate dark:text-white">${item.file.name}</p>
                        <p class="text-[9px] font-black text-slate-400 uppercase mt-0.5">${item.pageCount} Pgs</p>
                    </div>
                </div>
                <button onclick="removeFile('${item.id}')" class="p-1.5 text-slate-400 hover:text-red-500 shrink-0"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            ${currentMode === 'range' ? `
                <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    ${Array.from({ length: item.pageCount }).map((_, i) => `
                        <input type="checkbox" id="pg-${item.id}-${i}" ${item.selectedPages[i] ? 'checked' : ''} onchange="togglePage('${item.id}', ${i})" class="checkbox-page hidden">
                        <label for="pg-${item.id}-${i}" class="flex items-center justify-center h-8 rounded-lg border border-slate-200 dark:border-slate-800 text-[9px] font-bold cursor-pointer transition-all hover:border-blue-500 dark:text-slate-500">${i + 1}</label>
                    `).join('')}
                </div>
            ` : ''}
        </li>
    `).join('');
    lucide.createIcons();
}

function togglePage(id, idx) {
    const file = selectedFiles.find(f => f.id === id);
    file.selectedPages[idx] = !file.selectedPages[idx];
}

function removeFile(id) {
    selectedFiles = selectedFiles.filter(f => f.id !== id);
    renderFileList();
}

function clearAll() {
    selectedFiles = [];
    renderFileList();
}

document.getElementById('processBtn').addEventListener('click', async () => {
    if (selectedFiles.length === 0) return;
    const btn = document.getElementById('processBtn');
    btn.disabled = true;
    btn.innerHTML = `<span class="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></span>`;
    try {
        const mergedPdf = await PDFLib.PDFDocument.create();
        for (const item of selectedFiles) {
            const pdf = await PDFLib.PDFDocument.load(item.buffer);
            let indices = [];
            if (currentMode === 'range') {
                item.selectedPages.forEach((sel, i) => { if (sel) indices.push(i); });
            } else { indices = pdf.getPageIndices(); }
            const copied = await mergedPdf.copyPages(pdf, indices);
            copied.forEach(p => mergedPdf.addPage(p));
        }
        const bytes = await mergedPdf.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = document.getElementById('outputName').value || `Merged_${Date.now()}.pdf`;
        a.click();
    } catch (e) { alert("Execution failed."); }
    finally { btn.disabled = false; btn.innerHTML = `<i data-lucide="zap" class="w-4 h-4"></i> Execute Task`; lucide.createIcons(); }
});