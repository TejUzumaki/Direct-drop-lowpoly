'use strict';
/* ============================================================
   LAYOUT EDITOR SYSTEM
============================================================ */
const customEls = ['fireBtn', 'jumpBtn', 'crouchBtn', 'reloadBtn', 'scopeBtn', 'sprintBtn', 'switchBtn', 'minimap', 'topLeftHud', 'playerCountTop', 'joystickBase'];
let activeEditEl = null;
let editMode = false;
let dragEditEl = null, editOffsetX = 0, editOffsetY = 0;

function loadLayout() {
  try {
    const saved = localStorage.getItem('warzoneLayout');
    if(!saved) return;
    const layout = JSON.parse(saved);
    customEls.forEach(id => {
      const el = document.getElementById(id);
      if(layout[id]) {
        el.style.left = layout[id].x + 'px';
        el.style.top = layout[id].y + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        el.style.transform = `scale(${layout[id].scale})`;
        el.style.transformOrigin = layout[id].origin || 'center center';
      }
    });
  } catch(e) { console.error("Layout load failed", e); }
}

function saveLayout() {
  const layout = {};
  customEls.forEach(id => {
    const el = document.getElementById(id);
    const rect = el.getBoundingClientRect();
    const scaleMatch = el.style.transform.match(/scale\(([^)]+)\)/);
    layout[id] = {
      x: rect.left,
      y: rect.top,
      scale: scaleMatch ? parseFloat(scaleMatch[1]) : 1,
      origin: el.style.transformOrigin || 'center center'
    };
  });
  localStorage.setItem('warzoneLayout', JSON.stringify(layout));
  alert('Layout Saved!');
  exitEditMode();
}

function resetLayout() {
  localStorage.removeItem('warzoneLayout');
  customEls.forEach(id => {
    const el = document.getElementById(id);
    el.style.left = '';
    el.style.top = '';
    el.style.right = '';
    el.style.bottom = '';
    el.style.transform = '';
  });
  alert('Layout Reset to Default!');
}

function enterEditMode() {
  editMode = true;
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('touchControls').style.display = 'block';
  document.getElementById('editModal').style.display = 'flex';
  document.getElementById('playerCountTop').style.display = 'block';
  document.body.classList.add('editing');
  customEls.forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('mousedown', startDragEdit);
    el.addEventListener('touchstart', startDragEdit, {passive: false});
  });
}

function exitEditMode() {
  editMode = false;
  document.getElementById('editModal').style.display = 'none';
  document.body.classList.remove('editing');
  document.getElementById('hud').style.display = 'none';
  document.getElementById('touchControls').style.display = 'none';
  document.getElementById('startScreen').style.display = 'flex';
  customEls.forEach(id => {
    const el = document.getElementById(id);
    el.removeEventListener('mousedown', startDragEdit);
    el.removeEventListener('touchstart', startDragEdit);
  });
}

function startDragEdit(e) {
  e.preventDefault();
  const t = e.touches ? e.touches[0] : e;
  dragEditEl = e.currentTarget;
  activeEditEl = dragEditEl.id;
  document.getElementById('editActiveEl').textContent = activeEditEl;
  const rect = dragEditEl.getBoundingClientRect();
  editOffsetX = t.clientX - rect.left;
  editOffsetY = t.clientY - rect.top;
  window.addEventListener('touchmove', dragMoveEdit, {passive: false});
  window.addEventListener('mousemove', dragMoveEdit);
  window.addEventListener('touchend', endDragEdit);
  window.addEventListener('mouseup', endDragEdit);
}

function dragMoveEdit(e) {
  if(!dragEditEl) return;
  e.preventDefault();
  const t = e.touches ? e.touches[0] : e;
  dragEditEl.style.left = (t.clientX - editOffsetX) + 'px';
  dragEditEl.style.top = (t.clientY - editOffsetY) + 'px';
  dragEditEl.style.right = 'auto';
  dragEditEl.style.bottom = 'auto';
}

function endDragEdit() {
  dragEditEl = null;
  window.removeEventListener('touchmove', dragMoveEdit);
  window.removeEventListener('mousemove', dragMoveEdit);
  window.removeEventListener('touchend', endDragEdit);
  window.removeEventListener('mouseup', endDragEdit);
}

window.changeSize = function(delta) {
  if(!activeEditEl) return alert('Select an element first by tapping it.');
  const el = document.getElementById(activeEditEl);
  const curScale = (el.style.transform.match(/scale\(([^)]+)\)/) || [])[1] || 1;
  let newScale = parseFloat(curScale) + delta;
  newScale = Math.max(0.5, Math.min(2.5, newScale));
  el.style.transform = `scale(${newScale})`;
};

document.getElementById('layoutBtn').addEventListener('click', enterEditMode);
document.querySelector('.edit-btn.save').addEventListener('click', saveLayout);
document.querySelector('.edit-btn.reset').addEventListener('click', resetLayout);

// Help Modal Logic
const helpModal = document.getElementById('helpModal');
document.getElementById('helpBtn').addEventListener('click', () => helpModal.style.display = 'flex');
document.getElementById('closeHelpBtn').addEventListener('click', () => helpModal.style.display = 'none');

