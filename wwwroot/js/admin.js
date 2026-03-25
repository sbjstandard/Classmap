// Database Admin Module
const admin = {
    currentTab: 'bulk-import',
    editingRow: null,
    selectedRows: new Set(),
    importData: null,
    relationshipCounter: 0,

    // Initialize admin module
    init() {
        this.bindEvents();
        this.initDragDrop();
    },

    // Bind event listeners
    bindEvents() {
        // Tab switching
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchTab(tabName);
            });
        });
    },

    // Initialize drag and drop
    initDragDrop() {
        const dropZone = document.getElementById('drop-zone');
        if (!dropZone) return;

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFile(files[0]);
            }
        });
    },

    // Switch between admin tabs
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });

        // Update tab content
        document.querySelectorAll('.admin-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        this.currentTab = tabName;
    },

    // === QUICK ADD FUNCTIONS ===

    async quickAddStandard() {
        const html = `
            <form id="quick-add-standard-form" class="smart-form">
                <h4>Add New Standard</h4>
                <div class="form-grid">
                    <div class="form-field required">
                        <label for="std-number">Standard Number</label>
                        <input type="text" id="std-number" placeholder="e.g., ISO 16739-1:2024" required>
                        <small>Unique identifier for the standard</small>
                    </div>
                    <div class="form-field required">
                        <label for="std-name">Name</label>
                        <input type="text" id="std-name" placeholder="e.g., IFC 4.3" required>
                    </div>
                    <div class="form-field">
                        <label for="std-version">Version</label>
                        <input type="text" id="std-version" placeholder="e.g., 4.3">
                    </div>
                    <div class="form-field">
                        <label for="std-pub-date">Publication Date</label>
                        <input type="date" id="std-pub-date">
                    </div>
                </div>
                <div class="form-field">
                    <label for="std-description">Description</label>
                    <textarea id="std-description" rows="3" placeholder="Brief description of the standard"></textarea>
                </div>
                <div id="duplicate-check"></div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button type="submit" class="btn btn-primary">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                        </svg>
                        Save Standard
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </form>
        `;

        app.showCustomModal('Add Standard', html);

        // Add real-time duplicate checking
        document.getElementById('std-number').addEventListener('input', async (e) => {
            await this.checkDuplicateStandard(e.target.value);
        });

        // Handle form submission
        document.getElementById('quick-add-standard-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveStandard();
        });
    },

    async quickAddCode() {
        // Load standards for dropdown
        const standards = await app.api('Standards');
        
        const html = `
            <form id="quick-add-code-form" class="smart-form">
                <h4>Add Classification Code</h4>
                <div class="form-grid">
                    <div class="form-field required">
                        <label for="code-standard">Standard</label>
                        <select id="code-standard" required>
                            <option value="">Select Standard...</option>
                            ${standards.map(s => `<option value="${s.standardID}">${s.standardNumber} - ${s.name}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-field required">
                        <label for="code-value">Code</label>
                        <input type="text" id="code-value" placeholder="e.g., IfcWall" required>
                        <small>The classification code value</small>
                    </div>
                    <div class="form-field required">
                        <label for="code-name">Name</label>
                        <input type="text" id="code-name" placeholder="e.g., Wall" required>
                    </div>
                </div>
                <div class="form-field">
                    <label for="code-description">Description</label>
                    <textarea id="code-description" rows="4" placeholder="Detailed description of what this code represents"></textarea>
                </div>
                <div id="duplicate-check"></div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button type="submit" class="btn btn-primary">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                        </svg>
                        Save Code
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </form>
        `;

        app.showCustomModal('Add Classification Code', html);

        // Add real-time validation
        const codeInput = document.getElementById('code-value');
        const standardSelect = document.getElementById('code-standard');

        codeInput.addEventListener('input', async () => {
            if (standardSelect.value && codeInput.value) {
                await this.checkDuplicateCode(standardSelect.value, codeInput.value);
            }
        });

        standardSelect.addEventListener('change', async () => {
            if (standardSelect.value && codeInput.value) {
                await this.checkDuplicateCode(standardSelect.value, codeInput.value);
            }
        });

        // Handle form submission
        document.getElementById('quick-add-code-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveCode();
        });
    },

    async quickAddCrosswalk() {
        const standards = await app.api('Standards');

        const html = `
            <form id="quick-add-crosswalk-form" class="smart-form">
                <h4>Add Crosswalk Relationship</h4>
                <div class="relationship-builder">
                    <div class="relationship-row">
                        <div class="form-field required">
                            <label>Source Standard</label>
                            <select id="source-standard" required onchange="admin.loadCodesForStandard('source', this.value)">
                                <option value="">Select Standard...</option>
                                ${standards.map(s => `<option value="${s.standardID}">${s.standardNumberDated}</option>`).join('')}
                            </select>
                        </div>
                        <div class="relationship-arrow">?</div>
                        <div class="form-field required">
                            <label>Target Standard</label>
                            <select id="target-standard" required onchange="admin.loadCodesForStandard('target', this.value)">
                                <option value="">Select Standard...</option>
                                ${standards.map(s => `<option value="${s.standardID}">${s.standardNumberDated}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="relationship-row">
                        <div class="form-field required">
                            <label>Source Code</label>
                            <select id="source-code" required disabled>
                                <option value="">Select source standard first...</option>
                            </select>
                        </div>
                        <div class="relationship-type">
                            <select id="relationship-type">
                                <option value="equivalent">Equivalent</option>
                                <option value="broader">Broader</option>
                                <option value="narrower">Narrower</option>
                                <option value="related">Related</option>
                            </select>
                        </div>
                        <div class="form-field required">
                            <label>Target Code</label>
                            <select id="target-code" required disabled>
                                <option value="">Select target standard first...</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="form-field">
                    <label for="crosswalk-item-id">Item ID <small style="font-weight:normal;color:#64748b;">(leave as 1 for generic mappings)</small></label>
                    <input type="number" id="crosswalk-item-id" value="1" min="1">
                </div>
                <div class="form-field">
                    <label for="crosswalk-notes">Notes (Optional)</label>
                    <textarea id="crosswalk-notes" rows="3" placeholder="Additional notes about this relationship"></textarea>
                </div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button type="submit" class="btn btn-primary">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                        </svg>
                        Save Crosswalk
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </form>
        `;

        app.showCustomModal('Add Crosswalk', html);

        document.getElementById('quick-add-crosswalk-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveCrosswalk();
        });
    },

    async quickAddItem() {
        app.showModal('item');
    },

    // === LOAD CODES FOR CROSSWALK ===

    async loadCodesForStandard(type, standardId) {
        const select = document.getElementById(`${type}-code`);
        select.disabled = true;
        select.innerHTML = '<option value="">Loading...</option>';

        try {
            const codes = await app.api(`ClassificationCodes/by-standard/${standardId}`);
            select.innerHTML = '<option value="">Select code...</option>' +
                codes.map(c => `<option value="${c.classificationCodeID}">${c.code} - ${c.name}</option>`).join('');
            select.disabled = false;
        } catch (error) {
            app.showToast('Error loading codes', 'error');
            select.innerHTML = '<option value="">Error loading codes</option>';
        }
    },

    // === DUPLICATE CHECKING ===

    async checkDuplicateStandard(standardNumber) {
        const container = document.getElementById('duplicate-check');
        if (!standardNumber || standardNumber.length < 2) {
            container.innerHTML = '';
            return;
        }

        try {
            const existing = await app.api(`Standards/check-duplicate?number=${encodeURIComponent(standardNumber)}`);
            if (existing && existing.length > 0) {
                container.innerHTML = `
                    <div class="duplicate-warning">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/>
                            <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        <div class="duplicate-warning-content">
                            <h5>Potential Duplicate Found</h5>
                            <p>A standard with a similar number already exists:</p>
                            <ul class="duplicate-list">
                                ${existing.map(s => `<li>${s.standardNumber} - ${s.name}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                `;
            } else {
                container.innerHTML = '';
            }
        } catch (error) {
            console.error('Error checking duplicate:', error);
        }
    },

    async checkDuplicateCode(standardId, code) {
        const container = document.getElementById('duplicate-check');
        if (!code || code.length < 1) {
            container.innerHTML = '';
            return;
        }

        try {
            const existing = await app.api(`ClassificationCodes/check-duplicate?standardId=${standardId}&code=${encodeURIComponent(code)}`);
            if (existing) {
                container.innerHTML = `
                    <div class="duplicate-warning">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/>
                            <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        <div class="duplicate-warning-content">
                            <h5>Duplicate Code</h5>
                            <p>This code already exists: <strong>${existing.code} - ${existing.name}</strong></p>
                        </div>
                    </div>
                `;
            } else {
                container.innerHTML = '';
            }
        } catch (error) {
            console.error('Error checking duplicate:', error);
        }
    },

    // === SAVE FUNCTIONS ===

    async saveStandard() {
        const data = {
            standardNumber: document.getElementById('std-number').value,
            name: document.getElementById('std-name').value,
            version: document.getElementById('std-version').value || null,
            publicationDate: document.getElementById('std-pub-date').value || null,
            description: document.getElementById('std-description').value || null
        };

        try {
            await app.api('Standards', {
                method: 'POST',
                body: JSON.stringify(data)
            });

            app.showToast('Standard added successfully!', 'success');
            app.closeModal();
            app.loadStandards();
        } catch (error) {
            app.showToast('Error adding standard: ' + error.message, 'error');
        }
    },

    async saveCode() {
        const data = {
            standardID: parseInt(document.getElementById('code-standard').value),
            code: document.getElementById('code-value').value,
            name: document.getElementById('code-name').value,
            description: document.getElementById('code-description').value || null
        };

        try {
            await app.api('ClassificationCodes', {
                method: 'POST',
                body: JSON.stringify(data)
            });

            app.showToast('Classification code added successfully!', 'success');
            app.closeModal();
            app.loadClassificationCodes();
        } catch (error) {
            app.showToast('Error adding code: ' + error.message, 'error');
        }
    },

    async saveCrosswalk() {
        const data = {
            itemID: parseInt(document.getElementById('crosswalk-item-id').value) || 1,
            sourceSystem: parseInt(document.getElementById('source-standard').value),
            sourceID: parseInt(document.getElementById('source-code').value),
            targetSystem: parseInt(document.getElementById('target-standard').value),
            targetID: parseInt(document.getElementById('target-code').value),
            relationshipType: document.getElementById('relationship-type').value,
            notes: document.getElementById('crosswalk-notes').value || null
        };

        try {
            await app.api('Crosswalks', {
                method: 'POST',
                body: JSON.stringify(data)
            });

            app.showToast('Crosswalk created successfully!', 'success');
            app.closeModal();
            app.loadCrosswalks();
        } catch (error) {
            app.showToast('Error creating crosswalk: ' + error.message, 'error');
        }
    },

    // === BULK IMPORT ===

    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            this.handleFile(file);
        }
    },

    async handleFile(file) {
        const fileName = file.name.toLowerCase();
        const fileType = fileName.split('.').pop();

        if (!['xlsx', 'xls', 'csv'].includes(fileType)) {
            app.showToast('Please upload an Excel (.xlsx, .xls) or CSV file', 'error');
            return;
        }

        app.showToast('Processing file...', 'info');

        // Read file
        const formData = new FormData();
        formData.append('file', file);

        try {
            // Send to server for parsing
            const response = await fetch('/api/ImportExport/parse', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${app.token}`
                },
                body: formData
            });

            if (!response.ok) throw new Error('Failed to parse file');

            this.importData = await response.json();
            this.showImportPreview();
        } catch (error) {
            app.showToast('Error reading file: ' + error.message, 'error');
        }
    },

    showImportPreview() {
        const preview = document.getElementById('import-preview');
        const container = document.getElementById('preview-table-container');
        
        if (!this.importData || !this.importData.data || this.importData.data.length === 0) {
            app.showToast('No data found in file', 'error');
            return;
        }

        const data = this.importData.data;
        const headers = Object.keys(data[0]);
        
        let html = `
            <p><strong>Type:</strong> ${this.importData.type || 'Unknown'}</p>
            <p><strong>Rows:</strong> ${data.length}</p>
            <div style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                        ${data.slice(0, 10).map(row => `
                            <tr>${headers.map(h => `<td>${row[h] || ''}</td>`).join('')}</tr>
                        `).join('')}
                        ${data.length > 10 ? `
                            <tr>
                                <td colspan="${headers.length}" style="text-align: center; color: #64748b; font-style: italic;">
                                    ... and ${data.length - 10} more rows
                                </td>
                            </tr>
                        ` : ''}
                    </tbody>
                </table>
            </div>
        `;

        container.innerHTML = html;
        preview.classList.remove('hidden');
    },

    async confirmImport() {
        if (!this.importData) {
            app.showToast('No data to import', 'error');
            return;
        }

        // Hide preview, show progress
        document.getElementById('import-preview').classList.add('hidden');
        const progress = document.getElementById('import-progress');
        progress.classList.remove('hidden');

        try {
            const response = await app.api('ImportExport/import', {
                method: 'POST',
                body: JSON.stringify(this.importData)
            });

            // Animate progress
            let currentProgress = 0;
            const progressBar = document.getElementById('import-progress-bar');
            const status = document.getElementById('import-status');

            const interval = setInterval(() => {
                currentProgress += 10;
                progressBar.style.width = currentProgress + '%';
                status.textContent = `Processing... ${currentProgress}%`;

                if (currentProgress >= 100) {
                    clearInterval(interval);
                    this.showImportResults(response);
                }
            }, 100);

        } catch (error) {
            app.showToast('Error importing data: ' + error.message, 'error');
            document.getElementById('import-progress').classList.add('hidden');
        }
    },

    showImportResults(results) {
        document.getElementById('import-status').textContent = 'Import Complete!';
        document.getElementById('import-success-count').textContent = results.successCount || 0;
        document.getElementById('import-error-count').textContent = results.errorCount || 0;
        document.getElementById('import-skip-count').textContent = results.skipCount || 0;
        document.getElementById('import-summary-container').classList.remove('hidden');

        setTimeout(() => {
            this.cancelImport();
            app.showToast(`Import complete! ${results.successCount} records imported.`, 'success');
            
            // Reload relevant data
            if (this.importData.type === 'codes') {
                app.loadClassificationCodes();
            } else if (this.importData.type === 'crosswalks') {
                app.loadCrosswalks();
            } else if (this.importData.type === 'standards') {
                app.loadStandards();
            }
        }, 3000);
    },

    cancelImport() {
        this.importData = null;
        document.getElementById('import-preview').classList.add('hidden');
        document.getElementById('import-progress').classList.add('hidden');
        document.getElementById('import-summary-container').classList.add('hidden');
        document.getElementById('import-progress-bar').style.width = '0%';
        document.getElementById('bulk-file-input').value = '';
    },

    // === TEMPLATE DOWNLOADS ===

    async downloadTemplate(type) {
        try {
            const response = await fetch(`/api/ImportExport/template/${type}`, {
                headers: {
                    'Authorization': `Bearer ${app.token}`
                }
            });

            if (!response.ok) throw new Error('Failed to download template');

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${type}_template.xlsx`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();

            app.showToast('Template downloaded', 'success');
        } catch (error) {
            app.showToast('Error downloading template: ' + error.message, 'error');
        }
    },

    // === INLINE EDITOR ===

    async loadEditTable(type) {
        const container = document.getElementById('inline-edit-table-container');
        container.innerHTML = '<div class="loading"><div class="spinner"></div>Loading...</div>';

        try {
            let data, columns;

            switch(type) {
                case 'codes':
                    data = await app.api('ClassificationCodes');
                    columns = [
                        { key: 'codeID', label: 'ID', editable: false },
                        { key: 'standard.standardNumber', label: 'Standard', editable: false },
                        { key: 'code', label: 'Code', editable: true },
                        { key: 'name', label: 'Name', editable: true },
                        { key: 'description', label: 'Description', editable: true, type: 'textarea' }
                    ];
                    break;
                case 'standards':
                    data = await app.api('Standards');
                    columns = [
                        { key: 'standardID', label: 'ID', editable: false },
                        { key: 'standardNumber', label: 'Number', editable: true },
                        { key: 'name', label: 'Name', editable: true },
                        { key: 'version', label: 'Version', editable: true },
                        { key: 'publicationDate', label: 'Pub. Date', editable: true, type: 'date' }
                    ];
                    break;
                // Add more cases as needed
            }

            this.renderEditTable(data, columns, type);
        } catch (error) {
            container.innerHTML = '<div class="error">Error loading data</div>';
            app.showToast('Error loading data: ' + error.message, 'error');
        }
    },

    renderEditTable(data, columns, type) {
        const container = document.getElementById('inline-edit-table-container');
        
        let html = `
            <table class="editable-table">
                <thead>
                    <tr>
                        <th width="40"><input type="checkbox" onchange="admin.toggleSelectAll(this.checked)"></th>
                        ${columns.map(col => `<th>${col.label}</th>`).join('')}
                        <th width="120">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map((row, idx) => this.renderEditRow(row, columns, type, idx)).join('')}
                </tbody>
            </table>
            <button class="add-row-btn" onclick="admin.addNewRow('${type}')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Add New Row
            </button>
        `;

        container.innerHTML = html;
    },

    renderEditRow(row, columns, type, idx) {
        const rowId = row[columns[0].key]; // First column is ID
        
        return `
            <tr id="row-${rowId}" data-type="${type}">
                <td><input type="checkbox" class="row-select" value="${rowId}" onchange="admin.updateSelection()"></td>
                ${columns.map(col => {
                    const value = this.getNestedValue(row, col.key);
                    return `<td class="${col.editable ? 'editable-cell' : ''}" data-key="${col.key}">${value || ''}</td>`;
                }).join('')}
                <td>
                    <div class="row-actions">
                        <button class="row-action-btn edit" onclick="admin.editRow('${rowId}')" title="Edit">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="row-action-btn delete" onclick="admin.deleteRow('${rowId}', '${type}')" title="Delete">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    },

    getNestedValue(obj, path) {
        return path.split('.').reduce((curr, prop) => curr?.[prop], obj);
    },

    editRow(rowId) {
        const row = document.getElementById(`row-${rowId}`);
        if (!row) return;

        row.classList.add('editing');
        
        row.querySelectorAll('.editable-cell').forEach(cell => {
            const currentValue = cell.textContent.trim();
            const key = cell.dataset.key;
            cell.innerHTML = `<input type="text" value="${currentValue}" data-original="${currentValue}">`;
        });

        // Change actions
        const actions = row.querySelector('.row-actions');
        actions.innerHTML = `
            <button class="row-action-btn save" onclick="admin.saveRow('${rowId}')" title="Save">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
            </button>
            <button class="row-action-btn cancel" onclick="admin.cancelEdit('${rowId}')" title="Cancel">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        `;
    },

    async saveRow(rowId) {
        const row = document.getElementById(`row-${rowId}`);
        const type = row.dataset.type;
        
        const data = {};
        row.querySelectorAll('.editable-cell input').forEach(input => {
            const key = input.parentElement.dataset.key;
            data[key] = input.value;
        });

        try {
            await app.api(`${type}/${rowId}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });

            app.showToast('Updated successfully', 'success');
            this.cancelEdit(rowId, true);
        } catch (error) {
            app.showToast('Error updating: ' + error.message, 'error');
        }
    },

    cancelEdit(rowId, keepChanges = false) {
        const row = document.getElementById(`row-${rowId}`);
        row.classList.remove('editing');

        row.querySelectorAll('.editable-cell').forEach(cell => {
            const input = cell.querySelector('input');
            if (input) {
                cell.textContent = keepChanges ? input.value : input.dataset.original;
            }
        });

        // Restore action buttons
        const actions = row.querySelector('.row-actions');
        actions.innerHTML = `
            <button class="row-action-btn edit" onclick="admin.editRow('${rowId}')" title="Edit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
            </button>
            <button class="row-action-btn delete" onclick="admin.deleteRow('${rowId}')" title="Delete">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
            </button>
        `;
    },

    async deleteRow(rowId, type) {
        if (!confirm('Are you sure you want to delete this record?')) return;

        try {
            await app.api(`${type}/${rowId}`, { method: 'DELETE' });
            document.getElementById(`row-${rowId}`).remove();
            app.showToast('Deleted successfully', 'success');
        } catch (error) {
            app.showToast('Error deleting: ' + error.message, 'error');
        }
    },

    updateSelection() {
        const selected = document.querySelectorAll('.row-select:checked').length;
        document.getElementById('selected-count').textContent = selected;
        
        const bar = document.getElementById('batch-actions-bar');
        if (selected > 0) {
            bar.classList.add('visible');
        } else {
            bar.classList.remove('visible');
        }
    },

    toggleSelectAll(checked) {
        document.querySelectorAll('.row-select').forEach(cb => {
            cb.checked = checked;
        });
        this.updateSelection();
    }
};

// Add to app object
app.admin = admin;

// Initialize when app loads
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('admin-section')) {
        admin.init();
    }
});
