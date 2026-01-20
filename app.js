// Prompt Library App with 5-star rating

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('prompt-form');
  const titleInput = document.getElementById('prompt-title');
  const contentInput = document.getElementById('prompt-content');
  const promptsList = document.getElementById('prompts-list');

  function getPrompts() {
    const prompts = localStorage.getItem('prompts');
    return prompts ? JSON.parse(prompts) : [];
  }

  function savePrompts(prompts) {
    localStorage.setItem('prompts', JSON.stringify(prompts));
  }

  function generateId() {
    return (
      'p-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 7)
    );
  }

  // --- Metadata utilities ---
  function isValidISODateString(s) {
    try {
      if (typeof s !== 'string') return false;
      const d = new Date(s);
      return !isNaN(d) && d.toISOString() === s;
    } catch (e) {
      return false;
    }
  }

  function estimateTokens(text, isCode) {
    try {
      if (typeof text !== 'string') throw new Error('Text must be a string');
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const chars = text.length;
      let min = 0.75 * words;
      let max = 0.25 * chars;
      if (isCode) {
        min *= 1.3;
        max *= 1.3;
      }
      min = Math.max(0, Math.round(min));
      max = Math.max(0, Math.round(max));
      const checkVal = Math.max(min, max);
      let confidence = 'low';
      if (checkVal < 1000) confidence = 'high';
      else if (checkVal <= 5000) confidence = 'medium';
      else confidence = 'low';
      return { min, max, confidence };
    } catch (e) {
      throw e;
    }
  }

  function validateModelName(name) {
    if (typeof name !== 'string' || !name.trim())
      throw new Error('Model name must be a non-empty string');
    if (name.length > 100)
      throw new Error('Model name must be at most 100 characters');
    return name.trim();
  }

  // trackModel per spec: (modelName, content)
  function trackModel(modelName, content) {
    try {
      const model = validateModelName(modelName);
      const createdAt = new Date().toISOString();
      // allow UI to set a temporary global flag for code detection
      const isCode = !!window.__forceIsCode;
      const tokenEstimate = estimateTokens(content, isCode);
      return { model, createdAt, updatedAt: createdAt, tokenEstimate };
    } catch (e) {
      throw e;
    }
  }

  function updateTimestamps(metadata) {
    try {
      if (!metadata || typeof metadata !== 'object')
        throw new Error('metadata must be an object');
      if (!isValidISODateString(metadata.createdAt))
        throw new Error('metadata.createdAt must be a valid ISO 8601 string');
      const updatedAt = new Date().toISOString();
      if (new Date(updatedAt) < new Date(metadata.createdAt))
        throw new Error('updatedAt must be >= createdAt');
      metadata.updatedAt = updatedAt;
      return metadata;
    } catch (e) {
      throw e;
    }
  }

  // --- Notes: persistence and helpers ---
  const NOTES_KEY = 'promptNotes_v1';

  function readAllNotesStorage() {
    try {
      return JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function loadNotes(promptId) {
    const all = readAllNotesStorage();
    return Array.isArray(all[promptId]) ? all[promptId] : [];
  }

  function saveNotesForPrompt(promptId, notes) {
    const all = readAllNotesStorage();
    all[promptId] = notes;
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(all));
      return true;
    } catch (err) {
      // graceful fallback: offer user to copy data
      alert(
        'Unable to save notes: storage quota exceeded. Your note text will be copied to clipboard so you can paste it elsewhere.'
      );
      try {
        navigator.clipboard &&
          navigator.clipboard.writeText(JSON.stringify(notes));
      } catch (e) {
        // ignore
      }
      return false;
    }
  }

  function makeNoteId() {
    return (
      'n-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 5)
    );
  }

  function ratePromptByIndex(index, value) {
    const prompts = getPrompts();
    const prompt = prompts[index];
    if (!prompt) return;
    const prev = prompt.userRating || 0;
    // If new rating
    if (!prev) {
      prompt.ratingCount = (prompt.ratingCount || 0) + 1;
      const prevTotal = (prompt.ratingAverage || 0) * (prompt.ratingCount - 1);
      prompt.ratingAverage = (prevTotal + value) / prompt.ratingCount;
    } else {
      // changed existing rating
      const total = (prompt.ratingAverage || 0) * (prompt.ratingCount || 1);
      prompt.ratingAverage = (total - prev + value) / (prompt.ratingCount || 1);
    }
    prompt.userRating = value;
    savePrompts(prompts);
    renderPrompts();
  }

  function createStarRatingElement(prompt, index) {
    const wrapper = document.createElement('div');
    wrapper.className = 'rating-wrapper';

    const stars = document.createElement('div');
    stars.className = 'stars';

    function updateVisual(hoverValue = 0) {
      const btns = stars.querySelectorAll('.star-button');
      btns.forEach((b) => {
        const v = parseInt(b.dataset.value, 10);
        const active =
          hoverValue > 0 ? v <= hoverValue : (prompt.userRating || 0) >= v;
        b.classList.toggle('filled', active);
      });
    }

    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'star-button';
      btn.innerHTML = '&#9733;';
      btn.dataset.value = i;
      btn.setAttribute('aria-label', `Rate ${i} out of 5`);
      btn.addEventListener('mouseenter', () => updateVisual(i));
      btn.addEventListener('mouseleave', () => updateVisual(0));
      btn.addEventListener('click', () => ratePromptByIndex(index, i));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ratePromptByIndex(index, i);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = btn.previousElementSibling;
          if (prev) prev.focus();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = btn.nextElementSibling;
          if (next) next.focus();
        } else if (/^[1-5]$/.test(e.key)) {
          ratePromptByIndex(index, parseInt(e.key, 10));
        }
      });
      stars.appendChild(btn);
    }

    // initial visual state
    updateVisual(0);

    const meta = document.createElement('div');
    meta.className = 'rating-meta';
    const avg = prompt.ratingAverage ? prompt.ratingAverage.toFixed(1) : '0.0';
    const cnt = prompt.ratingCount || 0;
    meta.textContent = `${avg} · ${cnt}`;

    wrapper.appendChild(stars);
    wrapper.appendChild(meta);
    return wrapper;
  }

  // Render notes UI for a prompt card into a container element
  function renderNotes(promptId, container) {
    container.innerHTML = '';
    const notes = loadNotes(promptId);

    const header = document.createElement('div');
    header.className = 'notes-header';
    const h = document.createElement('h4');
    h.textContent = 'Notes';
    header.appendChild(h);

    const addWrapper = document.createElement('div');
    addWrapper.className = 'note-add';

    const textarea = document.createElement('textarea');
    textarea.className = 'note-input';
    textarea.setAttribute('maxlength', '2000');
    textarea.setAttribute('aria-label', 'New note');

    const controls = document.createElement('div');
    controls.className = 'note-controls';

    const charCount = document.createElement('div');
    charCount.className = 'char-count';
    charCount.textContent = '2000';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'note-action primary';
    addBtn.textContent = 'Add Note';

    textarea.addEventListener('input', () => {
      const rem = 2000 - textarea.value.length;
      charCount.textContent = rem + ' chars left';
    });

    addBtn.addEventListener('click', () => {
      const text = textarea.value.trim();
      if (!text) return alert('Note cannot be empty.');
      if (text.length > 2000) return alert('Note exceeds 2000 characters.');
      const notes = loadNotes(promptId);
      const now = new Date().toISOString();
      const note = { id: makeNoteId(), text, createdAt: now, updatedAt: now };
      notes.unshift(note);
      if (saveNotesForPrompt(promptId, notes)) {
        textarea.value = '';
        charCount.textContent = '2000';
        renderNotes(promptId, container);
      }
    });

    controls.appendChild(charCount);
    controls.appendChild(addBtn);
    addWrapper.appendChild(textarea);
    addWrapper.appendChild(controls);

    container.appendChild(header);
    container.appendChild(addWrapper);

    // list existing notes
    const list = document.createElement('div');
    list.className = 'notes-list';
    notes.forEach((note) => {
      const nc = document.createElement('div');
      nc.className = 'note-card';

      const textEl = document.createElement('div');
      textEl.className = 'note-text';
      textEl.textContent = note.text;

      const meta = document.createElement('div');
      meta.className = 'note-meta';
      const created = new Date(note.createdAt).toLocaleString();
      const updated = new Date(note.updatedAt).toLocaleString();
      meta.textContent = `Created: ${created} · Updated: ${updated}`;

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.gap = '8px';
      btnRow.style.justifyContent = 'flex-end';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'note-action';
      editBtn.textContent = 'Edit';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'note-action danger';
      delBtn.textContent = 'Delete';

      btnRow.appendChild(editBtn);
      btnRow.appendChild(delBtn);

      nc.appendChild(textEl);
      nc.appendChild(meta);
      nc.appendChild(btnRow);

      // delete with confirmation
      delBtn.addEventListener('click', () => {
        if (!confirm('Delete this note?')) return;
        const current = loadNotes(promptId).filter((n) => n.id !== note.id);
        if (saveNotesForPrompt(promptId, current))
          renderNotes(promptId, container);
      });

      editBtn.addEventListener('click', () => {
        const editArea = document.createElement('textarea');
        editArea.className = 'note-input';
        editArea.value = note.text;
        editArea.setAttribute('maxlength', '2000');

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'note-action primary';
        saveBtn.textContent = 'Save';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'note-action';
        cancelBtn.textContent = 'Cancel';

        const editControls = document.createElement('div');
        editControls.className = 'note-controls';
        const editChar = document.createElement('div');
        editChar.className = 'char-count';
        editChar.textContent = 2000 - editArea.value.length + ' chars left';
        editArea.addEventListener('input', () => {
          editChar.textContent = 2000 - editArea.value.length + ' chars left';
        });
        editControls.appendChild(editChar);
        editControls.appendChild(saveBtn);
        editControls.appendChild(cancelBtn);

        nc.innerHTML = '';
        nc.appendChild(editArea);
        nc.appendChild(editControls);

        cancelBtn.addEventListener('click', () =>
          renderNotes(promptId, container)
        );

        saveBtn.addEventListener('click', () => {
          const newText = editArea.value.trim();
          if (!newText) return alert('Note cannot be empty.');
          if (newText.length > 2000)
            return alert('Note exceeds 2000 characters.');
          const all = loadNotes(promptId).map((n) => {
            if (n.id === note.id) {
              return {
                ...n,
                text: newText,
                updatedAt: new Date().toISOString(),
              };
            }
            return n;
          });
          if (saveNotesForPrompt(promptId, all)) {
            renderNotes(promptId, container);
          }
        });
      });

      list.appendChild(nc);
    });

    container.appendChild(list);
  }

  function renderPrompts() {
    const prompts = getPrompts()
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    promptsList.innerHTML = '';
    if (prompts.length === 0) {
      promptsList.innerHTML =
        '<p style="color:#b3bac5;text-align:center;">No prompts saved yet.</p>';
      return;
    }
    prompts.forEach((prompt, idx) => {
      const card = document.createElement('div');
      card.className = 'prompt-card';

      const title = document.createElement('div');
      title.className = 'prompt-title';
      title.textContent = prompt.title;

      const preview = document.createElement('div');
      preview.className = 'prompt-preview';
      preview.textContent = prompt.content.split(' ').slice(0, 8).join(' ');
      if (prompt.content.split(' ').length > 8) preview.textContent += '...';

      // Metadata row (model, human timestamps, token estimate)
      const metaRow = document.createElement('div');
      metaRow.className = 'meta-row';

      const modelEl = document.createElement('div');
      modelEl.className = 'meta-model';
      modelEl.textContent =
        prompt.model || (prompt.metadata && prompt.metadata.model) || '';

      const timesEl = document.createElement('div');
      timesEl.className = 'meta-times';
      const created = new Date(prompt.createdAt).toLocaleString();
      const updated = new Date(
        prompt.updatedAt || prompt.createdAt
      ).toLocaleString();
      timesEl.textContent = `${created} · Updated: ${updated}`;

      const tokenEl = document.createElement('div');
      tokenEl.className = 'token-estimate';
      const te = prompt.tokenEstimate ||
        (prompt.metadata && prompt.metadata.tokenEstimate) || {
          min: 0,
          max: 0,
          confidence: 'low',
        };
      tokenEl.textContent = `Tokens: ${te.min}–${te.max}`;
      tokenEl.classList.add('confidence-' + te.confidence);

      metaRow.appendChild(modelEl);
      metaRow.appendChild(timesEl);
      metaRow.appendChild(tokenEl);

      const controls = document.createElement('div');
      controls.className = 'card-controls';

      const ratingEl = createStarRatingElement(prompt, idx);

      const delBtn = document.createElement('button');
      delBtn.className = 'delete-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        deletePrompt(idx);
      });

      controls.appendChild(ratingEl);
      controls.appendChild(delBtn);

      card.appendChild(title);
      card.appendChild(preview);
      card.appendChild(metaRow);
      card.appendChild(controls);
      // notes section container
      const notesContainer = document.createElement('div');
      notesContainer.className = 'notes-section';
      card.appendChild(notesContainer);
      // render notes for this prompt id
      renderNotes(prompt.id, notesContainer);
      promptsList.appendChild(card);
    });
  }

  function deletePrompt(index) {
    const prompts = getPrompts();
    prompts.splice(index, 1);
    savePrompts(prompts);
    renderPrompts();
  }

  // --- Export / Import system ---
  function computeStats(prompts) {
    const totalPrompts = prompts.length;
    let totalRatingSum = 0;
    let totalRatingCount = 0;
    const modelCounts = {};
    prompts.forEach((p) => {
      const rc = p.ratingCount || 0;
      const ra = p.ratingAverage || 0;
      totalRatingSum += ra * rc;
      totalRatingCount += rc;
      const m = p.model || (p.metadata && p.metadata.model) || 'unknown';
      modelCounts[m] = (modelCounts[m] || 0) + 1;
    });
    const averageRating =
      totalRatingCount > 0 ? totalRatingSum / totalRatingCount : null;
    // most used model
    let mostUsedModel = null;
    let top = 0;
    Object.keys(modelCounts).forEach((k) => {
      if (modelCounts[k] > top) {
        top = modelCounts[k];
        mostUsedModel = k;
      }
    });
    return { totalPrompts, averageRating, mostUsedModel };
  }

  function downloadJSON(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function validateExportStructure(obj) {
    if (!obj || typeof obj !== 'object')
      throw new Error('Invalid file: not an object');
    if (typeof obj.version !== 'string') throw new Error('Missing version');
    if (!obj.exportedAt || typeof obj.exportedAt !== 'string')
      throw new Error('Missing exportedAt');
    if (!Array.isArray(obj.prompts)) throw new Error('Missing prompts array');
    // notes optional but if present, must be object
    if (obj.notes && typeof obj.notes !== 'object')
      throw new Error('Invalid notes');
    return true;
  }

  function exportPromptsHandler() {
    try {
      const prompts = getPrompts();
      const notes = readAllNotesStorage();
      const stats = computeStats(prompts);
      const exportObj = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        stats,
        prompts,
        notes,
      };
      // simple validation
      validateExportStructure(exportObj);
      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `prompts-export-${ts}.json`;
      downloadJSON(exportObj, filename);
      const msg = document.getElementById('export-import-msg');
      if (msg) msg.textContent = `Exported ${prompts.length} prompts.`;
    } catch (err) {
      alert('Export failed: ' + (err && err.message ? err.message : err));
    }
  }

  function restoreBackup(backupKeyPrompts, backupKeyNotes) {
    try {
      const bp = localStorage.getItem(backupKeyPrompts);
      const bn = localStorage.getItem(backupKeyNotes);
      if (bp !== null) localStorage.setItem('prompts', bp);
      if (bn !== null) localStorage.setItem(NOTES_KEY, bn);
      // cleanup
      localStorage.removeItem(backupKeyPrompts);
      localStorage.removeItem(backupKeyNotes);
      renderPrompts();
      const msg = document.getElementById('export-import-msg');
      if (msg) msg.textContent = 'Restore completed.';
    } catch (e) {
      alert('Failed to restore backup: ' + (e && e.message ? e.message : e));
    }
  }

  function importPromptsFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    const backupKeyPrompts = 'prompts_backup_tmp';
    const backupKeyNotes = 'notes_backup_tmp';
    // backup current
    try {
      localStorage.setItem(
        backupKeyPrompts,
        localStorage.getItem('prompts') || '[]'
      );
      localStorage.setItem(
        backupKeyNotes,
        localStorage.getItem(NOTES_KEY) || '{}'
      );
    } catch (e) {
      alert('Unable to create backup before import: ' + e.message);
      return;
    }

    reader.onerror = function (e) {
      restoreBackup(backupKeyPrompts, backupKeyNotes);
      alert('Failed to read file');
    };
    reader.onload = function (ev) {
      try {
        const txt = ev.target.result;
        const obj = JSON.parse(txt);
        validateExportStructure(obj);
        // version check (accept same major)
        const incomingVersion = obj.version || '0.0.0';
        const incomingMajor = incomingVersion.split('.')[0];
        const currentMajor = '1';
        if (incomingMajor !== currentMajor) {
          throw new Error('Incompatible export version: ' + incomingVersion);
        }

        const existing = getPrompts();
        const existingIds = new Set(existing.map((p) => p.id));
        const importedPrompts = Array.isArray(obj.prompts) ? obj.prompts : [];
        const duplicateIds = importedPrompts.filter((p) =>
          existingIds.has(p.id)
        ).length;

        let replaceAll = false;
        if (duplicateIds > 0) {
          replaceAll = confirm(
            `Found ${duplicateIds} duplicate prompt IDs. Press OK to REPLACE all existing prompts with imported ones. Press Cancel to MERGE (skip imported prompts that duplicate existing IDs).`
          );
        }

        if (replaceAll) {
          // replace entire prompts and notes
          savePrompts(importedPrompts);
          try {
            if (obj.notes && typeof obj.notes === 'object') {
              localStorage.setItem(NOTES_KEY, JSON.stringify(obj.notes));
            }
          } catch (e) {
            // rollback
            restoreBackup(backupKeyPrompts, backupKeyNotes);
            throw e;
          }
        } else {
          // merge: add prompts that don't collide
          const merged = existing.slice();
          const toAdd = importedPrompts.filter((p) => !existingIds.has(p.id));
          merged.push(...toAdd);
          savePrompts(merged);
          // merge notes: keep existing notes, append non-duplicate notes per prompt
          if (obj.notes && typeof obj.notes === 'object') {
            const currentNotes = readAllNotesStorage();
            Object.keys(obj.notes).forEach((pid) => {
              const importedList = Array.isArray(obj.notes[pid])
                ? obj.notes[pid]
                : [];
              const existingList = Array.isArray(currentNotes[pid])
                ? currentNotes[pid]
                : [];
              const existingNoteIds = new Set(existingList.map((n) => n.id));
              const toAppend = importedList.filter(
                (n) => !existingNoteIds.has(n.id)
              );
              currentNotes[pid] = existingList.concat(toAppend);
            });
            try {
              localStorage.setItem(NOTES_KEY, JSON.stringify(currentNotes));
            } catch (e) {
              restoreBackup(backupKeyPrompts, backupKeyNotes);
              throw e;
            }
          }
        }

        // success: cleanup backups
        localStorage.removeItem(backupKeyPrompts);
        localStorage.removeItem(backupKeyNotes);
        renderPrompts();
        const msg = document.getElementById('export-import-msg');
        if (msg)
          msg.textContent = `Imported ${importedPrompts.length} prompts.`;
      } catch (err) {
        // restore
        restoreBackup(backupKeyPrompts, backupKeyNotes);
        alert('Import failed: ' + (err && err.message ? err.message : err));
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // wire up buttons
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  if (exportBtn) exportBtn.addEventListener('click', exportPromptsHandler);
  if (importBtn && importFile)
    importBtn.addEventListener('click', () => importFile.click());
  if (importFile)
    importFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importPromptsFromFile(f);
      // clear selection so same file can be selected again
      e.target.value = '';
    });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    if (!title || !content) return;
    const modelName = document.getElementById('model-name')
      ? document.getElementById('model-name').value.trim()
      : '';
    const isCode = document.getElementById('is-code')
      ? document.getElementById('is-code').checked
      : false;
    try {
      // allow trackModel to read code flag
      window.__forceIsCode = isCode;
      const metadata = trackModel(modelName, content);
      const prompts = getPrompts();
      const newPrompt = {
        id: generateId(),
        title,
        content,
        model: metadata.model,
        createdAt: metadata.createdAt,
        updatedAt: metadata.updatedAt,
        tokenEstimate: metadata.tokenEstimate,
        ratingAverage: 0,
        ratingCount: 0,
        userRating: 0,
      };
      prompts.push(newPrompt);
      savePrompts(prompts);
      form.reset();
      renderPrompts();
    } catch (err) {
      alert(
        'Unable to save prompt: ' + (err && err.message ? err.message : err)
      );
    } finally {
      try {
        delete window.__forceIsCode;
      } catch (e) {
        window.__forceIsCode = false;
      }
    }
  });

  renderPrompts();
});
