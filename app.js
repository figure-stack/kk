/**
 * =========================================================================
 * f1 222 - Infinity Slide Pro | Frontend Core Logic (Vanilla JavaScript)
 * =========================================================================
 */

// ==========================================
// 1. สถานะระบบและตัวแปรหลัก (State Variables)
// ==========================================
let slidesData = [];
let dbSettings = {
  gasUrl: localStorage.getItem('isp_gas_url') || '',
  tgToken: localStorage.getItem('isp_tg_token') || '',
  tgChat: localStorage.getItem('isp_tg_chat') || '',
  driveId: localStorage.getItem('isp_drive_id') || ''
};
let mockMode = !dbSettings.gasUrl;
let isAdmin = sessionStorage.getItem('isp_admin') === 'true';
let activeSlideIndex = 0;
let slideObserver = null;

// ==========================================
// 2. ข้อมูลจำลอง (Mock Data)
// ==========================================
const MOCK_DATA = [
  {
    id: "1",
    title: "Smart Farm AI",
    student: "ด.ช. สมหมาย ใจดี",
    content: "ระบบควบคุมฟาร์มอัจฉริยะด้วยปัญญาประดิษฐ์ (AI) และเซนเซอร์ IoT ตรวจวัดความชื้น อุณหภูมิ และสภาพดินแบบเรียลไทม์ พร้อมระบบรดน้ำและให้ปุ๋ยอัตโนมัติผ่านสมาร์ทโฟน",
    media: "https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=1200&q=80",
    skills: "Python, IoT, TensorFlow, Arduino",
    link: "https://example.com/smart-farm"
  },
  {
    id: "2",
    title: "Health App",
    student: "ด.ญ. สมศรี มีสุข",
    content: "แอปพลิเคชันแจ้งเตือนการทานยาและบันทึกค่าชีพจรส่วนบุคคล วิเคราะห์แนวโน้มสุขภาพเบื้องต้น เชื่อมต่อข้อมูลระหว่างผู้สูงอายุและครอบครัวแบบเรียลไทม์",
    media: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
    skills: "React Native, Node.js, Firebase",
    link: "https://example.com/health-app"
  },
  {
    id: "3",
    title: "Space Game 3D",
    student: "นาย เรียนดี เก่งกล้า",
    content: "เกมท่องอวกาศเพื่อการเรียนรู้ดาราศาสตร์สามมิติ จำลองแรงโน้มถ่วงและวิถีการโคจรของดาวเคราะห์ พัฒนาด้วย Unity พร้อมกราฟิกเอฟเฟกต์สวยงามสมจริง",
    media: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    skills: "Unity, C#, Blender 3D",
    link: "https://example.com/space-game"
  }
];

// Fallback Placeholder image
const PLACEHOLDER_IMG = "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80";

// ==========================================
// 3. เริ่มต้นระบบเมื่อโหลด DOM (Initialization)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // 1. เติมค่าการตั้งค่าเดิมลงใน DB Form
  const inputGasUrl = document.getElementById('setting-gas-url');
  const inputTgToken = document.getElementById('setting-tg-token');
  const inputTgChat = document.getElementById('setting-tg-chat');
  const inputDriveId = document.getElementById('setting-drive-id');

  if (inputGasUrl) inputGasUrl.value = dbSettings.gasUrl;
  if (inputTgToken) inputTgToken.value = dbSettings.tgToken;
  if (inputTgChat) inputTgChat.value = dbSettings.tgChat;
  if (inputDriveId) inputDriveId.value = dbSettings.driveId;

  // อัปเดตป้ายบอกโหมดใน Navbar / Hero
  updateModeBadge();

  // 2. โหลดข้อมูลผลงาน
  loadData();

  // 3. จัดการ Loading Screen
  setTimeout(() => {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('opacity-0');
      setTimeout(() => {
        loadingScreen.classList.add('hidden');
      }, 500);
    }
  }, 1000);

  // ผูก Event Listeners ทั้งหมด
  initEventListeners();
});

/**
 * อัปเดตป้ายสถานะโหมด (Mock Mode หรือ Live Mode Google Sheets)
 */
function updateModeBadge() {
  const modeBadge = document.getElementById('mode-indicator');
  if (modeBadge) {
    if (mockMode) {
      modeBadge.innerHTML = `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30"><i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Mock Data Mode</span>`;
    } else {
      modeBadge.innerHTML = `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"><i data-lucide="database" class="w-3.5 h-3.5"></i> Live Sheets Connected</span>`;
    }
  }
}

// ==========================================
// 4. ฟังก์ชันโหลดข้อมูล (loadData)
// ==========================================
async function loadData() {
  if (mockMode) {
    slidesData = [...MOCK_DATA];
    renderHome();
    renderAdmin();
    updateModeBadge();
    return;
  }

  try {
    const endpoint = `${dbSettings.gasUrl}?action=getSlides&_t=${Date.now()}`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    if (data && data.slides && Array.isArray(data.slides)) {
      slidesData = data.slides.length > 0 ? data.slides : [...MOCK_DATA];
    } else {
      slidesData = [...MOCK_DATA];
    }

    renderHome();
    renderAdmin();
    updateModeBadge();
  } catch (error) {
    console.error('Error fetching Google Apps Script data:', error);
    alert('ไม่สามารถเชื่อมต่อ Google Apps Script ได้ (ระบบจะสลับมาใช้ Mock Data ชั่วคราว)\n\nข้อแนะนำ: ตรวจสอบ Web App URL และการตั้งค่าสิทธิ์ให้เป็น Anyone (ทุกคน)');
    mockMode = true;
    slidesData = [...MOCK_DATA];
    renderHome();
    renderAdmin();
    updateModeBadge();
  }
}

// ==========================================
// 5. แสดงผลหน้าหลัก (renderHome)
// ==========================================
function renderHome() {
  const homeCount = document.getElementById('home-count');
  if (homeCount) {
    homeCount.textContent = `${slidesData.length} รายการ`;
  }

  // อัปเดตรูป Hero Image จากผลงานชิ้นแรก
  const heroImg = document.getElementById('hero-img');
  if (heroImg) {
    const firstMedia = (slidesData.length > 0 && slidesData[0].media) ? slidesData[0].media : PLACEHOLDER_IMG;
    heroImg.src = firstMedia;
    heroImg.onerror = () => { heroImg.src = PLACEHOLDER_IMG; };
  }

  // เรนเดอร์การ์ดใน Portfolio Grid
  const grid = document.getElementById('portfolio-grid');
  if (!grid) return;

  if (slidesData.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center text-gray-400 glass-card rounded-2xl p-8">
        <i data-lucide="inbox" class="w-12 h-12 mx-auto mb-3 text-purple-400"></i>
        <p class="text-lg font-medium text-white">ยังไม่มีผลงานในระบบ</p>
        <p class="text-sm text-gray-400 mt-1">เข้าสู่ระบบแอดมินเพื่อเพิ่มผลงานชิ้นแรก</p>
      </div>
    `;
  } else {
    grid.innerHTML = slidesData.map((item, index) => {
      const isVideo = isVideoUrl(item.media);
      const skillsArray = (item.skills || '').split(',').map(s => s.trim()).filter(Boolean);

      return `
        <div id="portfolio-card-${index}" onclick="openViewer(${index})" class="glass-card rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:-translate-y-2 hover:border-purple-500/50 hover:shadow-2xl flex flex-col justify-between">
          <div class="relative aspect-video bg-black/40 overflow-hidden">
            ${isVideo ? `
              <div class="w-full h-full flex items-center justify-center bg-purple-950/40">
                <i data-lucide="video" class="w-12 h-12 text-purple-300"></i>
              </div>
            ` : `
              <img src="${item.media || PLACEHOLDER_IMG}" alt="${escapeHtml(item.title)}" onerror="this.src='${PLACEHOLDER_IMG}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
            `}
            <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]">
              <div class="w-14 h-14 rounded-full bg-purple-600/80 text-white flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform duration-300">
                <i data-lucide="play-circle" class="w-8 h-8 text-cyan-200"></i>
              </div>
            </div>
            <div class="absolute top-3 left-3">
              <span class="px-2.5 py-1 rounded-full text-xs font-mono bg-black/60 backdrop-blur-md text-white/90 border border-white/10">#${index + 1}</span>
            </div>
          </div>

          <div class="p-5 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="font-bold text-white text-lg line-clamp-1 group-hover:text-purple-300 transition-colors">${escapeHtml(item.title || 'ไม่มีชื่อผลงาน')}</h3>
              <p class="text-sm text-purple-300 font-medium mt-1 flex items-center gap-1.5">
                <i data-lucide="user" class="w-3.5 h-3.5 text-purple-400"></i>
                ${escapeHtml(item.student || 'ไม่ระบุผู้จัดทำ')}
              </p>
              <p class="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">${escapeHtml(item.content || 'ไม่มีคำอธิบาย')}</p>
            </div>

            <div class="mt-4 pt-3 border-t border-white/5 flex flex-wrap gap-1.5">
              ${skillsArray.length > 0 ? skillsArray.map(skill => `
                <span class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/5 text-gray-300 border border-white/10">${escapeHtml(skill)}</span>
              `).join('') : '<span class="text-[11px] text-gray-500">ทั่วไป</span>'}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  if (window.lucide && window.lucide.createIcons) {
    window.lucide.createIcons();
  }
}

// ==========================================
// 6. ระบบนำเสนอเต็มจอ (Viewer Mode)
// ==========================================
function openViewer(startIndex = 0) {
  const viewer = document.getElementById('viewer-view');
  const slidesWrapper = document.getElementById('slides-wrapper');
  const slideNav = document.getElementById('slide-nav');

  if (!viewer || !slidesWrapper) return;

  if (slidesData.length === 0) {
    alert('ไม่มีผลงานสำหรับเปิดดูสไลด์');
    return;
  }

  // ล็อค Scroll ของบอดี้
  document.body.style.overflow = 'hidden';

  // แสดง Viewer View
  viewer.classList.remove('hidden');
  viewer.classList.add('flex');

  // เรนเดอร์สไลด์ทั้งหมด
  slidesWrapper.innerHTML = slidesData.map((item, index) => {
    const isVideo = isVideoUrl(item.media);
    const skillsArray = (item.skills || '').split(',').map(s => s.trim()).filter(Boolean);

    return `
      <section id="slide-${index}" data-index="${index}" class="slide-section w-full min-h-screen flex items-center justify-center p-4 md:p-8 snap-center">
        <div class="glass-card max-w-6xl w-full h-[88vh] md:h-[85vh] rounded-3xl overflow-hidden flex flex-col md:flex-row border border-white/10 shadow-2xl relative">
          
          <!-- ฝั่งซ้าย: Media (60%) -->
          <div class="w-full md:w-[60%] h-[42%] md:h-full bg-black/60 flex items-center justify-center relative overflow-hidden p-2">
            ${isVideo ? `
              <video src="${item.media}" controls class="w-full h-full object-contain rounded-2xl" poster="${PLACEHOLDER_IMG}"></video>
            ` : `
              <img src="${item.media || PLACEHOLDER_IMG}" alt="${escapeHtml(item.title)}" onerror="this.src='${PLACEHOLDER_IMG}'" class="w-full h-full object-contain rounded-2xl" />
            `}
          </div>

          <!-- ฝั่งขวา: รายละเอียดผลงาน (40%) -->
          <div class="w-full md:w-[40%] h-[58%] md:h-full p-6 md:p-10 flex flex-col justify-between overflow-y-auto bg-gradient-to-b from-white/[0.04] to-transparent">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-purple-600/30 text-purple-300 border border-purple-500/30">
                  SLIDE #${index + 1}
                </span>
                <span class="text-xs text-gray-400 font-mono">INFINITY SLIDE PRO</span>
              </div>

              <h2 class="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-2 leading-tight tracking-tight">${escapeHtml(item.title || 'ไม่มีชื่อผลงาน')}</h2>
              
              <div class="flex items-center gap-2 text-base md:text-lg font-medium text-cyan-300 mb-4">
                <i data-lucide="user-check" class="w-5 h-5 text-cyan-400"></i>
                <span>${escapeHtml(item.student || 'ไม่ระบุผู้จัดทำ')}</span>
              </div>

              <div class="w-12 h-1 bg-purple-500 rounded-full mb-6"></div>

              <div class="text-gray-300 text-sm md:text-base leading-relaxed mb-6 max-h-[30vh] overflow-y-auto pr-2 custom-scrollbar">
                ${escapeHtml(item.content || 'ไม่มีคำอธิบาย')}
              </div>
            </div>

            <div>
              <!-- Badge ทักษะ -->
              <div class="mb-5">
                <p class="text-xs uppercase text-gray-400 tracking-wider mb-2 font-semibold">ทักษะที่ใช้ (Skills)</p>
                <div class="flex flex-wrap gap-2">
                  ${skillsArray.length > 0 ? skillsArray.map(skill => `
                    <span class="px-3 py-1 rounded-lg text-xs font-semibold bg-purple-950/40 border border-purple-500/30 text-purple-200">${escapeHtml(skill)}</span>
                  `).join('') : '<span class="text-xs text-gray-500">ไม่ได้ระบุทักษะ</span>'}
                </div>
              </div>

              <!-- ลิงก์ผลงานเต็ม -->
              ${item.link && item.link !== '#' ? `
                <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="glass-btn w-full py-3.5 px-6 rounded-xl font-semibold text-cyan-300 hover:text-white flex items-center justify-center gap-2 shadow-lg transition-all hover:bg-cyan-500/20 border-cyan-500/30">
                  <span>ดูผลงานเต็ม (External Link)</span>
                  <i data-lucide="external-link" class="w-4 h-4"></i>
                </a>
              ` : `
                <div class="text-xs text-gray-500 text-center py-2">ไม่มีลิงก์เพิ่มเติม</div>
              `}
            </div>

          </div>
        </div>
      </section>
    `;
  }).join('');

  // เรนเดอร์จุดนำทาง (Dots Navigation)
  if (slideNav) {
    slideNav.innerHTML = slidesData.map((_, i) => `
      <button id="dot-btn-${i}" onclick="scrollToSlide(${i})" title="สไลด์ที่ ${i + 1}" aria-label="Slide ${i + 1}" class="w-3 h-3 rounded-full bg-white/20 transition-all duration-300 hover:bg-white/60 ${i === startIndex ? 'bg-white scale-150 shadow-md shadow-white/50' : ''}"></button>
    `).join('');
  }

  if (window.lucide && window.lucide.createIcons) {
    window.lucide.createIcons();
  }

  setupObserver();

  // Scroll ไปยังสไลด์ที่ต้องการ
  setTimeout(() => {
    scrollToSlide(startIndex);
  }, 100);
}

/**
 * ตั้งค่า IntersectionObserver สำหรับตรวจจับสไลด์ที่กำลังแสดง
 */
function setupObserver() {
  if (slideObserver) {
    slideObserver.disconnect();
  }

  const sections = document.querySelectorAll('.slide-section');
  const counter = document.getElementById('viewer-counter');

  slideObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const index = parseInt(entry.target.getAttribute('data-index'), 10);
        if (!isNaN(index)) {
          activeSlideIndex = index;

          // อัปเดตตัวนับสไลด์ (X / Y)
          if (counter) {
            counter.textContent = `${activeSlideIndex + 1} / ${slidesData.length}`;
          }

          // อัปเดตไฮไลท์จุดนำทาง
          slidesData.forEach((_, i) => {
            const dot = document.getElementById(`dot-btn-${i}`);
            if (dot) {
              if (i === activeSlideIndex) {
                dot.className = "w-3 h-3 rounded-full bg-white scale-150 shadow-lg shadow-white/50 transition-all duration-300";
              } else {
                dot.className = "w-3 h-3 rounded-full bg-white/20 hover:bg-white/50 transition-all duration-300";
              }
            }
          });
        }
      }
    });
  }, {
    root: document.getElementById('viewer-view'),
    threshold: 0.5
  });

  sections.forEach(section => slideObserver.observe(section));
}

/**
 * เลื่อนไปยังสไลด์ index
 */
function scrollToSlide(index) {
  const target = document.getElementById(`slide-${index}`);
  const viewer = document.getElementById('viewer-view');
  if (target && viewer) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

/**
 * ปิด Viewer Mode
 */
function closeViewer() {
  const viewer = document.getElementById('viewer-view');
  if (viewer) {
    viewer.classList.remove('flex');
    viewer.classList.add('hidden');
  }
  document.body.style.overflow = 'auto';
  if (slideObserver) {
    slideObserver.disconnect();
  }
}

// ==========================================
// 7. ระบบผู้ดูแลและหน้า Admin Dashboard
// ==========================================
function showHomeView() {
  const homeView = document.getElementById('home-view');
  const adminView = document.getElementById('admin-view');

  if (homeView) homeView.classList.remove('hidden');
  if (adminView) {
    adminView.classList.add('hidden');
    adminView.classList.remove('flex');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAdminView() {
  if (!isAdmin) {
    const loginModal = document.getElementById('login-modal');
    if (loginModal) {
      loginModal.classList.remove('hidden');
      loginModal.classList.add('flex');
      const userInput = document.getElementById('login-user');
      if (userInput) userInput.focus();
    }
    return;
  }

  const homeView = document.getElementById('home-view');
  const adminView = document.getElementById('admin-view');

  if (homeView) homeView.classList.add('hidden');
  if (adminView) {
    adminView.classList.remove('hidden');
    adminView.classList.add('flex');
  }

  renderAdmin();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAdmin() {
  const statTotal = document.getElementById('stat-total');
  const statMode = document.getElementById('stat-mode');
  const adminTbody = document.getElementById('admin-tbody');

  if (statTotal) statTotal.textContent = slidesData.length;
  if (statMode) {
    statMode.textContent = mockMode ? 'Mock Data' : 'Google Sheets';
  }

  if (!adminTbody) return;

  if (slidesData.length === 0) {
    adminTbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-center py-12 text-gray-400">
          <i data-lucide="inbox" class="w-10 h-10 mx-auto mb-2 text-purple-400"></i>
          ยังไม่มีผลงานในระบบ กดปุ่ม "เพิ่มผลงาน" ด้านบนเพื่อเพิ่มรายการใหม่
        </td>
      </tr>
    `;
  } else {
    adminTbody.innerHTML = slidesData.map((item, index) => {
      const isVideo = isVideoUrl(item.media);
      return `
        <tr class="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
          <td class="py-4 px-6 w-32">
            <div class="w-20 h-12 rounded-lg bg-black/50 overflow-hidden flex items-center justify-center border border-white/10">
              ${isVideo ? `
                <i data-lucide="video" class="w-6 h-6 text-purple-300"></i>
              ` : `
                <img src="${item.media || PLACEHOLDER_IMG}" alt="${escapeHtml(item.title)}" onerror="this.src='${PLACEHOLDER_IMG}'" class="w-full h-full object-cover" />
              `}
            </div>
          </td>
          <td class="py-4 px-6">
            <div class="font-bold text-white text-base">${escapeHtml(item.title || 'ไม่มีชื่อผลงาน')}</div>
            <div class="text-xs text-purple-300 font-medium flex items-center gap-1.5 mt-0.5">
              <i data-lucide="user" class="w-3.5 h-3.5"></i>
              <span>${escapeHtml(item.student || 'ไม่ระบุผู้จัดทำ')}</span>
            </div>
            ${item.skills ? `
              <div class="text-[11px] text-gray-400 mt-1">🛠 ทักษะ: ${escapeHtml(item.skills)}</div>
            ` : ''}
          </td>
          <td class="py-4 px-6 text-right whitespace-nowrap">
            <div class="flex items-center justify-end gap-2">
              <button id="btn-edit-${index}" onclick="editSlide(${index})" class="glass-btn p-2 rounded-lg text-cyan-300 hover:bg-cyan-500/20 hover:text-white transition-all" title="แก้ไขผลงาน" aria-label="Edit Slide ${index + 1}">
                <i data-lucide="edit-3" class="w-4 h-4"></i>
              </button>
              <button id="btn-delete-${index}" onclick="deleteSlide(${index})" class="glass-btn p-2 rounded-lg text-rose-300 hover:bg-rose-500/20 hover:text-white transition-all" title="ลบผลงาน" aria-label="Delete Slide ${index + 1}">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  if (window.lucide && window.lucide.createIcons) {
    window.lucide.createIcons();
  }
}

// ==========================================
// 8. การจัดการฟอร์มเพิ่ม/แก้ไขผลงาน (Slide CRUD)
// ==========================================
function openAddSlideModal() {
  const form = document.getElementById('slide-form');
  const modal = document.getElementById('slide-modal');
  const modalTitle = document.getElementById('slide-modal-title');

  if (form) form.reset();
  const formId = document.getElementById('form-id');
  if (formId) formId.value = '';

  if (modalTitle) modalTitle.textContent = 'เพิ่มผลงาน / สไลด์ใหม่';
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const titleInput = document.getElementById('form-title');
    if (titleInput) titleInput.focus();
  }
}

function editSlide(index) {
  const item = slidesData[index];
  if (!item) return;

  const modal = document.getElementById('slide-modal');
  const modalTitle = document.getElementById('slide-modal-title');

  document.getElementById('form-id').value = item.id || '';
  document.getElementById('form-title').value = item.title || '';
  document.getElementById('form-student').value = item.student || '';
  document.getElementById('form-content').value = item.content || '';
  document.getElementById('form-media').value = item.media || '';
  document.getElementById('form-skills').value = item.skills || '';
  document.getElementById('form-link').value = item.link || '';

  if (modalTitle) modalTitle.textContent = 'แก้ไขผลงาน / สไลด์';
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeSlideModal() {
  const modal = document.getElementById('slide-modal');
  if (modal) {
    modal.classList.remove('flex');
    modal.classList.add('hidden');
  }
}

async function deleteSlide(index) {
  const item = slidesData[index];
  if (!item) return;

  const confirmDelete = confirm(`ยืนยันการลบผลงาน "${item.title || 'ชิ้นนี้'}" หรือไม่?`);
  if (!confirmDelete) return;

  if (mockMode) {
    slidesData.splice(index, 1);
    renderHome();
    renderAdmin();
    return;
  }

  // Live Mode: ส่ง POST action=deleteSlide
  try {
    const payload = {
      id: item.id
    };
    const response = await fetch(`${dbSettings.gasUrl}?action=deleteSlide`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (result.status === 'success') {
      alert('ลบผลงานเรียบร้อย');
      loadData();
    } else {
      throw new Error(result.message || 'Error deleting');
    }
  } catch (err) {
    console.error('Delete error:', err);
    // Local fallback removal
    slidesData.splice(index, 1);
    renderHome();
    renderAdmin();
    alert('ลบข้อมูลในหน้าจอแล้ว (ระบบ Live Sheet: ' + (err.message || 'ดำเนินการแล้ว') + ')');
  }
}

// ==========================================
// 9. ผูก Event Listeners ทั้งหมด
// ==========================================
function initEventListeners() {
  // 1. Navigation Buttons
  const btnLogo = document.getElementById('btn-logo');
  if (btnLogo) btnLogo.addEventListener('click', showHomeView);

  const btnPlayAll = document.getElementById('btn-play-all');
  if (btnPlayAll) btnPlayAll.addEventListener('click', () => openViewer(0));

  const btnHeroPlay = document.getElementById('btn-hero-play');
  if (btnHeroPlay) btnHeroPlay.addEventListener('click', () => openViewer(0));

  const btnCloseViewer = document.getElementById('btn-close-viewer');
  if (btnCloseViewer) btnCloseViewer.addEventListener('click', closeViewer);

  // 2. Admin View Buttons
  const btnOpenLogin = document.getElementById('btn-open-login');
  if (btnOpenLogin) btnOpenLogin.addEventListener('click', showAdminView);

  const btnAddSlide = document.getElementById('btn-add-slide');
  if (btnAddSlide) btnAddSlide.addEventListener('click', openAddSlideModal);

  const btnViewSite = document.getElementById('btn-view-site');
  if (btnViewSite) btnViewSite.addEventListener('click', showHomeView);

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      sessionStorage.removeItem('isp_admin');
      isAdmin = false;
      showHomeView();
    });
  }

  // 3. Login Modal
  const closeLoginModal = document.getElementById('close-login-modal');
  const loginModal = document.getElementById('login-modal');
  if (closeLoginModal && loginModal) {
    closeLoginModal.addEventListener('click', () => {
      loginModal.classList.remove('flex');
      loginModal.classList.add('hidden');
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const pass = document.getElementById('login-pass')?.value;
      if (pass === '1234') {
        sessionStorage.setItem('isp_admin', 'true');
        isAdmin = true;
        loginModal.classList.remove('flex');
        loginModal.classList.add('hidden');
        showAdminView();
      } else {
        alert('รหัสผ่านไม่ถูกต้อง (ใบ้: 1234)');
      }
    });
  }

  // 4. DB Settings Modal
  const btnOpenDbModal = document.getElementById('btn-open-db-modal');
  const dbModal = document.getElementById('db-modal');
  const closeDbModal = document.getElementById('close-db-modal');

  if (btnOpenDbModal && dbModal) {
    btnOpenDbModal.addEventListener('click', () => {
      dbModal.classList.remove('hidden');
      dbModal.classList.add('flex');
    });
  }

  if (closeDbModal && dbModal) {
    closeDbModal.addEventListener('click', () => {
      dbModal.classList.remove('flex');
      dbModal.classList.add('hidden');
    });
  }

  const dbForm = document.getElementById('db-form');
  if (dbForm) {
    dbForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const gasUrl = document.getElementById('setting-gas-url')?.value.trim() || '';
      const tgToken = document.getElementById('setting-tg-token')?.value.trim() || '';
      const tgChat = document.getElementById('setting-tg-chat')?.value.trim() || '';
      const driveId = document.getElementById('setting-drive-id')?.value.trim() || '';

      localStorage.setItem('isp_gas_url', gasUrl);
      localStorage.setItem('isp_tg_token', tgToken);
      localStorage.setItem('isp_tg_chat', tgChat);
      localStorage.setItem('isp_drive_id', driveId);

      alert('บันทึกการตั้งค่าฐานข้อมูลเรียบร้อย ระบบจะโหลดข้อมูลใหม่');
      location.reload();
    });
  }

  const btnClearDb = document.getElementById('btn-clear-db');
  if (btnClearDb) {
    btnClearDb.addEventListener('click', () => {
      localStorage.removeItem('isp_gas_url');
      localStorage.removeItem('isp_tg_token');
      localStorage.removeItem('isp_tg_chat');
      localStorage.removeItem('isp_drive_id');
      alert('รีเซ็ตเป็นโหมด Mock Data เรียบร้อย');
      location.reload();
    });
  }

  // 5. Slide Form Modal
  const closeSlideModalBtn = document.getElementById('close-slide-modal');
  const btnCancelSlide = document.getElementById('btn-cancel-slide');
  if (closeSlideModalBtn) closeSlideModalBtn.addEventListener('click', closeSlideModal);
  if (btnCancelSlide) btnCancelSlide.addEventListener('click', closeSlideModal);

  const slideForm = document.getElementById('slide-form');
  if (slideForm) {
    slideForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('btn-save-slide');
      const originalText = saveBtn ? saveBtn.innerHTML : '';
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span class="inline-flex items-center gap-2"><i data-lucide="loader" class="w-4 h-4 animate-spin"></i> กำลังบันทึก...</span>`;
        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
      }

      const formId = document.getElementById('form-id')?.value || Date.now().toString();
      const newSlide = {
        id: formId,
        title: document.getElementById('form-title')?.value || '',
        student: document.getElementById('form-student')?.value || '',
        content: document.getElementById('form-content')?.value || '',
        media: document.getElementById('form-media')?.value || '',
        skills: document.getElementById('form-skills')?.value || '',
        link: document.getElementById('form-link')?.value || '',
        tgToken: dbSettings.tgToken,
        tgChat: dbSettings.tgChat
      };

      if (mockMode) {
        const existingIndex = slidesData.findIndex(s => String(s.id) === String(formId));
        if (existingIndex >= 0) {
          slidesData[existingIndex] = newSlide;
        } else {
          slidesData.unshift(newSlide);
        }
        renderHome();
        renderAdmin();
        closeSlideModal();
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalText;
        }
        return;
      }

      // Live Mode: ส่ง POST Request ไปยัง Google Apps Script
      try {
        const response = await fetch(`${dbSettings.gasUrl}?action=saveSlide`, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(newSlide)
        });

        const result = await response.json();
        if (result.status === 'success') {
          alert('บันทึกข้อมูลผลงานลง Google Sheets สำเร็จ!');
          await loadData();
          closeSlideModal();
        } else {
          throw new Error(result.message || 'บันทึกล้มเหลว');
        }
      } catch (err) {
        console.error('Save slide error:', err);
        // Fallback local update
        const existingIndex = slidesData.findIndex(s => String(s.id) === String(formId));
        if (existingIndex >= 0) {
          slidesData[existingIndex] = newSlide;
        } else {
          slidesData.unshift(newSlide);
        }
        renderHome();
        renderAdmin();
        closeSlideModal();
        alert('บันทึกในระบบหน้าเว็บเรียบร้อย (แจ้งเตือน Google Sheet: ' + (err.message || 'ตรวจสอบการตั้งค่า CORS / Apps Script Web App') + ')');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalText;
        }
      }
    });
  }

  // Keyboard navigation for Viewer mode
  window.addEventListener('keydown', (e) => {
    const viewer = document.getElementById('viewer-view');
    if (!viewer || viewer.classList.contains('hidden')) return;

    if (e.key === 'Escape') {
      closeViewer();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      if (activeSlideIndex < slidesData.length - 1) {
        scrollToSlide(activeSlideIndex + 1);
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      if (activeSlideIndex > 0) {
        scrollToSlide(activeSlideIndex - 1);
      }
    }
  });

  // Modal helpers for GAS code guide
  const btnOpenGasGuide = document.getElementById('btn-open-gas-guide');
  const gasModal = document.getElementById('gas-guide-modal');
  const closeGasModal = document.getElementById('close-gas-modal');
  const btnCopyGasCode = document.getElementById('btn-copy-gas-code');

  if (btnOpenGasGuide && gasModal) {
    btnOpenGasGuide.addEventListener('click', () => {
      gasModal.classList.remove('hidden');
      gasModal.classList.add('flex');
    });
  }

  if (closeGasModal && gasModal) {
    closeGasModal.addEventListener('click', () => {
      gasModal.classList.remove('flex');
      gasModal.classList.add('hidden');
    });
  }

  if (btnCopyGasCode) {
    btnCopyGasCode.addEventListener('click', () => {
      const codeText = document.getElementById('gas-code-content')?.textContent;
      if (codeText) {
        navigator.clipboard.writeText(codeText).then(() => {
          btnCopyGasCode.innerHTML = `<i data-lucide="check" class="w-4 h-4 text-emerald-400"></i> คัดลอกสำเร็จ!`;
          if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
          setTimeout(() => {
            btnCopyGasCode.innerHTML = `<i data-lucide="copy" class="w-4 h-4"></i> คัดลอกโค้ด Code.gs`;
            if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
          }, 2000);
        });
      }
    });
  }
}

// ==========================================
// 10. ฟังก์ชันตัวช่วยทั่วไป (Helpers)
// ==========================================
function isVideoUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  return lower.includes('.mp4') || lower.includes('.webm') || lower.includes('.ogg') || lower.includes('youtube.com') || lower.includes('youtu.be');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
