lucide.createIcons();

let currentMode = 'simple';
let selectedFiles = [];

// Theme Toggle
document.getElementById('themeToggle').addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
});

// Mode Switching (Only for active modes)
function setMode(mode) {
    currentMode = mode;
    selectedFiles = []; // Reset queue
    renderFileList();

    document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${mode}`).classList.add('active');

    const settings = {
        simple: { desc: "Normal Merge: Combine all files together", icon: "zap", color: "bg-blue-600" },
        range: { desc: "Smart Select: Pick specific pages from PDFs", icon: "grid", color: "bg-emerald-600" }
    };

    const s = settings[mode];
    document.getElementById('modeDesc').innerText = s.desc;
    const iconBox = document.getElementById('modeIconBox');
    iconBox.className = `w-16 h-16 mb-6 rounded-2xl flex items-center justify-center text-white shadow-xl transition-all duration-500 ${s.color}`;
    iconBox.innerHTML = `<i data-lucide="${s.icon}" class="w-8 h-8"></i>`;
    lucide.createIcons();
}

// File Upload Logic
const fileInput = document.getElementById('fileInput');
document.getElementById('dropzone').addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        try {
            const pdf = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
            const pageCount = pdf.getPageCount();
            selectedFiles.push({
                id: Math.random().toString(36).substr(2, 9),
                file: file,
                buffer: arrayBuffer,
                pageCount: pageCount,
                selectedPages: Array(pageCount).fill(true)
            });
        } catch (err) {
            alert(`Skipping ${file.name}: Encrypted files are not supported yet.`);
        }
    }
    renderFileList();
});

function renderFileList() {
    const container = document.getElementById('fileListContainer');
    const list = document.getElementById('fileList');

    if (selectedFiles.length === 0) {
        container.classList.add('hidden');
        return;
    }
    container.classList.remove('hidden');

    list.innerHTML = selectedFiles.map((item) => `
        <li class="file-item p-6 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] shadow-sm">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-4">
                    <div class="p-3 bg-blue-500/10 text-blue-600 rounded-2xl">
                        <i data-lucide="file-text"></i>
                    </div>
                    <div>
                        <p class="text-sm font-bold truncate max-w-[200px] dark:text-white">${item.file.name}</p>
                        <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                            ${item.pageCount} Pages • ${(item.file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                    </div>
                </div>
                <button onclick="removeFile('${item.id}')" class="p-2 text-slate-400 hover:text-red-500 transition-all"><i data-lucide="x" class="w-5 h-5"></i></button>
            </div>

            ${currentMode === 'range' ? `
                <div class="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-6 sm:grid-cols-10 gap-2">
                    ${Array.from({ length: item.pageCount }).map((_, i) => `
                        <input type="checkbox" id="pg-${item.id}-${i}" ${item.selectedPages[i] ? 'checked' : ''} onchange="togglePage('${item.id}', ${i})" class="checkbox-page hidden">
                        <label for="pg-${item.id}-${i}" class="flex items-center justify-center h-9 rounded-xl border-2 border-slate-100 dark:border-slate-800 text-[10px] font-bold cursor-pointer transition-all hover:border-blue-500 dark:text-slate-500">
                            ${i + 1}
                        </label>
                    `).join('')}
                </div>
            ` : ''}
        </li>
    `).join('');
    lucide.createIcons();
}

// Execution Logic
document.getElementById('processBtn').addEventListener('click', async () => {
    if (selectedFiles.length === 0) return;
    const btn = document.getElementById('processBtn');
    btn.disabled = true;
    btn.innerHTML = `<span class="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white mr-2"></span> Processing...`;

    try {
        const mergedPdf = await PDFLib.PDFDocument.create();
        for (const item of selectedFiles) {
            const pdf = await PDFLib.PDFDocument.load(item.buffer);
            let indices = [];
            if (currentMode === 'range') {
                item.selectedPages.forEach((sel, i) => { if (sel) indices.push(i); });
            } else {
                indices = pdf.getPageIndices();
            }
            const copied = await mergedPdf.copyPages(pdf, indices);
            copied.forEach(p => mergedPdf.addPage(p));
        }

        const outName = document.getElementById('outputName').value || `MergePro_${Date.now()}.pdf`;
        const bytes = await mergedPdf.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = outName.endsWith('.pdf') ? outName : outName + '.pdf';
        a.click();
    } catch (e) {
        alert("Execution failed. Please try again.");
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="zap" class="w-5 h-5"></i> Execute Task`;
        lucide.createIcons();
    }
});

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