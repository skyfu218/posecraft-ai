const input = document.querySelector('#videoInput');
const userVideo = document.querySelector('#userVideo');
const emptyState = document.querySelector('#emptyState');
const demoScene = document.querySelector('#demoScene');
const analyzeButton = document.querySelector('#analyzeButton');
const overlay = document.querySelector('#analysisOverlay');
const statusText = document.querySelector('#analysisStatus');
const progressText = document.querySelector('#analysisProgress');
const progressBar = document.querySelector('#progressBar');
const sourceTag = document.querySelector('#sourceTag');
const results = document.querySelector('#results');
const poseSelect = document.querySelector('#poseSelect');
const toast = document.querySelector('#toast');
let source = null;
let demoClock = null;

const poseNames = {
  'front-double': '正面二頭肌', 'front-lat': '正面闊背肌', 'side-chest': '側胸',
  'back-double': '背面二頭肌', 'back-lat': '背面闊背肌', 'side-triceps': '側三頭肌',
  'abs-thighs': '腹肌與大腿', 'most-muscular': '最具肌肉感'
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function selectDemo() {
  source = 'demo';
  emptyState.hidden = true;
  userVideo.hidden = true;
  userVideo.pause();
  demoScene.classList.add('active', 'playing');
  sourceTag.textContent = '內建示範 · 8 秒';
  analyzeButton.disabled = false;
  poseSelect.value = 'front-double';
  let seconds = 0;
  clearInterval(demoClock);
  document.querySelector('#demoTime').textContent = '00:00';
  demoClock = setInterval(() => {
    seconds = (seconds + 1) % 9;
    document.querySelector('#demoTime').textContent = `00:0${seconds}`;
  }, 1000);
  document.querySelector('#analyzer').scrollIntoView({behavior: 'smooth'});
}

document.querySelectorAll('[data-demo-trigger]').forEach(button => button.addEventListener('click', selectDemo));

input.addEventListener('change', () => {
  const file = input.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('video/')) {
    showToast('請選擇影片檔案');
    return;
  }
  if (file.size > 250 * 1024 * 1024) {
    showToast('影片請小於 250 MB');
    input.value = '';
    return;
  }
  source = 'upload';
  clearInterval(demoClock);
  demoScene.classList.remove('active', 'playing', 'analyzing');
  emptyState.hidden = true;
  userVideo.hidden = false;
  userVideo.src = URL.createObjectURL(file);
  userVideo.play().catch(() => {});
  sourceTag.textContent = `本機影片 · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
  analyzeButton.disabled = false;
  results.hidden = true;
});

const stages = [
  [8, '讀取影片影格…'], [24, '建立人體關鍵點…'], [47, '辨識指定動作…'],
  [68, '比較左右對稱…'], [84, '估計視覺比例…'], [100, '整理動作回饋…']
];

function runAnalysis() {
  if (!source) return;
  analyzeButton.disabled = true;
  overlay.hidden = false;
  demoScene.classList.add('analyzing');
  let index = 0;
  const next = () => {
    const [progress, label] = stages[index];
    statusText.textContent = label;
    progressText.textContent = `${progress}%`;
    progressBar.style.width = `${progress}%`;
    index += 1;
    if (index < stages.length) setTimeout(next, 420 + index * 60);
    else setTimeout(showResults, 520);
  };
  next();
}

function showResults() {
  overlay.hidden = true;
  analyzeButton.disabled = false;
  results.hidden = false;
  document.querySelector('#resultSource').textContent = `${source === 'demo' ? '示範影片' : '本機影片'} · ${poseNames[poseSelect.value]}`;
  results.scrollIntoView({behavior: 'smooth', block: 'start'});
}

analyzeButton.addEventListener('click', runAnalysis);

document.querySelector('#resetButton').addEventListener('click', () => {
  results.hidden = true;
  source = null;
  clearInterval(demoClock);
  userVideo.pause();
  userVideo.removeAttribute('src');
  userVideo.hidden = true;
  demoScene.classList.remove('active', 'playing', 'analyzing');
  emptyState.hidden = false;
  sourceTag.textContent = '等待選擇';
  analyzeButton.disabled = true;
  input.value = '';
  document.querySelector('#analyzer').scrollIntoView({behavior:'smooth'});
});

document.querySelector('#copyButton').addEventListener('click', async () => {
  const summary = `PoseCraft AI 動作分析\n動作：${poseNames[poseSelect.value]}\n完成度：84\n對稱性：88｜展示效果：82｜穩定控制：91｜視覺比例：79\n重點：右肘建議再提高約 4°。\n註：此為產品示範用影像估計，非正式裁判評分或肌肉量測量。`;
  try { await navigator.clipboard.writeText(summary); showToast('分析摘要已複製'); }
  catch { showToast('無法使用剪貼簿，請手動複製'); }
});
