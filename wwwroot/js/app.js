// ClassMap Application
const app = {
    token: null,
    currentUser: null,
    standards: [],
    currentPage: {},
    pageSize: 50,
    recentActivity: [],
    ifcValidator: null,
    validationIfcFile: null,
    validationRun: null,
    validationViewerWindow: null,
    validationInitialized: false,
    ifcAutofixAssistant: null,
    validationModelOriginal: null,
    validationModelPatched: null,
    validationFixProposals: [],
    validationAppliedFixes: [],
    validationPatchReport: null,

    // NS 3451 Explorer state
    ns3451StandardId: null,
    ns3451AllCodes: [],
    ns3451FilteredCodes: [],
    explorerChain: [],        // [{codeId, code, name, standardId, standardName}]
    explorerAllCrosswalks: null,
    explorerAllCodes: null,
    explorerCodesMap: null,
    explorerCodesByStandard: null,

    // Invite token state
    pendingInviteToken: null,

    // Initialize the application
    init() {
        this.checkAuth();
        this.bindEvents();
        this.setupKeyboardShortcuts();
    },

    // Check if user is authenticated
    checkAuth() {
        // Check for invite token in URL
        const params = new URLSearchParams(window.location.search);
        const inviteToken = params.get('invite');
        if (inviteToken) {
            // Clean URL without reloading
            window.history.replaceState({}, '', window.location.pathname);
            this.handleInviteToken(inviteToken);
            return;
        }

        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        if (token && user) {
            this.token = token;
            this.currentUser = user;
            this.showMainScreen();
        } else {
            // No auth - show login screen
            this.showLogin();
        }
    },

    // Handle invite token from URL
    async handleInviteToken(inviteToken) {
        try {
            const response = await fetch(`/api/UserAdmin/invites/validate/${encodeURIComponent(inviteToken)}`);
            const data = await response.json();

            if (response.ok && data.success && data.data) {
                this.pendingInviteToken = inviteToken;
                this.showRegister();

                // Pre-fill and lock email
                const emailField = document.getElementById('reg-email');
                emailField.value = data.data.email;
                emailField.readOnly = true;

                // Show invite banner
                const banner = document.getElementById('invite-banner');
                if (banner) {
                    banner.innerHTML = `<strong>You've been invited!</strong><p>Register to join as <strong>${data.data.role}</strong></p>`;
                    banner.classList.remove('hidden');
                }
            } else {
                this.showLogin();
                const errorEl = document.getElementById('login-error');
                errorEl.textContent = data.message || 'Invalid or expired invite link.';
                errorEl.classList.remove('hidden');
            }
        } catch (error) {
            this.showLogin();
            const errorEl = document.getElementById('login-error');
            errorEl.textContent = 'Could not validate invite link.';
            errorEl.classList.remove('hidden');
        }
    },

    // Bind event listeners
    bindEvents() {
        // Login form
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });

        // Register form
        document.getElementById('register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.register();
        });

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.logout();
        });

        // Navigation
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.showSection(section);
            });
        });

        },

    // Show login form
    showLogin() {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('login-error').classList.add('hidden');
        document.getElementById('register-error').classList.add('hidden');
        document.getElementById('register-success').classList.add('hidden');

        // Clear invite state when going back to login
        this.pendingInviteToken = null;
        const banner = document.getElementById('invite-banner');
        if (banner) banner.classList.add('hidden');
        const regEmail = document.getElementById('reg-email');
        if (regEmail) regEmail.readOnly = false;
    },

    // Show register form
    showRegister() {
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('register-form').classList.remove('hidden');
        document.getElementById('login-error').classList.add('hidden');
        document.getElementById('register-error').classList.add('hidden');
        document.getElementById('register-success').classList.add('hidden');
    },

    // Login
    async login() {
        const email = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorEl = document.getElementById('login-error');

        try {
            const response = await fetch('/api/Auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            console.log('Login response:', data);
            console.log('Token from response:', data.data?.accessToken);

            if (response.ok && data.success && data.data && data.data.accessToken) {
                this.token = data.data.accessToken;
                this.currentUser = email;
                localStorage.setItem('token', this.token);
                localStorage.setItem('user', email);
                console.log('Token saved:', this.token);
                errorEl.classList.add('hidden');
                await this.showMainScreen();
            } else {
                console.error('Login failed - response:', data);
                errorEl.textContent = data.message || 'Login failed - no token received';
                errorEl.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Login error:', error);
            errorEl.textContent = 'Connection error. Please try again.';
            errorEl.classList.remove('hidden');
        }
    },

    // Register
    async register() {
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        const confirmPassword = document.getElementById('reg-confirm-password').value;
        const errorEl = document.getElementById('register-error');
        const successEl = document.getElementById('register-success');

        // Client-side validation
        if (password !== confirmPassword) {
            errorEl.textContent = 'Passwords do not match.';
            errorEl.classList.remove('hidden');
            successEl.classList.add('hidden');
            return;
        }

        if (password.length < 6) {
            errorEl.textContent = 'Password must be at least 6 characters.';
            errorEl.classList.remove('hidden');
            successEl.classList.add('hidden');
            return;
        }

        try {
            const body = { email, password, confirmPassword };
            if (this.pendingInviteToken) {
                body.inviteToken = this.pendingInviteToken;
            }

            const response = await fetch('/api/Auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            const data = await response.json();

            if (response.ok && data.success) {
                errorEl.classList.add('hidden');
                successEl.textContent = this.pendingInviteToken
                    ? 'Account created with your invited role! You can now sign in.'
                    : 'Account created successfully! You can now sign in.';
                successEl.classList.remove('hidden');

                // Clear invite state
                this.pendingInviteToken = null;
                const banner = document.getElementById('invite-banner');
                if (banner) banner.classList.add('hidden');

                // Clear the form
                document.getElementById('reg-email').value = '';
                document.getElementById('reg-email').readOnly = false;
                document.getElementById('reg-password').value = '';
                document.getElementById('reg-confirm-password').value = '';

                // Switch to login after 2 seconds
                setTimeout(() => {
                    this.showLogin();
                    document.getElementById('username').value = email;
                }, 2000);
            } else {
                errorEl.textContent = data.message || 'Registration failed';
                errorEl.classList.remove('hidden');
                successEl.classList.add('hidden');
            }
        } catch (error) {
            errorEl.textContent = 'Connection error. Please try again.';
            errorEl.classList.remove('hidden');
            successEl.classList.add('hidden');
        }
    },

    // Logout
    logout() {
        this.token = null;
        this.currentUser = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.showLogin();
    },
    
    // Show login screen
    showLogin() {
        document.getElementById('login-screen').classList.add('active');
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('main-screen').classList.remove('active');
        document.getElementById('main-screen').classList.add('hidden');
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        // Clear any error messages
        const loginError = document.getElementById('login-error');
        const registerError = document.getElementById('register-error');
        if (loginError) loginError.classList.add('hidden');
        if (registerError) registerError.classList.add('hidden');
    },

    // Show main screen after login
    async showMainScreen() {
        console.log('showMainScreen called, token:', this.token);
        
        document.getElementById('login-screen').classList.remove('active');
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('main-screen').classList.add('active');
        document.getElementById('main-screen').classList.remove('hidden');
        document.getElementById('user-display').textContent = this.currentUser;

        // Load initial data (with error handling to prevent infinite logout loop)
        try {
            await this.loadStandards();
        } catch (error) {
            console.error('Failed to load standards:', error);
            // Don't logout on first load - token might just be invalid
            if (error.message !== 'Please login to continue') {
                throw error;
            }
        }
        
        try {
            this.showSection('ns3451');
        } catch (error) {
            console.error('Failed to load NS 3451 explorer:', error);
        }
    },

    // Show a specific section
    showSection(section) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`.nav-item[data-section="${section}"]`)?.classList.add('active');

        // Update section visibility
        document.querySelectorAll('.content-section').forEach(sec => {
            sec.classList.remove('active');
            sec.classList.add('hidden');
        });
        document.getElementById(`${section}-section`).classList.add('active');
        document.getElementById(`${section}-section`).classList.remove('hidden');

        // Update title
        const titles = {
            ns3451: 'Classification Explorer',
            dashboard: 'Dashboard',
            items: 'Items',
            codes: 'Classification Codes',
            crosswalks: 'Crosswalks',
            standards: 'Standards',
            browser: 'Classification Browser',
            translator: 'Classification Translator',
            mapper: 'Code Mapper',
            'ifc-enrichment': 'IFC File Enrichment',
            'ifc-validation': 'IFC Validation',
            admin: 'Database Administration',
            'user-admin': 'User Administration'
        };
        document.getElementById('section-title').textContent = titles[section] || section;

        // Load section data
        switch (section) {
            case 'ns3451':
                this.setupNs3451Explorer();
                break;
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'items':
                this.loadItems();
                break;
            case 'codes':
                this.loadClassificationCodes();
                break;
            case 'crosswalks':
                this.loadCrosswalks();
                break;
            case 'standards':
                this.loadStandardsTable();
                break;
            case 'translator':
                this.setupTranslator();
                break;
            case 'ifc-enrichment':
                this.initIfcEnrichment();
                break;
            case 'ifc-validation':
                this.initIfcValidation();
                break;
            case 'admin':
                // Admin section is self-contained
                break;
            case 'user-admin':
                this.userAdmin.loadUsers();
                break;
        }
    },

    // Show custom modal (for admin forms)
    showCustomModal(title, htmlContent) {
        const modalOverlay = document.getElementById('modal-overlay');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');

        modalTitle.textContent = title;
        modalBody.innerHTML = htmlContent;
        modalOverlay.classList.remove('hidden');
    },

    // API helper
    async api(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        // Only add Authorization header if we have a token
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
            console.log('API call to', endpoint, 'with token:', this.token.substring(0, 20) + '...');
        } else {
            console.log('API call to', endpoint, 'WITHOUT token');
        }

        const response = await fetch(`/api/${endpoint}`, {
            ...options,
            headers: { ...headers, ...options.headers }
        });
        
        console.log('API response status:', response.status, 'for', endpoint);

        if (response.status === 401 || response.status === 403) {
            // Unauthorized or Forbidden - redirect to login
            console.log('Authentication required - redirecting to login');
            this.logout();
            throw new Error('Please login to continue');
        }

        if (!response.ok) {
            const errorBody = await response.json().catch(() => null);
            if (errorBody) return errorBody;
            throw new Error(`API Error: ${response.status}`);
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
    },

    // Load dashboard stats
    async loadDashboard() {
        try {
            const [items, codes, crosswalks, standards] = await Promise.all([
                this.api('Items'),
                this.api('ClassificationCodes'),
                this.api('Crosswalks'),
                this.api('Standards')
            ]);

            document.getElementById('stat-items').textContent = items.length.toLocaleString();
            document.getElementById('stat-codes').textContent = codes.length.toLocaleString();
            document.getElementById('stat-crosswalks').textContent = crosswalks.length.toLocaleString();
            document.getElementById('stat-standards').textContent = standards.length.toLocaleString();
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    },

    // Load standards
    async loadStandards() {
        try {
            this.standards = await this.api('Standards');
            this.populateStandardDropdowns();
        } catch (error) {
            console.error('Error loading standards:', error);
        }
    },

    // Returns a human-readable label for a standard.
    // When StandardNumberDated and StandardName are identical (e.g. "TFM System: ID")
    // only one copy is shown; otherwise they are joined with " — ".
    _standardLabel(s) {
        return s.standardNumberDated === s.standardName
            ? s.standardName
            : `${s.standardNumberDated} — ${s.standardName}`;
    },

    // Populate standard dropdowns
    populateStandardDropdowns() {
        const dropdowns = ['standard-filter', 'source-standard', 'target-standard', 'browser-standard', 'translator-source-standard'];
        const browseable = this.standards.filter(s => !s.standardName.endsWith(': ID'));
        dropdowns.forEach(id => {
            const select = document.getElementById(id);
            if (select) {
                const currentValue = select.value;
                const firstOption = select.options[0];
                select.innerHTML = '';
                select.appendChild(firstOption);
                browseable.forEach(s => {
                    const option = document.createElement('option');
                    option.value = s.standardID;
                    option.textContent = this._standardLabel(s);
                    select.appendChild(option);
                });
                select.value = currentValue;
            }
        });
        this.renderExplorerStandardCards();
    },

    // Load items
    async loadItems() {
        const tbody = document.querySelector('#items-table tbody');
        tbody.innerHTML = '<tr><td colspan="3" class="loading"><div class="spinner"></div>Loading...</td></tr>';

        try {
            const items = await this.api('Items');
            tbody.innerHTML = items.map(item => `
                <tr class="clickable-row" onclick="app.showItemMappings(${item.itemID})" style="cursor: pointer;">
                    <td>${item.itemID}</td>
                    <td>
                        <strong>${this.escapeHtml(item.itemName)}</strong>
                        <div style="font-size: 0.85em; color: #666; margin-top: 4px;">
                            <svg style="width: 14px; height: 14px; vertical-align: middle; margin-right: 4px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="9 11 12 14 22 4"></polyline>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                            </svg>
                            Click to view all mappings
                        </div>
                    </td>
                    <td>
                        <div class="table-actions">
                            <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); app.showItemMappings(${item.itemID})">
                                View Mappings
                            </button>
                            <button class="btn btn-sm btn-secondary" onclick="event.stopPropagation(); app.editItem(${item.itemID})">Edit</button>
                            <button class="btn btn-sm btn-danger" onclick="event.stopPropagation(); app.deleteItem(${item.itemID})">Delete</button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="3">Error loading items</td></tr>';
            this.showToast('Error loading items', 'error');
        }
    },

    // Show item mappings in a modal
    async showItemMappings(itemId) {
        const modalOverlay = document.getElementById('modal-overlay');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');

        modalTitle.textContent = 'Loading...';
        modalBody.innerHTML = '<div class="loading"><div class="spinner"></div>Loading item mappings...</div>';
        modalOverlay.classList.remove('hidden');

        try {
            const response = await this.api(`Items/${itemId}/mappings`);
            
            modalTitle.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <div style="font-size: 1.25rem; font-weight: 600; color: #1e293b;">Mappings for: ${this.escapeHtml(response.item.name)}</div>
                    <div style="font-size: 0.875rem; font-weight: 500; color: #64748b;">
                        Item ID: ${response.item.id} • ${response.totalMappings} total crosswalk${response.totalMappings !== 1 ? 's' : ''}
                    </div>
                </div>
            `;

            if (response.mappingsByStandard.length === 0) {
                modalBody.innerHTML = `
                    <div class="empty-state" style="padding: 3rem 1rem;">
                        <svg style="width: 64px; height: 64px; margin-bottom: 1rem; color: #ccc;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="8" x2="12" y2="12"/>
                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        <h3 style="margin-bottom: 0.5rem; color: #1e293b;">No Mappings Found</h3>
                        <p style="color: #64748b;">This item has not been mapped to any classification codes yet.</p>
                    </div>
                `;
                return;
            }

            // Build HTML for mappings organized by standard
            let html = `
                <div class="item-mappings-container">
                    <div class="mappings-summary">
                        <h4 style="margin: 0 0 1.5rem 0; color: #1e293b; font-size: 1.125rem; font-weight: 600;">Classification Codes by Standard</h4>
                        <div class="standards-grid">
            `;

            for (const std of response.mappingsByStandard) {
                html += `
                    <div class="standard-mapping-card">
                        <div class="standard-header">
                            <h5 style="margin: 0; color: #1e293b;">
                                ${this.escapeHtml(std.standardNumber)}
                            </h5>
                            <span class="badge">${std.codes.length} code${std.codes.length !== 1 ? 's' : ''}</span>
                        </div>
                        <div class="codes-list">
                `;

                for (const code of std.codes) {
                    html += `
                        <div class="code-item" style="padding: 1rem; background: #f8fafc; border-radius: 8px; margin-bottom: 0.75rem;">
                            <div style="margin-bottom: 0.5rem;">
                                <code style="background: #00C785; color: white; padding: 0.375rem 0.75rem; border-radius: 6px; font-weight: 600; font-size: 0.875rem;">
                                    ${this.escapeHtml(code.code)}
                                </code>
                            </div>
                            <div style="font-weight: 600; font-size: 1rem; color: #1e293b; margin-bottom: 0.5rem;">${this.escapeHtml(code.name)}</div>
                            ${code.description ? `
                                <div style="font-size: 0.875rem; color: #64748b; line-height: 1.5;">
                                    ${this.escapeHtml(code.description)}
                                </div>
                            ` : ''}
                        </div>
                    `;
                }

                html += `
                        </div>
                    </div>
                `;
            }

            html += `
                        </div>
                    </div>

                    <details style="margin-top: 2rem;" open>
                        <summary style="cursor: pointer; font-weight: 600; padding: 0.75rem; background: #f8f9fa; border-radius: 6px; margin-bottom: 1rem; color: #1e293b;">
                            <span style="font-size: 1rem; display: flex; align-items: center; gap: 0.5em;">
                                <svg style="width: 1em; height: 1em; vertical-align: middle;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <line x1="5" y1="12" x2="19" y2="12"/>
                                    <polyline points="12 5 19 12 12 19"/>
                                </svg>
                                All Crosswalk Details (${response.allMappings.length})
                            </span>
                        </summary>
                        <div class="crosswalks-list" style="max-height: 400px; overflow-y: auto;">
            `;

            for (const mapping of response.allMappings) {
                html += `
                    <div class="crosswalk-detail-card" style="padding: 1rem; border: 1px solid #e0e0e0; border-radius: 6px; margin-bottom: 0.75rem; background: white;">
                        <div style="display: flex; align-items: flex-start; gap: 1.5rem; margin-bottom: 0.75rem;">
                            <div style="flex: 1; min-width: 0;">
                                <div style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.25rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Source</div>
                                <div style="font-weight: 600; color: #1e293b;">${this.escapeHtml(mapping.sourceSystem.standardNumber)}</div>
                                ${mapping.sourceCode ? `
                                    <div style="margin-top: 0.5rem;">
                                        <code style="background: #e2e8f0; padding: 0.25rem 0.5rem; border-radius: 4px; color: #1e293b; font-weight: 600;">${this.escapeHtml(mapping.sourceCode.code)}</code>
                                        <div style="font-size: 0.875rem; margin-top: 0.25rem; color: #1e293b;">${this.escapeHtml(mapping.sourceCode.name)}</div>
                                    </div>
                                ` : '<div style="color: #94a3b8; font-style: italic;">No source code</div>'}
                            </div>
                            <div style="font-size: 1.5rem; color: #00C785; font-weight: bold; flex-shrink: 0; text-align: center;" title="${mapping.relationshipType ? this.escapeHtml(mapping.relationshipType) : ''}">${mapping.relationshipType === 'equivalent' ? '=' : mapping.relationshipType === 'broader' ? '⊃' : mapping.relationshipType === 'narrower' ? '⊂' : mapping.relationshipType === 'related' ? '≈' : '→'}</div>
                            <div style="flex: 1; min-width: 0;">
                                <div style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.25rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Target</div>
                                <div style="font-weight: 600; color: #1e293b;">${this.escapeHtml(mapping.targetSystem.standardNumber)}</div>
                                ${mapping.targetCode ? `
                                    <div style="margin-top: 0.5rem;">
                                        <code style="background: #e2e8f0; padding: 0.25rem 0.5rem; border-radius: 4px; color: #1e293b; font-weight: 600;">${this.escapeHtml(mapping.targetCode.code)}</code>
                                        <div style="font-size: 0.875rem; margin-top: 0.25rem; color: #1e293b;">${this.escapeHtml(mapping.targetCode.name)}</div>
                                    </div>
                                ` : '<div style="color: #94a3b8; font-style: italic;">No target code</div>'}
                            </div>
                        </div>
                        ${mapping.relationshipType || mapping.notes ? `
                            <div style="padding-top: 0.75rem; border-top: 1px solid #e2e8f0; font-size: 0.875rem; color: #475569;">
                                ${mapping.relationshipType ? `<div><strong style="color: #1e293b;">Relationship:</strong> ${this.escapeHtml(mapping.relationshipType)}</div>` : ''}
                                ${mapping.notes ? `<div><strong style="color: #1e293b;">Notes:</strong> ${this.escapeHtml(mapping.notes)}</div>` : ''}
                            </div>
                        ` : ''}
                    </div>
                `;
            }

            html += `
                        </div>
                    </details>
                </div>
            `;

            modalBody.innerHTML = html;

        } catch (error) {
            console.error('Error loading item mappings:', error);
            modalBody.innerHTML = `
                <div class="empty-state" style="padding: 3rem 1rem;">
                    <svg style="width: 64px; height: 64px; margin-bottom: 1rem; color: #ff6b6b;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="15" y1="9" x2="9" y2="15"/>
                        <line x1="9" y1="9" x2="15" y2="15"/>
                    </svg>
                    <h3 style="margin-bottom: 0.5rem; color: #1e293b;">Error Loading Mappings</h3>
                    <p style="color: #64748b;">Unable to load mappings for this item. Please try again.</p>
                </div>
            `;
            this.showToast('Error loading item mappings', 'error');
        }
    },

    // Load classification codes
    async loadClassificationCodes() {
        const tbody = document.querySelector('#codes-table tbody');
        tbody.innerHTML = '<tr><td colspan="5" class="loading"><div class="spinner"></div>Loading...</td></tr>';

        try {
            let codes = await this.api('ClassificationCodes');
            const filter = document.getElementById('standard-filter').value;

            if (filter) {
                codes = codes.filter(c => c.standardID == filter);
            }

            tbody.innerHTML = codes.slice(0, this.pageSize).map(code => {
                const standard = this.standards.find(s => s.standardID === code.standardID);
                return `
                    <tr>
                        <td>${code.classificationCodeID}</td>
                        <td>${standard ? this.escapeHtml(standard.standardNumberDated) : code.standardID}</td>
                        <td><code>${this.escapeHtml(code.code)}</code></td>
                        <td>${this.escapeHtml(code.name)}</td>
                        <td>
                            <div class="table-actions">
                                <button class="btn btn-sm btn-secondary" onclick="app.viewCode(${code.classificationCodeID})">View</button>
                                <button class="btn btn-sm btn-danger" onclick="app.deleteCode(${code.classificationCodeID})">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');

            if (codes.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">No classification codes found</td></tr>';
            }
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="5">Error loading codes</td></tr>';
            this.showToast('Error loading classification codes', 'error');
        }
    },

    // Load crosswalks
    async loadCrosswalks() {
        const tbody = document.querySelector('#crosswalks-table tbody');
        tbody.innerHTML = '<tr><td colspan="6" class="loading"><div class="spinner"></div>Loading...</td></tr>';

        try {
            const crosswalks = await this.api('Crosswalks');

            tbody.innerHTML = crosswalks.slice(0, this.pageSize).map(cw => {
                const sourceStandard = this.standards.find(s => s.standardID === cw.sourceSystem);
                const targetStandard = this.standards.find(s => s.standardID === cw.targetSystem);
                return `
                    <tr>
                        <td>${cw.crosswalkID}</td>
                        <td>${cw.itemID}</td>
                        <td>${sourceStandard ? this.escapeHtml(sourceStandard.standardNumberDated) : cw.sourceSystem}</td>
                        <td>${targetStandard ? this.escapeHtml(targetStandard.standardNumberDated) : cw.targetSystem}</td>
                        <td>${cw.relationshipType || '-'}</td>
                        <td>
                            <div class="table-actions">
                                <button class="btn btn-sm btn-secondary" onclick="app.editCrosswalk(${cw.crosswalkID})">Edit</button>
                                <button class="btn btn-sm btn-danger" onclick="app.deleteCrosswalk(${cw.crosswalkID})">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="6">Error loading crosswalks</td></tr>';
            this.showToast('Error loading crosswalks', 'error');
        }
    },

    // Load standards table
    async loadStandardsTable() {
        const tbody = document.querySelector('#standards-table tbody');
        tbody.innerHTML = '<tr><td colspan="6" class="loading"><div class="spinner"></div>Loading...</td></tr>';

        try {
            const standards = await this.api('Standards');

            tbody.innerHTML = standards.map(s => `
                <tr>
                    <td>${s.standardID}</td>
                    <td>${this.escapeHtml(s.standardNumberDated)}</td>
                    <td>${this.escapeHtml(s.standardName)}</td>
                    <td>${s.version || '-'}</td>
                    <td>${s.publicationDate ? new Date(s.publicationDate).toLocaleDateString() : '-'}</td>
                    <td>
                        <div class="table-actions">
                            <button class="btn btn-sm btn-secondary" onclick="app.editStandard(${s.standardID})">Edit</button>
                            <button class="btn btn-sm btn-danger" onclick="app.deleteStandard(${s.standardID})">Delete</button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="6">Error loading standards</td></tr>';
            this.showToast('Error loading standards', 'error');
        }
    },


    // ========== TRANSLATOR ==========
    translatorCodes: [],
    translatorSelectedCode: null,
    lastTranslations: [],

    // Setup translator
    setupTranslator() {
        this.populateStandardDropdowns();
        document.getElementById('translator-source-code').value = '';
        document.getElementById('translator-suggestions').classList.add('hidden');
        document.getElementById('translator-source-display').classList.add('hidden');
        document.getElementById('translator-results').classList.add('hidden');
        document.getElementById('translator-no-results').classList.add('hidden');
        document.getElementById('batch-results').classList.add('hidden');
        document.getElementById('batch-codes').value = '';
    },

    // Load codes for translator when standard is selected
    async loadTranslatorCodes() {
        const standardId = document.getElementById('translator-source-standard').value;
        document.getElementById('translator-source-code').value = '';
        document.getElementById('translator-suggestions').classList.add('hidden');
        this.translatorSelectedCode = null;
        
        if (!standardId) {
            this.translatorCodes = [];
            return;
        }

        try {
            const allCodes = await this.api('ClassificationCodes');
            this.translatorCodes = allCodes.filter(c => c.standardID == standardId);
        } catch (error) {
            console.error('Error loading codes:', error);
            this.translatorCodes = [];
        }
    },

    // Search/filter codes as user types
    searchTranslatorCodes() {
        const input = document.getElementById('translator-source-code');
        const suggestions = document.getElementById('translator-suggestions');
        const searchTerm = input.value.toLowerCase().trim();

        if (!searchTerm || this.translatorCodes.length === 0) {
            suggestions.classList.add('hidden');
            return;
        }

        const matches = this.translatorCodes.filter(code =>
            code.code.toLowerCase().includes(searchTerm) ||
            code.name.toLowerCase().includes(searchTerm)
        ).slice(0, 10);

        if (matches.length === 0) {
            suggestions.classList.add('hidden');
            return;
        }

        suggestions.innerHTML = matches.map(code => `
            <div class="suggestion-item" onclick="app.selectTranslatorCode(${code.classificationCodeID})">
                <span class="suggestion-code">${this.escapeHtml(code.code)}</span>
                <span class="suggestion-name">${this.escapeHtml(code.name)}</span>
            </div>
        `).join('');
        suggestions.classList.remove('hidden');
    },

    // Select a code from suggestions
    selectTranslatorCode(codeId) {
        const code = this.translatorCodes.find(c => c.classificationCodeID === codeId);
        if (code) {
            this.translatorSelectedCode = code;
            document.getElementById('translator-source-code').value = code.code;
            document.getElementById('translator-suggestions').classList.add('hidden');
        }
    },

    // Translate the selected code
    async translateCode() {
        const standardId = document.getElementById('translator-source-standard').value;
        const codeValue = document.getElementById('translator-source-code').value.trim();

        if (!standardId) {
            this.showToast('Please select a source standard', 'error');
            return;
        }

        if (!codeValue) {
            this.showToast('Please enter or select a code', 'error');
            return;
        }

        // Find the code if not already selected
        if (!this.translatorSelectedCode || this.translatorSelectedCode.code !== codeValue) {
            this.translatorSelectedCode = this.translatorCodes.find(c => 
                c.code.toLowerCase() === codeValue.toLowerCase()
            );
        }

        if (!this.translatorSelectedCode) {
            this.showToast('Code not found in selected standard', 'error');
            return;
        }

        // Show source display
        const standard = this.standards.find(s => s.standardID == standardId);
        document.getElementById('translator-source-standard-name').textContent = standard?.standardNumberDated || 'Unknown';
        document.getElementById('translator-source-code-value').textContent = this.translatorSelectedCode.code;
        document.getElementById('translator-source-name').textContent = this.translatorSelectedCode.name;
        document.getElementById('translator-source-description').textContent = this.translatorSelectedCode.description || '';
        document.getElementById('translator-source-display').classList.remove('hidden');

        // Get all translations
        await this.loadTranslations(this.translatorSelectedCode.classificationCodeID);
    },

    // Load all translations for a code
    async loadTranslations(codeId) {
        const resultsContainer = document.getElementById('translator-results');
        const noResults = document.getElementById('translator-no-results');
        const grid = document.getElementById('translator-results-grid');

        try {
            const crosswalks = await this.api('Crosswalks');
            const allCodes = await this.api('ClassificationCodes');
            const codesMap = new Map(allCodes.map(c => [c.classificationCodeID, c]));

            const relevantCrosswalks = crosswalks.filter(cw => 
                cw.sourceID === codeId || cw.targetID === codeId
            );

            // Deduplicate: same code can appear via multiple crosswalk rows
            // (per-ItemID duplicates or bidirectional pairs).
            const translationsMap = new Map(); // classificationCodeID → entry
            for (const cw of relevantCrosswalks) {
                const isSource = cw.sourceID === codeId;
                const mappedCodeId = isSource ? cw.targetID : cw.sourceID;
                const expectedStandardId = isSource ? cw.targetSystem : cw.sourceSystem;

                if (mappedCodeId) {
                    const mappedCode = codesMap.get(mappedCodeId);

                    // Validate: the mapped code's standard should match the crosswalk's expected standard
                    if (mappedCode && mappedCode.standardID === expectedStandardId) {
                        if (!translationsMap.has(mappedCodeId)) {
                            const standard = this.standards.find(s => s.standardID === mappedCode.standardID);
                            translationsMap.set(mappedCodeId, {
                                code: mappedCode,
                                standard: standard,
                                relationships: new Set(),
                                direction: isSource ? 'to' : 'from'
                            });
                        }
                        if (cw.relationshipType) {
                            translationsMap.get(mappedCodeId).relationships.add(cw.relationshipType);
                        }
                    } else if (mappedCode) {
                        // Log data integrity issue for debugging
                        console.warn(`Data integrity issue: Crosswalk ${cw.crosswalkID} points to code ${mappedCodeId} ` +
                            `with standardID ${mappedCode.standardID}, but expected standardID ${expectedStandardId}`);
                    }
                }
            }
            const translations = Array.from(translationsMap.values()).map(t => ({
                ...t,
                relationship: t.relationships.size > 0 ? [...t.relationships].join(', ') : null
            }));

            this.lastTranslations = translations;

            if (translations.length === 0) {
                resultsContainer.classList.add('hidden');
                noResults.classList.remove('hidden');
                return;
            }

            noResults.classList.add('hidden');
            resultsContainer.classList.remove('hidden');

            grid.innerHTML = translations.map(t => `
                <div class="translation-card">
                    <div class="translation-standard">
                        <span>${t.standard ? this.escapeHtml(t.standard.standardNumberDated) : 'Unknown'}</span>
                        <button class="translation-copy-btn" onclick="app.copyToClipboard('${this.escapeHtml(t.code.code)}')" title="Copy code">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                            </svg>
                        </button>
                    </div>
                    <div class="translation-code">${this.escapeHtml(t.code.code)}</div>
                    <div class="translation-name">${this.escapeHtml(t.code.name)}</div>
                    ${t.relationship ? `<span class="translation-relationship">${this.escapeHtml(t.relationship)}</span>` : ''}
                </div>
            `).join('');

        } catch (error) {
            console.error('Error loading translations:', error);
            this.showToast('Error loading translations', 'error');
        }
    },

    // Copy text to clipboard
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Copied to clipboard!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy', 'error');
        });
    },

    // Copy all translations
    copyAllTranslations() {
        if (this.lastTranslations.length === 0) return;

        const sourceCode = this.translatorSelectedCode;
        const lines = [`Source: ${sourceCode.code} - ${sourceCode.name}`, ''];
        
        for (const t of this.lastTranslations) {
            const standardName = t.standard?.standardNumberDated || 'Unknown';
            lines.push(`${standardName}: ${t.code.code} - ${t.code.name}`);
        }

        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            this.showToast('All translations copied!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy', 'error');
        });
    },

    // Export translations to CSV
    exportTranslations() {
        if (this.lastTranslations.length === 0) return;

        const sourceCode = this.translatorSelectedCode;
        const sourceStandard = this.standards.find(s => s.standardID === sourceCode.standardID);

        const csvRows = [
            ['Source Standard', 'Source Code', 'Source Name', 'Target Standard', 'Target Code', 'Target Name', 'Relationship']
        ];

        for (const t of this.lastTranslations) {
            csvRows.push([
                sourceStandard?.standardNumberDated || '',
                sourceCode.code,
                sourceCode.name,
                t.standard?.standardNumberDated || '',
                t.code.code,
                t.code.name,
                t.relationship || ''
            ]);
        }

        const csvContent = csvRows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `translation_${sourceCode.code}_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        URL.revokeObjectURL(url);

        this.showToast('CSV exported!', 'success');
    },

    // Batch translate multiple codes
    async batchTranslate() {
        const standardId = document.getElementById('translator-source-standard').value;
        const batchInput = document.getElementById('batch-codes').value.trim();
        const resultsContainer = document.getElementById('batch-results');

        if (!standardId) {
            this.showToast('Please select a source standard first', 'error');
            return;
        }

        if (!batchInput) {
            this.showToast('Please enter codes to translate', 'error');
            return;
        }

        const codes = batchInput.split('\n').map(c => c.trim()).filter(c => c);
        
        if (codes.length === 0) {
            this.showToast('No valid codes found', 'error');
            return;
        }

        resultsContainer.innerHTML = '<div class="loading"><div class="spinner"></div>Translating...</div>';
        resultsContainer.classList.remove('hidden');

        try {
            const allCodes = await this.api('ClassificationCodes');
            const crosswalks = await this.api('Crosswalks');
            const codesMap = new Map(allCodes.map(c => [c.classificationCodeID, c]));

            const sourceCodes = allCodes.filter(c => c.standardID == standardId);
            const results = [];

            for (const codeValue of codes) {
                const sourceCode = sourceCodes.find(c => c.code.toLowerCase() === codeValue.toLowerCase());
                
                if (!sourceCode) {
                    results.push({ source: codeValue, translations: [], notFound: true });
                    continue;
                }

                const relevantCrosswalks = crosswalks.filter(cw => 
                    cw.sourceID === sourceCode.classificationCodeID || cw.targetID === sourceCode.classificationCodeID
                );

                const translations = [];
                for (const cw of relevantCrosswalks) {
                    const isSource = cw.sourceID === sourceCode.classificationCodeID;
                    const mappedCodeId = isSource ? cw.targetID : cw.sourceID;
                    const expectedStandardId = isSource ? cw.targetSystem : cw.sourceSystem;
                    
                    if (mappedCodeId) {
                        const mappedCode = codesMap.get(mappedCodeId);
                        // Validate: the mapped code's standard should match the crosswalk's expected standard
                        if (mappedCode && mappedCode.standardID === expectedStandardId) {
                            const standard = this.standards.find(s => s.standardID === mappedCode.standardID);
                            translations.push({
                                code: mappedCode.code,
                                standard: standard?.standardNumberDated || 'Unknown'
                            });
                        }
                    }
                }

                results.push({ source: codeValue, sourceName: sourceCode.name, translations });
            }

            resultsContainer.innerHTML = results.map(r => `
                <div class="batch-result-item">
                    <div class="batch-source">${this.escapeHtml(r.source)}</div>
                    <div class="batch-targets">
                        ${r.notFound ? '<span class="batch-no-mapping">Code not found</span>' :
                          r.translations.length === 0 ? '<span class="batch-no-mapping">No mappings</span>' :
                          r.translations.map(t => `
                            <span class="batch-target-tag">
                                <span class="tag-standard">${this.escapeHtml(t.standard)}:</span>
                                <span class="tag-code">${this.escapeHtml(t.code)}</span>
                            </span>
                          `).join('')
                        }
                    </div>
                </div>
            `).join('');

        } catch (error) {
            console.error('Error in batch translation:', error);
            resultsContainer.innerHTML = '<div class="no-mappings">Error during batch translation</div>';
        }
    },

    // Setup mapper
    setupMapper() {
        document.getElementById('mapper-result').classList.add('hidden');
    },

    // Map code
    async mapCode() {
        const sourceStandard = document.getElementById('source-standard').value;
        const sourceCode = document.getElementById('source-code').value;
        const targetStandard = document.getElementById('target-standard').value;

        if (!sourceStandard || !sourceCode || !targetStandard) {
            this.showToast('Please fill in all fields', 'error');
            return;
        }

        try {
            const result = await this.api(`ClassificationCodes/MapToStandard?sourceStandardID=${sourceStandard}&sourceCode=${encodeURIComponent(sourceCode)}&targetStandardID=${targetStandard}`);

            document.getElementById('result-code').textContent = result.code;
            document.getElementById('result-name').textContent = result.name;
            document.getElementById('result-description').textContent = result.description || 'No description available';
            document.getElementById('mapper-result').classList.remove('hidden');

            this.showToast('Mapping successful!', 'success');
        } catch (error) {
            this.showToast('No mapping found for this code combination', 'error');
            document.getElementById('mapper-result').classList.add('hidden');
        }
    },

    // Show modal
    showModal(type, data = null) {
        const modal = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');

        let formHtml = '';

        switch (type) {
            case 'item':
                title.textContent = data ? 'Edit Item' : 'Add Item';
                formHtml = `
                    <form id="modal-form" onsubmit="app.saveItem(event, ${data?.itemID || 'null'})">
                        <div class="form-group">
                            <label for="item-name">Item Name</label>
                            <input type="text" id="item-name" value="${data?.itemName || ''}" required>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Save</button>
                    </form>
                `;
                break;

            case 'code':
                title.textContent = data ? 'Edit Classification Code' : 'Add Classification Code';
                formHtml = `
                    <form id="modal-form" onsubmit="app.saveCode(event, ${data?.classificationCodeID || 'null'})">
                        <div class="form-group">
                            <label for="code-standard">Standard</label>
                            <select id="code-standard" required>
                                <option value="">Select Standard</option>
                                ${this.standards.map(s => `
                                    <option value="${s.standardID}" ${data?.standardID === s.standardID ? 'selected' : ''}>
                                        ${this.escapeHtml(s.standardNumberDated)}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="code-code">Code</label>
                            <input type="text" id="code-code" value="${data?.code || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="code-name">Name</label>
                            <input type="text" id="code-name" value="${data?.name || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="code-description">Description</label>
                            <textarea id="code-description" rows="3">${data?.description || ''}</textarea>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Save</button>
                    </form>
                `;
                break;

            case 'standard':
                title.textContent = data ? 'Edit Standard' : 'Add Standard';
                formHtml = `
                    <form id="modal-form" onsubmit="app.saveStandard(event, ${data?.standardID || 'null'})">
                        <div class="form-group">
                            <label for="standard-number-undated">Standard Number (Undated)</label>
                            <input type="text" id="standard-number-undated" value="${data?.standardNumberUndated || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="standard-number-dated">Standard Number (Dated)</label>
                            <input type="text" id="standard-number-dated" value="${data?.standardNumberDated || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="standard-name">Name</label>
                            <input type="text" id="standard-name" value="${data?.standardName || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="standard-version">Version</label>
                            <input type="number" id="standard-version" value="${data?.version || ''}">
                        </div>
                        <div class="form-group">
                            <label for="standard-notes">Notes</label>
                            <textarea id="standard-notes" rows="3">${data?.notes || ''}</textarea>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Save</button>
                    </form>
                `;
                break;

            case 'crosswalk':
                title.textContent = data ? 'Edit Crosswalk' : 'Add Crosswalk';
                formHtml = `
                    <form id="modal-form" onsubmit="app.saveCrosswalk(event, ${data?.crosswalkID || 'null'})">
                        <div class="form-group">
                            <label for="crosswalk-item">Item ID</label>
                            <input type="number" id="crosswalk-item" value="${data?.itemID || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="crosswalk-source-system">Source System</label>
                            <select id="crosswalk-source-system" required>
                                <option value="">Select Standard</option>
                                ${this.standards.map(s => `
                                    <option value="${s.standardID}" ${data?.sourceSystem === s.standardID ? 'selected' : ''}>
                                        ${this.escapeHtml(s.standardNumberDated)}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="crosswalk-source-id">Source ID</label>
                            <input type="number" id="crosswalk-source-id" value="${data?.sourceID || ''}">
                        </div>
                        <div class="form-group">
                            <label for="crosswalk-target-system">Target System</label>
                            <select id="crosswalk-target-system" required>
                                <option value="">Select Standard</option>
                                ${this.standards.map(s => `
                                    <option value="${s.standardID}" ${data?.targetSystem === s.standardID ? 'selected' : ''}>
                                        ${this.escapeHtml(s.standardNumberDated)}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="crosswalk-target-id">Target ID</label>
                            <input type="number" id="crosswalk-target-id" value="${data?.targetID || ''}">
                        </div>
                        <div class="form-group">
                            <label for="crosswalk-relationship">Relationship Type</label>
                            <input type="text" id="crosswalk-relationship" value="${data?.relationshipType || ''}">
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Save</button>
                    </form>
                `;
                break;

            case 'view-code':
                title.textContent = 'Classification Code Details';
                formHtml = `
                    <div class="result-card">
                        <div class="result-field">
                            <span class="result-label">ID:</span>
                            <span class="result-value">${data.classificationCodeID}</span>
                        </div>
                        <div class="result-field">
                            <span class="result-label">Standard:</span>
                            <span class="result-value">${this.standards.find(s => s.standardID === data.standardID)?.standardNumberDated || data.standardID}</span>
                        </div>
                        <div class="result-field">
                            <span class="result-label">Code:</span>
                            <span class="result-value"><code>${this.escapeHtml(data.code)}</code></span>
                        </div>
                        <div class="result-field">
                            <span class="result-label">Name:</span>
                            <span class="result-value">${this.escapeHtml(data.name)}</span>
                        </div>
                        ${data.description ? `
                        <div class="result-field">
                            <span class="result-label">Description:</span>
                            <span class="result-value">${this.escapeHtml(data.description)}</span>
                        </div>
                        ` : ''}
                        ${data.purposeOfObject ? `
                        <div class="result-field">
                            <span class="result-label">Purpose:</span>
                            <span class="result-value">${this.escapeHtml(data.purposeOfObject)}</span>
                        </div>
                        ` : ''}
                        ${data.examples ? `
                        <div class="result-field">
                            <span class="result-label">Examples:</span>
                            <span class="result-value">${this.escapeHtml(data.examples)}</span>
                        </div>
                        ` : ''}
                    </div>
                    <button class="btn btn-secondary btn-full" style="margin-top:1rem" onclick="app.closeModal()">Close</button>
                `;
                break;
        }

        body.innerHTML = formHtml;
        modal.classList.remove('hidden');
    },

    // Close modal
    closeModal() {
        document.getElementById('modal-overlay').classList.add('hidden');
    },

    // Save item
    async saveItem(event, id) {
        event.preventDefault();
        const name = document.getElementById('item-name').value;

        try {
            if (id) {
                await this.api(`Items/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ itemID: id, itemName: name })
                });
            } else {
                await this.api('Items', {
                    method: 'POST',
                    body: JSON.stringify({ itemName: name })
                });
            }

            this.closeModal();
            this.loadItems();
            this.showToast(id ? 'Item updated' : 'Item created', 'success');
        } catch (error) {
            this.showToast('Error saving item', 'error');
        }
    },

    // Edit item
    async editItem(id) {
        try {
            const item = await this.api(`Items/${id}`);
            this.showModal('item', item);
        } catch (error) {
            this.showToast('Error loading item', 'error');
        }
    },

    // Delete item
    async deleteItem(id) {
        if (!confirm('Are you sure you want to delete this item?')) return;

        try {
            await this.api(`Items/${id}`, { method: 'DELETE' });
            this.loadItems();
            this.showToast('Item deleted', 'success');
        } catch (error) {
            this.showToast('Error deleting item', 'error');
        }
    },

    // View code
    async viewCode(id) {
        try {
            const code = await this.api(`ClassificationCodes/${id}`);
            this.showModal('view-code', code);
        } catch (error) {
            this.showToast('Error loading code', 'error');
        }
    },

    // Save code
    async saveCode(event, id) {
        event.preventDefault();
        const data = {
            standardID: parseInt(document.getElementById('code-standard').value),
            code: document.getElementById('code-code').value,
            name: document.getElementById('code-name').value,
            description: document.getElementById('code-description').value || null
        };

        try {
            if (id) {
                await this.api(`ClassificationCodes/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ classificationCodeID: id, ...data })
                });
            } else {
                await this.api('ClassificationCodes', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }

            this.closeModal();
            this.loadClassificationCodes();
            this.showToast(id ? 'Code updated' : 'Code created', 'success');
        } catch (error) {
            this.showToast('Error saving code', 'error');
        }
    },

    // Delete code
    async deleteCode(id) {
        if (!confirm('Are you sure you want to delete this classification code?')) return;

        try {
            await this.api(`ClassificationCodes/${id}`, { method: 'DELETE' });
            this.loadClassificationCodes();
            this.showToast('Code deleted', 'success');
        } catch (error) {
            this.showToast('Error deleting code', 'error');
        }
    },

    // Save standard
    async saveStandard(event, id) {
        event.preventDefault();
        const data = {
            standardNumberUndated: document.getElementById('standard-number-undated').value,
            standardNumberDated: document.getElementById('standard-number-dated').value,
            standardName: document.getElementById('standard-name').value,
            version: document.getElementById('standard-version').value ? parseInt(document.getElementById('standard-version').value) : null,
            notes: document.getElementById('standard-notes').value || null
        };

        try {
            if (id) {
                await this.api(`Standards/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ standardID: id, ...data })
                });
            } else {
                await this.api('Standards', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }

            this.closeModal();
            await this.loadStandards();
            this.loadStandardsTable();
            this.showToast(id ? 'Standard updated' : 'Standard created', 'success');
        } catch (error) {
            this.showToast('Error saving standard', 'error');
        }
    },

    // Edit standard
    async editStandard(id) {
        try {
            const standard = await this.api(`Standards/${id}`);
            this.showModal('standard', standard);
        } catch (error) {
            this.showToast('Error loading standard', 'error');
        }
    },

    // Delete standard
    async deleteStandard(id) {
        if (!confirm('Are you sure you want to delete this standard?')) return;

        try {
            await this.api(`Standards/${id}`, { method: 'DELETE' });
            await this.loadStandards();
            this.loadStandardsTable();
            this.showToast('Standard deleted', 'success');
        } catch (error) {
            this.showToast('Error deleting standard', 'error');
        }
    },

    // Save crosswalk
    async saveCrosswalk(event, id) {
        event.preventDefault();
        const data = {
            itemID: parseInt(document.getElementById('crosswalk-item').value),
            sourceSystem: parseInt(document.getElementById('crosswalk-source-system').value),
            sourceID: document.getElementById('crosswalk-source-id').value ? parseInt(document.getElementById('crosswalk-source-id').value) : null,
            targetSystem: parseInt(document.getElementById('crosswalk-target-system').value),
            targetID: document.getElementById('crosswalk-target-id').value ? parseInt(document.getElementById('crosswalk-target-id').value) : null,
            relationshipType: document.getElementById('crosswalk-relationship').value || null
        };

        try {
            if (id) {
                await this.api(`Crosswalks/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ crosswalkID: id, ...data })
                });
            } else {
                await this.api('Crosswalks', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }

            this.closeModal();
            this.loadCrosswalks();
            this.showToast(id ? 'Crosswalk updated' : 'Crosswalk created', 'success');
        } catch (error) {
            this.showToast('Error saving crosswalk', 'error');
        }
    },

    // Edit crosswalk
    async editCrosswalk(id) {
        try {
            const crosswalk = await this.api(`Crosswalks/${id}`);
            this.showModal('crosswalk', crosswalk);
        } catch (error) {
            this.showToast('Error loading crosswalk', 'error');
        }
    },

    // Delete crosswalk
    async deleteCrosswalk(id) {
        if (!confirm('Are you sure you want to delete this crosswalk?')) return;

        try {
            await this.api(`Crosswalks/${id}`, { method: 'DELETE' });
            this.loadCrosswalks();
            this.showToast('Crosswalk deleted', 'success');
        } catch (error) {
            this.showToast('Error deleting crosswalk', 'error');
        }
    },

    // Show toast notification
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    },

    // ==========================================
    // NS 3451 CROSSWALK EXPLORER
    // ==========================================

    // Returns how many prefix-ancestors of codeStr exist in codeSet.
    // e.g. "211" with set {"2","21","211"} → depth 2 (parents "2" and "21" both exist).
    _codeDepth(codeStr, codeSet) {
        let depth = 0;
        for (let i = 1; i < codeStr.length; i++) {
            if (codeSet.has(codeStr.slice(0, i))) depth++;
        }
        return depth;
    },

    // Render the standard selector cards at the top of the explorer
    renderExplorerStandardCards() {
        const container = document.getElementById('explorer-standard-cards');
        if (!container) return;
        if (this.standards.length === 0) {
            container.innerHTML = '';
            return;
        }
        // Exclude internal ID-mapping standards (their names end with ": ID") —
        // they are reference identifiers, not browseable classification systems.
        const browseable = this.standards.filter(s => !s.standardName.endsWith(': ID'));

        container.innerHTML = browseable.map(s => {
            const showName = s.standardName !== s.standardNumberDated;
            return `
            <button class="explorer-std-card ${this.ns3451StandardId === s.standardID ? 'active' : ''}"
                    onclick="app.changeExplorerBaseStandard(${s.standardID})"
                    title="${this.escapeHtml(s.standardName)}">
                <span class="explorer-std-card-number">${this.escapeHtml(s.standardNumberDated)}</span>
                ${showName ? `<span class="explorer-std-card-name">${this.escapeHtml(s.standardName)}</span>` : ''}
            </button>`;
        }).join('');
    },

    // Entry point: called when the explorer section becomes visible
    async setupNs3451Explorer() {
        let standardId = this.ns3451StandardId;

        // Default to NS 3451 when nothing is selected yet
        if (!standardId) {
            const ns3451 = this.standards.find(s =>
                (s.standardNumberUndated && s.standardNumberUndated.includes('3451')) ||
                (s.standardNumberDated && s.standardNumberDated.includes('3451')) ||
                (s.standardName && s.standardName.includes('3451'))
            );
            if (ns3451) {
                standardId = ns3451.standardID;
                this.ns3451StandardId = standardId;
                this.renderExplorerStandardCards();
            }
        }

        const selectedStandard = this.standards.find(s => s.standardID === standardId);
        const listEl = document.getElementById('ns3451-codes-list');
        const labelEl = document.getElementById('explorer-step0-label');

        if (!standardId || !selectedStandard) {
            if (listEl) listEl.innerHTML = '<div class="step-empty">Select a standard above to begin</div>';
            return;
        }

        this.ns3451StandardId = standardId;
        if (labelEl) labelEl.textContent = selectedStandard.standardNumberDated;

        // Reset chain and remove any previously added steps
        this.explorerChain = [];
        this.explorerAllCrosswalks = null;
        this.explorerAllCodes = null;
        this.explorerCodesMap = null;
        this.explorerCodesByStandard = null;
        const chain = document.getElementById('explorer-chain');
        while (chain.children.length > 1) {
            chain.removeChild(chain.lastChild);
        }
        document.getElementById('ns3451-search').value = '';
        this.updateExplorerBreadcrumb();

        listEl.innerHTML = '<div class="step-loading"><div class="spinner"></div>Loading…</div>';

        try {
            const allCodes = await this.api('ClassificationCodes');
            this.ns3451AllCodes = allCodes
                .filter(c => c.standardID == this.ns3451StandardId)
                .sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
            this.ns3451FilteredCodes = [...this.ns3451AllCodes];
            this.renderNs3451Codes();
        } catch (error) {
            listEl.innerHTML = '<div class="step-empty">Error loading codes</div>';
            this.showToast('Error loading codes', 'error');
        }
    },

    // Reload explorer when a standard card is clicked
    changeExplorerBaseStandard(standardId) {
        this.ns3451StandardId = standardId;
        this.renderExplorerStandardCards();
        this.setupNs3451Explorer();
    },

    // Filter the NS 3451 code list
    filterNs3451Codes() {
        const term = document.getElementById('ns3451-search').value.toLowerCase();
        this.ns3451FilteredCodes = term
            ? this.ns3451AllCodes.filter(c =>
                c.code.toLowerCase().includes(term) ||
                c.name.toLowerCase().includes(term) ||
                (c.description && c.description.toLowerCase().includes(term))
            )
            : [...this.ns3451AllCodes];
        this.renderNs3451Codes();
    },

    // Render the NS 3451 code list (step 0)
    renderNs3451Codes() {
        const listEl = document.getElementById('ns3451-codes-list');
        if (this.ns3451FilteredCodes.length === 0) {
            listEl.innerHTML = '<div class="step-empty">Ingen koder funnet</div>';
            return;
        }
        const selectedId = this.explorerChain.length > 0 ? this.explorerChain[0].codeId : null;
        const codeSet = new Set(this.ns3451AllCodes.map(c => c.code));
        listEl.innerHTML = this.ns3451FilteredCodes.map(code => {
            const depth = this._codeDepth(code.code, codeSet);
            return `
            <div class="step-code-item ${selectedId === code.classificationCodeID ? 'selected' : ''}"
                 data-code-id="${code.classificationCodeID}" data-depth="${depth}">
                <span class="step-code-badge${depth > 0 ? ' small' : ''}">${this.escapeHtml(code.code)}</span>
                <span class="step-code-name">${this.escapeHtml(code.name)}</span>
            </div>`;
        }).join('');

        listEl.querySelectorAll('.step-code-item').forEach(el => {
            el.addEventListener('click', () => {
                const codeId = parseInt(el.dataset.codeId);
                const code = this.ns3451AllCodes.find(c => c.classificationCodeID === codeId);
                if (!code) return;
                const standard = this.standards.find(s => s.standardID === this.ns3451StandardId);
                this.selectExplorerCode({
                    codeId,
                    code: code.code,
                    name: code.name,
                    standardId: this.ns3451StandardId,
                    standardName: standard?.standardNumberDated || 'NS 3451'
                }, 0);
            });
        });
    },

    // Called when a code is selected in any explorer step
    async selectExplorerCode(codeInfo, stepIndex) {
        // Truncate chain at stepIndex and push the new selection
        this.explorerChain = this.explorerChain.slice(0, stepIndex);
        this.explorerChain.push(codeInfo);

        // Remove DOM steps beyond stepIndex
        const chain = document.getElementById('explorer-chain');
        while (chain.children.length > stepIndex + 1) {
            chain.removeChild(chain.lastChild);
        }

        // Update the selection highlight in the current step
        if (stepIndex === 0) {
            this.renderNs3451Codes();
        } else {
            const stepEl = chain.children[stepIndex];
            if (stepEl) {
                stepEl.querySelectorAll('.step-code-item').forEach(el => {
                    el.classList.toggle('selected', parseInt(el.dataset.codeId) === codeInfo.codeId);
                });
            }
        }

        // Append the next mapping step
        await this.appendExplorerMappingStep(codeInfo.codeId, stepIndex + 1);
        this.updateExplorerBreadcrumb();
    },

    // Ensure classification-code data is cached (crosswalks are fetched per-code on demand)
    async ensureExplorerCache() {
        if (!this.explorerAllCodes) {
            const codes = await this.api('ClassificationCodes');
            this.explorerAllCodes = codes;
            this.explorerCodesMap = new Map(codes.map(c => [c.classificationCodeID, c]));
            // Pre-build per-standard code string sets for depth calculation in step columns
            this.explorerCodesByStandard = new Map();
            for (const c of codes) {
                if (!this.explorerCodesByStandard.has(c.standardID)) {
                    this.explorerCodesByStandard.set(c.standardID, new Set());
                }
                this.explorerCodesByStandard.get(c.standardID).add(c.code);
            }
        }
    },

    // Append a new mapping step column to the explorer chain
    async appendExplorerMappingStep(codeId, stepNumber) {
        const chain = document.getElementById('explorer-chain');

        // Placeholder column while loading
        const stepEl = document.createElement('div');
        stepEl.className = 'explorer-step';
        stepEl.dataset.stepIndex = stepNumber;
        stepEl.innerHTML = '<div class="step-loading"><div class="spinner"></div>Laster…</div>';
        chain.appendChild(stepEl);
        stepEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });

        try {
            await this.ensureExplorerCache();

            // Per-code crosswalk cache — avoids re-fetching when navigating back
            if (!this.explorerCwCache) this.explorerCwCache = new Map();
            if (!this.explorerCwCache.has(codeId)) {
                const data = await this.api('Crosswalks/byCode/' + codeId);
                this.explorerCwCache.set(codeId, data);
            }
            const relevantCrosswalks = this.explorerCwCache.get(codeId);

            if (relevantCrosswalks.length === 0) {
                stepEl.innerHTML = `
                    <div class="step-header">
                        ${this._explorerStepFromHeader(codeId)}
                    </div>
                    <div class="step-codes">
                        <div class="step-empty">Ingen kryssreferanser funnet for denne koden</div>
                    </div>`;
                return;
            }

            // Resolve mapped codes, deduplicating by mappedCodeId.
            // The same (sourceID, targetID) pair can appear in multiple crosswalk rows
            // (once per ItemID) and a bidirectional pair (A→B + B→A) also resolves
            // to the same code twice — both causes are handled here.
            const mappingsMap = new Map(); // codeId → entry
            for (const cw of relevantCrosswalks) {
                const isSource = cw.sourceID === codeId;
                const mappedCodeId = isSource ? cw.targetID : cw.sourceID;
                if (!mappedCodeId) continue;
                const mappedCode = this.explorerCodesMap.get(mappedCodeId);
                if (!mappedCode) continue;

                if (!mappingsMap.has(mappedCodeId)) {
                    const standard = this.standards.find(s => s.standardID === mappedCode.standardID);
                    mappingsMap.set(mappedCodeId, {
                        codeId: mappedCodeId,
                        code: mappedCode.code,
                        name: mappedCode.name,
                        standardId: mappedCode.standardID,
                        standardName: standard?.standardNumberDated || 'Ukjent',
                        relationships: new Set()
                    });
                }
                if (cw.relationshipType) {
                    mappingsMap.get(mappedCodeId).relationships.add(cw.relationshipType);
                }
            }
            const mappings = Array.from(mappingsMap.values()).map(m => ({
                ...m,
                relationship: m.relationships.size > 0 ? [...m.relationships].join(', ') : null
            }));

            // Group by standard, sort each group hierarchically
            const grouped = {};
            for (const m of mappings) {
                if (!grouped[m.standardName]) grouped[m.standardName] = [];
                grouped[m.standardName].push(m);
            }
            for (const stdName of Object.keys(grouped)) {
                grouped[stdName].sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
            }

            const selectedId = this.explorerChain.length > stepNumber
                ? this.explorerChain[stepNumber].codeId
                : null;

            let codesHtml = '';
            for (const [stdName, stdMappings] of Object.entries(grouped)) {
                codesHtml += `<div class="step-group-header">${this.escapeHtml(stdName)}</div>`;
                // Use all codes of this standard for accurate depth, fall back to mapped-only set
                const firstMapping = stdMappings[0];
                const stdCodeSet = (firstMapping && this.explorerCodesByStandard?.get(firstMapping.standardId))
                    || new Set(stdMappings.map(m => m.code));
                for (const m of stdMappings) {
                    const depth = this._codeDepth(m.code, stdCodeSet);
                    codesHtml += `
                        <div class="step-code-item ${selectedId === m.codeId ? 'selected' : ''}"
                             data-code-id="${m.codeId}" data-step="${stepNumber}" data-depth="${depth}">
                            <span class="step-code-badge${depth > 0 ? ' small' : ''}">${this.escapeHtml(m.code)}</span>
                            <span class="step-code-name">${this.escapeHtml(m.name)}</span>
                            ${m.relationship ? `<span class="step-code-rel">${this.escapeHtml(m.relationship)}</span>` : ''}
                        </div>`;
                }
            }

            stepEl.innerHTML = `
                <div class="step-header">
                    ${this._explorerStepFromHeader(codeId)}
                </div>
                <div class="step-codes">${codesHtml}</div>`;

            // Attach click handlers
            stepEl.querySelectorAll('.step-code-item').forEach(el => {
                el.addEventListener('click', () => {
                    const cId = parseInt(el.dataset.codeId);
                    const sIdx = parseInt(el.dataset.step);
                    const m = mappings.find(mp => mp.codeId === cId);
                    if (m) this.selectExplorerCode(m, sIdx);
                });
            });

            stepEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });

        } catch (error) {
            console.error('Error loading explorer step:', error);
            stepEl.innerHTML = '<div class="step-loading">Feil ved lasting</div>';
        }
    },

    // Helper: build the "from code" header for a mapping step
    _explorerStepFromHeader(codeId) {
        const code = this.explorerCodesMap?.get(codeId)
            || this.ns3451AllCodes.find(c => c.classificationCodeID === codeId);
        const standard = code
            ? this.standards.find(s => s.standardID === code.standardID)
            : null;
        return `
            <div class="step-from-label">Kryssreferanser fra</div>
            <div class="step-from-code-row">
                <span class="step-code-badge small">${this.escapeHtml(code?.code || '')}</span>
                <span class="step-from-name">${this.escapeHtml(code?.name || '')}</span>
            </div>
            <div class="step-from-standard">${this.escapeHtml(standard?.standardNumberDated || '')}</div>`;
    },

    // Update the breadcrumb trail above the chain
    updateExplorerBreadcrumb() {
        const container = document.getElementById('explorer-breadcrumb');
        if (this.explorerChain.length === 0) {
            container.classList.add('hidden');
            return;
        }
        container.classList.remove('hidden');

        const baseStandard = this.standards.find(s => s.standardID === this.ns3451StandardId);
        const baseLabel = baseStandard ? baseStandard.standardNumberDated + ' Explorer' : 'Explorer';
        let html = `<button class="breadcrumb-item" onclick="app.resetExplorer()">${this.escapeHtml(baseLabel)}</button>`;
        this.explorerChain.forEach((entry, i) => {
            const isCurrent = i === this.explorerChain.length - 1;
            html += `<span class="breadcrumb-sep">›</span>
                <button class="breadcrumb-item ${isCurrent ? 'breadcrumb-current' : ''}"
                        onclick="app.navigateExplorerBreadcrumb(${i})">
                    <span class="breadcrumb-std-tag">${this.escapeHtml(entry.standardName)}</span>
                    ${this.escapeHtml(entry.code)}
                </button>`;
        });
        container.innerHTML = html;
    },

    // Reset the explorer to the initial state
    resetExplorer() {
        this.explorerChain = [];
        const chain = document.getElementById('explorer-chain');
        while (chain.children.length > 1) {
            chain.removeChild(chain.lastChild);
        }
        this.renderNs3451Codes();
        this.updateExplorerBreadcrumb();
    },

    // Navigate back to a breadcrumb entry at chain index N
    navigateExplorerBreadcrumb(index) {
        if (index >= this.explorerChain.length - 1) return;

        this.explorerChain = this.explorerChain.slice(0, index + 1);

        // Remove DOM steps beyond index + 1
        const chain = document.getElementById('explorer-chain');
        while (chain.children.length > index + 2) {
            chain.removeChild(chain.lastChild);
        }

        // Re-render step at 'index' to reflect current selection (clear forward choices)
        if (index === 0) {
            this.renderNs3451Codes();
        } else {
            const stepEl = chain.children[index];
            if (stepEl) {
                stepEl.querySelectorAll('.step-code-item').forEach(el => {
                    el.classList.toggle('selected',
                        parseInt(el.dataset.codeId) === this.explorerChain[index].codeId);
                });
            }
        }
        // Clear selection in the next step (we're no longer going forward from it)
        const nextStepEl = chain.children[index + 1];
        if (nextStepEl) {
            nextStepEl.querySelectorAll('.step-code-item').forEach(el => el.classList.remove('selected'));
        }

        this.updateExplorerBreadcrumb();
    },

    // Escape HTML
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // ========== ADMIN / DATA VALIDATION ==========
    
    // Cleanup invalid crosswalks
    async cleanupCrosswalks(dryRun = true) {
        try {
            const result = await this.api(`Admin/cleanup/crosswalks?dryRun=${dryRun}`, {
                method: 'POST'
            });
            
            console.log('Cleanup Result:', result);
            
            if (dryRun) {
                this.showToast(
                    `Found ${result.invalidCrosswalksFound} invalid crosswalks. ` +
                    `Call app.cleanupCrosswalks(false) to delete them.`, 
                    'warning'
                );
            } else {
                this.showToast(
                    `Successfully deleted ${result.invalidCrosswalksFound} invalid crosswalks`, 
                    'success'
                );
                // Reload data
                this.loadDashboard();
            }
            
            return result;
        } catch (error) {
            console.error('Error cleaning up crosswalks:', error);
            this.showToast('Error during cleanup', 'error');
        }
    },
    
    // Get data quality summary
    async checkDataQuality() {
        try {
            const quality = await this.api('Admin/data-quality');
            console.log('=== DATA QUALITY SUMMARY ===');
            console.log('Crosswalks:', quality.crosswalks);
            console.log('Codes:', quality.codes);
            
            this.showToast(
                `Data Quality: ${quality.crosswalks.validPercentage}% valid crosswalks, ` +
                `${quality.codes.validPercentage}% valid codes`,
                quality.crosswalks.validPercentage < 90 ? 'warning' : 'success'
            );
            
            return quality;
        } catch (error) {
            console.error('Error checking data quality:', error);
            this.showToast('Error checking data quality', 'error');
        }
    },

    // ========== AUTO-MATCHING / CODE MAPPER ==========
    
    // Find matches between two standards
    async findMatches(sourceStandardId, targetStandardId, minConfidence = 0.7) {
        try {
            const report = await this.api(
                `Matching/find-matches/${sourceStandardId}/${targetStandardId}?minConfidence=${minConfidence}`
            );
            
            console.log('=== MATCHING REPORT ===');
            console.log(`Found ${report.totalMatches} potential matches in ${report.durationSeconds.toFixed(2)}s`);
            console.log(`Confidence threshold: ${minConfidence * 100}%`);
            
            if (report.potentialMatches.length > 0) {
                console.log('\nTop 10 matches:');
                console.table(report.potentialMatches.slice(0, 10).map(m => ({
                    SourceCode: m.sourceCode.code,
                    SourceName: m.sourceCode.name,
                    TargetCode: m.targetCode.code,
                    TargetName: m.targetCode.name,
                    Confidence: (m.confidenceScore * 100).toFixed(1) + '%',
                    Type: m.matchType
                })));
            }
            
            this.showToast(`Found ${report.totalMatches} potential matches`, 'success');
            
            return report;
        } catch (error) {
            console.error('Error finding matches:', error);
            this.showToast('Error finding matches', 'error');
        }
    },
    
    // Find matches for a specific standard against all others
    async findMatchesForStandard(sourceStandardId, minConfidence = 0.7) {
        try {
            const report = await this.api(
                `Matching/find-matches/${sourceStandardId}?minConfidence=${minConfidence}`
            );
            
            console.log('=== MATCHING REPORT ===');
            console.log(`Found ${report.totalMatches} potential matches in ${report.durationSeconds.toFixed(2)}s`);
            
            // Group by target standard
            const byStandard = {};
            for (const match of report.potentialMatches) {
                const stdId = match.targetCode.standardID;
                if (!byStandard[stdId]) {
                    byStandard[stdId] = [];
                }
                byStandard[stdId].push(match);
            }
            
            console.log('\nMatches by target standard:');
            for (const [stdId, matches] of Object.entries(byStandard)) {
                console.log(`  Standard ${stdId}: ${matches.length} matches`);
            }
            
            this.showToast(`Found ${report.totalMatches} potential matches`, 'success');
            
            return report;
        } catch (error) {
            console.error('Error finding matches:', error);
            this.showToast('Error finding matches', 'error');
        }
    },
    
    // Auto-match and create crosswalks automatically
    async autoMap(sourceStandardId = null, targetStandardId = null, options = {}) {
        const defaultOptions = {
            minConfidence: 0.7,
            autoCreateThreshold: 0.9,
            maxResults: 1000,
            useExactMatch: true,
            useNameMatch: true,
            useFuzzyMatch: true,
            useDescriptionMatch: true,
            usePartialMatch: true,
            useKeywordMatch: true
        };
        
        const mergedOptions = { ...defaultOptions, ...options };
        
        try {
            const request = {
                options: {
                    sourceStandardId: sourceStandardId,
                    targetStandardId: targetStandardId,
                    minimumConfidence: mergedOptions.minConfidence,
                    maxResults: mergedOptions.maxResults,
                    useExactMatch: mergedOptions.useExactMatch,
                    useNameMatch: mergedOptions.useNameMatch,
                    useFuzzyMatch: mergedOptions.useFuzzyMatch,
                    useDescriptionMatch: mergedOptions.useDescriptionMatch,
                    usePartialMatch: mergedOptions.usePartialMatch,
                    useKeywordMatch: mergedOptions.useKeywordMatch
                },
                autoCreateThreshold: mergedOptions.autoCreateThreshold,
                defaultItemId: 1
            };
            
            console.log('Starting auto-mapping...');
            const result = await this.api('Matching/auto-map', {
                method: 'POST',
                body: JSON.stringify(request)
            });
            
            console.log('=== AUTO-MAPPING RESULTS ===');
            console.log(`Total matches found: ${result.totalMatchesFound}`);
            console.log(`Matches above ${mergedOptions.autoCreateThreshold * 100}% confidence: ${result.matchesAboveThreshold}`);
            console.log(`Crosswalks created: ${result.crosswalksCreated}`);
            console.log(`Duration: ${result.duration.toFixed(2)}s`);
            
            if (result.report.matches.length > 0) {
                console.log('\nSample of created mappings:');
                console.table(result.report.matches.map(m => ({
                    Source: `${m.sourceCode} (${m.sourceName})`,
                    Target: `${m.targetCode} (${m.targetName})`,
                    Confidence: (m.confidence * 100).toFixed(1) + '%',
                    Type: m.matchType
                })));
            }
            
            this.showToast(
                `Auto-mapping complete! Created ${result.crosswalksCreated} crosswalks from ${result.totalMatchesFound} matches`,
                'success'
            );
            
            // Reload dashboard to show updated counts
            this.loadDashboard();
            
            return result;
        } catch (error) {
            console.error('Error during auto-mapping:', error);
            this.showToast('Error during auto-mapping', 'error');
        }
    },
    
    // Create crosswalks from a matching report
    async createCrosswalksFromMatches(matches, defaultItemId = 1) {
        try {
            const result = await this.api('Matching/create-crosswalks', {
                method: 'POST',
                body: JSON.stringify({
                    matches: matches,
                    defaultItemId: defaultItemId
                })
            });
            
            console.log(`Created ${result.created} crosswalks`);
            this.showToast(result.message, 'success');
            this.loadDashboard();
            
            return result;
        } catch (error) {
            console.error('Error creating crosswalks:', error);
            this.showToast('Error creating crosswalks', 'error');
        }
    },

    // ========== IMPORT/EXPORT ==========
    
    // Export classification codes to CSV
    async exportCodes(standardId = null) {
        try {
            const url = standardId 
                ? `/api/ImportExport/codes/export?standardId=${standardId}`
                : '/api/ImportExport/codes/export';
            
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = `codes_${standardId || 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            window.URL.revokeObjectURL(downloadUrl);
            
            this.showToast('Codes exported successfully!', 'success');
            this.trackActivity('export_codes', `Exported codes ${standardId ? `for standard ${standardId}` : 'for all standards'}`);
        } catch (error) {
            console.error('Export error:', error);
            this.showToast('Error exporting codes', 'error');
        }
    },
    
    // Export crosswalks to CSV
    async exportCrosswalks() {
        try {
            const response = await fetch('/api/ImportExport/crosswalks/export', {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `crosswalks_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            window.URL.revokeObjectURL(url);
            
            this.showToast('Crosswalks exported successfully!', 'success');
            this.trackActivity('export_crosswalks', 'Exported all crosswalks');
        } catch (error) {
            console.error('Export error:', error);
            this.showToast('Error exporting crosswalks', 'error');
        }
    },
    
    // Import codes from CSV (via file input)
    async importCodesFromFile(file, standardId) {
        try {
            const text = await file.text();
            
            const result = await this.api(`ImportExport/codes/import/${standardId}`, {
                method: 'POST',
                body: JSON.stringify({ csvContent: text })
            });
            
            this.showToast(
                `Import complete! Imported: ${result.imported}, Skipped: ${result.skipped}, Errors: ${result.errors.length}`,
                result.errors.length > 0 ? 'warning' : 'success'
            );
            
            if (result.errors.length > 0) {
                console.log('Import errors:', result.errors);
            }
            
            this.trackActivity('import_codes', `Imported ${result.imported} codes to standard ${standardId}`);
            this.loadClassificationCodes();
            
            return result;
        } catch (error) {
            console.error('Import error:', error);
            this.showToast('Error importing codes', 'error');
        }
    },
    
    // Get mapping coverage statistics
    async getMappingCoverage() {
        try {
            const coverage = await this.api('ImportExport/coverage');
            
            console.log('=== MAPPING COVERAGE ===');
            console.log(`Overall: ${coverage.overallCoverage.toFixed(1)}% (${coverage.totalMappedCodes}/${coverage.totalCodes} codes)`);
            console.log(`Total crosswalks: ${coverage.totalCrosswalks}`);
            console.log('\nBy Standard:');
            console.table(coverage.standardCoverage.map(s => ({
                Standard: s.standardName,
                Total: s.totalCodes,
                Mapped: s.mappedCodes,
                Unmapped: s.unmappedCodes,
                Coverage: s.coveragePercentage.toFixed(1) + '%'
            })));
            
            return coverage;
        } catch (error) {
            console.error('Error getting coverage:', error);
            this.showToast('Error loading coverage data', 'error');
        }
    },

    // ========== KEYBOARD SHORTCUTS ==========
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + K: Quick search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('global-search')?.focus();
            }
            
            // Ctrl/Cmd + M: Create new mapping
            if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
                e.preventDefault();
                this.showModal('crosswalk');
            }
            
            // Ctrl/Cmd + E: Export
            if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
                e.preventDefault();
                this.exportCodes();
            }
            
            // Escape: Close modal
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    },
    
    // ========== ACTIVITY TRACKING ==========
    
    trackActivity(action, description) {
        const activity = {
            action,
            description,
            timestamp: new Date().toISOString(),
            user: this.currentUser
        };
        
        this.recentActivity.unshift(activity);
        
        // Keep only last 50 activities
        if (this.recentActivity.length > 50) {
            this.recentActivity = this.recentActivity.slice(0, 50);
        }
        
        // Save to localStorage
        localStorage.setItem('recentActivity', JSON.stringify(this.recentActivity));
    },
    
    loadRecentActivity() {
        const stored = localStorage.getItem('recentActivity');
        if (stored) {
            try {
                this.recentActivity = JSON.parse(stored);
            } catch (e) {
                this.recentActivity = [];
            }
        }
    },
    
    // ========== BATCH OPERATIONS ==========
    
    async batchDeleteCodes(codeIds) {
        if (!confirm(`Delete ${codeIds.length} codes? This cannot be undone.`)) {
            return;
        }
        
        let deleted = 0;
        let errors = 0;
        
        for (const id of codeIds) {
            try {
                await this.api(`ClassificationCodes/${id}`, { method: 'DELETE' });
                deleted++;
            } catch (e) {
                errors++;
            }
        }
        
        this.showToast(`Deleted ${deleted} codes. Errors: ${errors}`, errors > 0 ? 'warning' : 'success');
        this.trackActivity('batch_delete', `Deleted ${deleted} codes`);
        this.loadClassificationCodes();
    },
    
    async batchDeleteCrosswalks(crosswalkIds) {
        if (!confirm(`Delete ${crosswalkIds.length} crosswalks? This cannot be undone.`)) {
            return;
        }
        
        let deleted = 0;
        let errors = 0;
        
        for (const id of crosswalkIds) {
            try {
                await this.api(`Crosswalks/${id}`, { method: 'DELETE' });
                deleted++;
            } catch (e) {
                errors++;
            }
        }
        
        this.showToast(`Deleted ${deleted} crosswalks. Errors: ${errors}`, errors > 0 ? 'warning' : 'success');
        this.trackActivity('batch_delete', `Deleted ${deleted} crosswalks`);
        this.loadCrosswalks();
    },

    // ========== UI PANELS ==========
    
    // Show mapping coverage panel
    async showMappingCoveragePanel() {
        const panel = document.getElementById('coverage-panel');
        const summaryDiv = document.getElementById('coverage-summary');
        const detailsDiv = document.getElementById('coverage-details');
        
        panel.classList.remove('hidden');
        summaryDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Loading coverage data...</div>';
        detailsDiv.innerHTML = '';
        
        try {
            const coverage = await this.api('ImportExport/coverage');
            
            // Summary
            summaryDiv.innerHTML = `
                <div class="coverage-stat">
                    <div class="coverage-stat-value">${coverage.overallCoverage.toFixed(1)}%</div>
                    <div class="coverage-stat-label">Overall Coverage</div>
                </div>
                <div class="coverage-stat">
                    <div class="coverage-stat-value">${coverage.totalMappedCodes.toLocaleString()}</div>
                    <div class="coverage-stat-label">Mapped Codes</div>
                </div>
                <div class="coverage-stat">
                    <div class="coverage-stat-value">${(coverage.totalCodes - coverage.totalMappedCodes).toLocaleString()}</div>
                    <div class="coverage-stat-label">Unmapped Codes</div>
                </div>
                <div class="coverage-stat">
                    <div class="coverage-stat-value">${coverage.totalCrosswalks.toLocaleString()}</div>
                    <div class="coverage-stat-label">Total Crosswalks</div>
                </div>
            `;
            
            // Details by standard
            detailsDiv.innerHTML = `
                <h4>Coverage by Standard</h4>
                <div class="coverage-table">
                    ${coverage.standardCoverage.map(s => `
                        <div class="coverage-row">
                            <div class="coverage-standard">${this.escapeHtml(s.standardName)}</div>
                            <div class="coverage-bar-container">
                                <div class="coverage-bar" style="width: ${s.coveragePercentage}%">
                                    <span>${s.coveragePercentage.toFixed(1)}%</span>
                                </div>
                            </div>
                            <div class="coverage-numbers">
                                ${s.mappedCodes}/${s.totalCodes}
                                <span class="unmapped-count">${s.unmappedCodes} unmapped</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } catch (error) {
            summaryDiv.innerHTML = '<div class="error-message">Error loading coverage data</div>';
        }
    },
    
    // Show import codes dialog
    showImportCodesDialog() {
        const standardId = document.getElementById('standard-filter').value;
        
        if (!standardId) {
            this.showToast('Please select a standard first', 'error');
            return;
        }
        
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (file) {
                await this.importCodesFromFile(file, parseInt(standardId));
            }
        };
        input.click();
    },

    // ==========================================
    // IFC ENRICHMENT FUNCTIONS
    // ==========================================

    currentIfcFile: null,
    ifcAnalysisResult: null,

    // Initialize IFC enrichment section
    initIfcEnrichment() {
        const fileInput = document.getElementById('ifc-file-input');
        const uploadArea = document.getElementById('ifc-upload-area');
        
        // File input change handler
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.handleIfcFileUpload(file);
            }
        });

        // Drag and drop handlers
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            const file = e.dataTransfer.files[0];
            if (file && file.name.endsWith('.ifc')) {
                this.handleIfcFileUpload(file);
            } else {
                this.showToast('Please upload an IFC file (.ifc)', 'error');
            }
        });

        // Standard selection change
        const standardSelect = document.getElementById('enrichment-standard');
        if (standardSelect) {
            standardSelect.addEventListener('change', () => {
                this.showMappingPreview();
            });
        }
    },

    // Handle IFC file upload
    async handleIfcFileUpload(file) {
        if (!file.name.endsWith('.ifc')) {
            this.showToast('Please select an IFC file (.ifc)', 'error');
            return;
        }

        this.currentIfcFile = file;

        // Show file info
        const fileInfo = document.getElementById('ifc-file-info');
        fileInfo.innerHTML = `
            <div class="file-details">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                </svg>
                <div style="flex: 1;">
                    <strong>${file.name}</strong>
                    <small>${this.formatFileSize(file.size)}</small>
                </div>
                <button onclick="app.viewIfcFile()" class="btn btn-secondary" style="padding: 0.5rem 1rem; margin-right: 0.5rem;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                    View in 3D
                </button>
                <button onclick="app.removeIfcFile()" class="btn-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
        `;
        fileInfo.classList.remove('hidden');

        // Analyze the file
        await this.analyzeIfcFile(file);
    },

    // Remove IFC file
    removeIfcFile() {
        this.currentIfcFile = null;
        this.ifcAnalysisResult = null;
        document.getElementById('ifc-file-input').value = '';
        document.getElementById('ifc-file-info').classList.add('hidden');
        document.getElementById('enrichment-step-2').classList.add('hidden');
        document.getElementById('enrichment-step-3').classList.add('hidden');
        document.getElementById('enrichment-step-4').classList.add('hidden');
    },

    // View IFC file in 3D viewer
    viewIfcFile() {
        if (!this.currentIfcFile) {
            this.showToast('No IFC file loaded', 'error');
            return;
        }

        // Store file in sessionStorage to pass to viewer
        const reader = new FileReader();
        reader.onload = (e) => {
            sessionStorage.setItem('ifcFileData', e.target.result);
            sessionStorage.setItem('ifcFileName', this.currentIfcFile.name);
            // Open the basic viewer which now supports loading files from sessionStorage
            window.open('/ifc-viewer-basic.html', '_blank');
        };
        reader.readAsDataURL(this.currentIfcFile);
    },

    // Analyze IFC file
    async analyzeIfcFile(file) {
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/IfcEnrichment/analyze', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                },
                body: formData
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to analyze IFC file');
            }

            const data = await response.json();
            this.ifcAnalysisResult = data.analysis;

            // Display analysis results
            this.displayAnalysisResults(data.analysis);

            // Populate standards dropdown
            this.populateEnrichmentStandards(data.availableStandards);

            // Show next steps
            document.getElementById('enrichment-step-2').classList.remove('hidden');
            document.getElementById('enrichment-step-3').classList.remove('hidden');
            document.getElementById('enrichment-step-4').classList.remove('hidden');

        } catch (error) {
            console.error('Error analyzing IFC file:', error);
            this.showToast('Error analyzing IFC file: ' + error.message, 'error');
        }
    },

    // Display analysis results
    displayAnalysisResults(analysis) {
        const resultsDiv = document.getElementById('ifc-analysis-results');
        
        let html = `
            <div class="analysis-summary">
                <div class="stat-item">
                    <span class="stat-label">Total Entities:</span>
                    <span class="stat-value">${analysis.totalEntities}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Already Classified:</span>
                    <span class="stat-value">${analysis.entitiesWithClassification}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Ready to Enrich:</span>
                    <span class="stat-value">${analysis.entitiesWithoutClassification}</span>
                </div>
            </div>
            
            <h5>Entity Types Found:</h5>
            <div class="entity-types">
        `;

        // Sort entity counts by count (descending)
        const sortedEntities = Object.entries(analysis.entityCounts)
            .sort((a, b) => b[1] - a[1]);

        for (const [entityType, count] of sortedEntities) {
            html += `
                <div class="entity-type-item">
                    <span class="entity-name">${entityType}</span>
                    <span class="entity-count">${count}</span>
                </div>
            `;
        }

        html += `</div>`;
        resultsDiv.innerHTML = html;
    },

    // Populate enrichment standards dropdown
    populateEnrichmentStandards(standards) {
        const select = document.getElementById('enrichment-standard');
        select.innerHTML = '<option value="">Select standard...</option>';
        
        for (const standard of standards) {
            const option = document.createElement('option');
            option.value = standard.standardID;
            option.textContent = `${standard.standardNumber} - ${standard.name}`;
            select.appendChild(option);
        }
    },

    // Show mapping preview
    async showMappingPreview() {
        const standardId = document.getElementById('enrichment-standard').value;
        if (!standardId) {
            document.getElementById('mapping-preview').classList.add('hidden');
            return;
        }

        try {
            const response = await fetch(`/api/IfcEnrichment/preview/${standardId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load mapping preview');
            }

            const data = await response.json();
            this.displayMappingPreview(data);

        } catch (error) {
            console.error('Error loading mapping preview:', error);
            this.showToast('Error loading mapping preview: ' + error.message, 'error');
        }
    },

    // Display mapping preview
    displayMappingPreview(data) {
        const previewDiv = document.getElementById('mapping-preview');
        
        let html = `
            <h5>Mapping Preview: ${data.targetStandard.name}</h5>
            <p>Available mappings from IFC to ${data.targetStandard.standardNumber}</p>
            <div class="mapping-list">
        `;

        if (data.mappings.length === 0) {
            html += `
                <div class="empty-state">
                    <p>⚠️ No mappings available for this standard.</p>
                    <p>Please create crosswalks in Database Admin → Relationship Builder</p>
                </div>
            `;
        } else {
            for (const mapping of data.mappings) {
                html += `
                    <div class="mapping-item">
                        <span class="ifc-entity">${mapping.ifcEntity}</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                            <line x1="5" y1="12" x2="19" y2="12"/>
                            <polyline points="12 5 19 12 12 19"/>
                        </svg>
                        <span class="target-code">${mapping.targetCode}</span>
                        <span class="target-name">${mapping.targetName}</span>
                    </div>
                `;
            }
        }

        html += `
            </div>
            <div class="mapping-stats">
                <strong>${data.totalMappings}</strong> IFC entities can be enriched with ${data.targetStandard.name}
            </div>
        `;

        previewDiv.innerHTML = html;
        previewDiv.classList.remove('hidden');
    },

    // Enrich IFC file
    async enrichIfc() {
        if (!this.currentIfcFile) {
            this.showToast('Please upload an IFC file first', 'error');
            return;
        }

        const standardId = document.getElementById('enrichment-standard').value;
        if (!standardId) {
            this.showToast('Please select a classification standard', 'error');
            return;
        }

        const overwrite = document.getElementById('enrichment-overwrite').checked;

        try {
            // Show progress
            const progressDiv = document.getElementById('enrichment-progress');
            progressDiv.innerHTML = `
                <div class="progress-message">
                    <div class="spinner"></div>
                    <p>Enriching IFC file...</p>
                </div>
            `;
            progressDiv.classList.remove('hidden');

            const formData = new FormData();
            formData.append('file', this.currentIfcFile);
            formData.append('targetStandardId', standardId);
            formData.append('overwriteExisting', overwrite);

            const response = await fetch('/api/IfcEnrichment/enrich/download', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                },
                body: formData
            });

            progressDiv.classList.add('hidden');

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to enrich IFC file');
            }

            // Download the enriched file
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            
            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = 'enriched.ifc';
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?([^"]+)"?/);
                if (match) filename = match[1];
            } else {
                const originalName = this.currentIfcFile.name.replace('.ifc', '');
                filename = `${originalName}_enriched.ifc`;
            }
            
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            // Show success message
            const resultDiv = document.getElementById('enrichment-result');
            resultDiv.innerHTML = `
                <div class="success-message">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="48" height="48">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <h4>Enrichment Complete!</h4>
                    <p>Your IFC file has been enriched with classification codes.</p>
                    <p><strong>Downloaded:</strong> ${filename}</p>
                </div>
            `;
            resultDiv.classList.remove('hidden');

            this.showToast('IFC file enriched successfully!', 'success');
            this.trackActivity('enrich', `Enriched ${this.currentIfcFile.name}`);

        } catch (error) {
            console.error('Error enriching IFC file:', error);
            document.getElementById('enrichment-progress').classList.add('hidden');
            this.showToast('Error enriching IFC file: ' + error.message, 'error');
        }
    },

    // Reset enrichment workflow
    resetEnrichment() {
        this.removeIfcFile();
        document.getElementById('enrichment-standard').value = '';
        document.getElementById('enrichment-overwrite').checked = false;
        document.getElementById('enrichment-result').classList.add('hidden');
        document.getElementById('mapping-preview').classList.add('hidden');
    },

    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    },

    // ==========================================
    // IFC VALIDATION FUNCTIONS
    // ==========================================

    initIfcValidation() {
        if (!this.ifcValidator && window.IfcValidator) {
            this.ifcValidator = new window.IfcValidator();
        }
        if (!this.ifcAutofixAssistant && window.IfcAutofixAssistant) {
            this.ifcAutofixAssistant = new window.IfcAutofixAssistant();
        }

        if (this.validationInitialized) return;

        const fileInput = document.getElementById('ifc-validation-file-input');
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) this.handleValidationIfcFile(file);
        });

        const bindFilter = (id) => {
            const el = document.getElementById(id);
            el?.addEventListener('input', () => this.renderValidationIssues());
            el?.addEventListener('change', () => this.renderValidationIssues());
        };
        bindFilter('ifc-validation-filter-severity');
        bindFilter('ifc-validation-filter-rule');
        bindFilter('ifc-validation-filter-type');
        bindFilter('ifc-validation-filter-search');

        const bindFixFilter = (id) => {
            const el = document.getElementById(id);
            el?.addEventListener('input', () => this.renderFixList());
            el?.addEventListener('change', () => this.renderFixList());
        };
        bindFixFilter('ifc-fix-filter-category');
        bindFixFilter('ifc-fix-filter-rule');
        bindFixFilter('ifc-fix-filter-type');
        bindFixFilter('ifc-fix-filter-search');

        this.validationInitialized = true;
    },

    handleValidationIfcFile(file) {
        if (!file.name.toLowerCase().endsWith('.ifc')) {
            this.showToast('Please select an IFC file (.ifc)', 'error');
            return;
        }

        this.validationIfcFile = file;
        this.validationRun = null;

        const info = document.getElementById('ifc-validation-file-info');
        info.innerHTML = `
            <div class="file-details">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                </svg>
                <div style="flex:1;">
                    <strong>${file.name}</strong>
                    <small>${this.formatFileSize(file.size)}</small>
                </div>
            </div>
        `;
        info.classList.remove('hidden');

        document.getElementById('ifc-validation-summary-card').classList.add('hidden');
        document.getElementById('ifc-validation-results-card').classList.add('hidden');
        document.getElementById('ifc-validation-issues').innerHTML = '';
        document.getElementById('ifc-validation-filter-severity').value = 'all';
        document.getElementById('ifc-validation-filter-rule').innerHTML = '<option value="all">All</option>';
        document.getElementById('ifc-validation-filter-type').innerHTML = '<option value="all">All</option>';
        document.getElementById('ifc-validation-filter-search').value = '';
        document.getElementById('ifc-autofix-card').classList.add('hidden');
        document.getElementById('ifc-fix-list').innerHTML = '';
        document.getElementById('ifc-autofix-summary').innerHTML = '';
        this.validationModelOriginal = null;
        this.validationModelPatched = null;
        this.validationFixProposals = [];
        this.validationAppliedFixes = [];
        this.validationPatchReport = null;
    },

    async runIfcValidation() {
        if (!this.validationIfcFile) {
            this.showToast('Select an IFC file first', 'error');
            return;
        }
        if (!this.ifcValidator) {
            this.showToast('Validator module not available', 'error');
            return;
        }

        const runBtn = document.getElementById('ifc-validation-run-btn');
        const originalText = runBtn.textContent;
        runBtn.disabled = true;
        runBtn.textContent = 'Running...';

        try {
            this.validationRun = await this.ifcValidator.validateIfcFile(this.validationIfcFile);
            this.validationModelOriginal = await this.ifcValidator.buildModelIndex(this.validationIfcFile);
            this.validationModelPatched = null;
            this.validationFixProposals = [];
            this.validationAppliedFixes = [];
            this.validationPatchReport = null;
            document.getElementById('ifc-autofix-card').classList.remove('hidden');
            this.renderAutofixSummary();
            this.renderValidationSummary();
            this.populateValidationFilters();
            this.renderValidationIssues();
            this.showToast(`Validation complete: ${this.validationRun.summary.totalIssues} issues`, 'success');
        } catch (error) {
            console.error('Validation failed', error);
            this.showToast('Validation failed: ' + error.message, 'error');
        } finally {
            runBtn.disabled = false;
            runBtn.textContent = originalText;
        }
    },

    renderValidationSummary() {
        if (!this.validationRun) return;
        const s = this.validationRun.summary;
        const summary = document.getElementById('ifc-validation-summary');
        summary.innerHTML = `
            <div class="validation-summary-item"><div class="label">Total issues</div><div class="value">${s.totalIssues}</div></div>
            <div class="validation-summary-item"><div class="label">Errors</div><div class="value">${s.errors}</div></div>
            <div class="validation-summary-item"><div class="label">Warnings</div><div class="value">${s.warnings}</div></div>
            <div class="validation-summary-item"><div class="label">Info</div><div class="value">${s.infos}</div></div>
            <div class="validation-summary-item"><div class="label">Objects in scope</div><div class="value">${s.objectsInScope}</div></div>
        `;
        document.getElementById('ifc-validation-summary-card').classList.remove('hidden');
        document.getElementById('ifc-validation-results-card').classList.remove('hidden');
    },

    populateValidationFilters() {
        if (!this.validationRun) return;

        const ruleSelect = document.getElementById('ifc-validation-filter-rule');
        const typeSelect = document.getElementById('ifc-validation-filter-type');

        const rules = Array.from(new Set(this.validationRun.issues.map(i => i.ruleId))).sort();
        const types = Array.from(new Set(this.validationRun.issues.map(i => i.ifcType))).sort();

        ruleSelect.innerHTML = '<option value="all">All</option>' + rules.map(r => `<option value="${r}">${r}</option>`).join('');
        typeSelect.innerHTML = '<option value="all">All</option>' + types.map(t => `<option value="${t}">${t}</option>`).join('');
    },

    renderValidationIssues() {
        if (!this.validationRun || !this.ifcValidator) return;

        const filter = {
            severity: document.getElementById('ifc-validation-filter-severity').value,
            ruleId: document.getElementById('ifc-validation-filter-rule').value,
            ifcType: document.getElementById('ifc-validation-filter-type').value,
            search: document.getElementById('ifc-validation-filter-search').value
        };

        const issues = this.ifcValidator.filterIssues(this.validationRun, filter);
        const container = document.getElementById('ifc-validation-issues');
        if (!issues.length) {
            container.innerHTML = '<div class="validation-empty">No issues match current filters.</div>';
            return;
        }

        container.innerHTML = issues.map(issue => `
            <div class="validation-issue-item" onclick="app.openIssueInViewer(${issue.expressId})">
                <div class="validation-issue-head">
                    <strong>${issue.ruleId}</strong>
                    <span class="validation-badge ${issue.severity}">${issue.severity}</span>
                </div>
                <div>${issue.message}</div>
                <div class="validation-issue-meta">
                    ${issue.ifcType} #${issue.expressId}${issue.propertyPath ? ` · ${issue.propertyPath}` : ''}
                </div>
            </div>
        `).join('');
    },


    async proposeIfcFixes() {
        if (!this.validationModelOriginal || !this.ifcAutofixAssistant || !this.ifcValidator) {
            this.showToast('Run validation first', 'error');
            return;
        }

        try {
            await this.ifcAutofixAssistant.ensureConfigLoaded();
            await this.ifcValidator.ensureConfigLoaded();
            this.validationFixProposals = this.ifcAutofixAssistant.buildProposals(this.validationModelOriginal, this.ifcValidator.profile);
            this.populateFixFilters();
            this.renderFixList();
            this.renderAutofixSummary();
            this.showToast(`Generated ${this.validationFixProposals.length} proposals`, 'success');
        } catch (error) {
            console.error('Autofix proposal failed', error);
            this.showToast('Failed to generate fix proposals: ' + error.message, 'error');
        }
    },

    populateFixFilters() {
        const ruleSelect = document.getElementById('ifc-fix-filter-rule');
        const typeSelect = document.getElementById('ifc-fix-filter-type');
        const rules = Array.from(new Set(this.validationFixProposals.map(f => f.ruleId))).sort();
        const types = Array.from(new Set(this.validationFixProposals.map(f => f.ifcType))).sort();
        ruleSelect.innerHTML = '<option value="all">All</option>' + rules.map(r => `<option value="${r}">${r}</option>`).join('');
        typeSelect.innerHTML = '<option value="all">All</option>' + types.map(t => `<option value="${t}">${t}</option>`).join('');
    },

    getFilteredFixes() {
        const category = document.getElementById('ifc-fix-filter-category').value;
        const ruleId = document.getElementById('ifc-fix-filter-rule').value;
        const ifcType = document.getElementById('ifc-fix-filter-type').value;
        const search = document.getElementById('ifc-fix-filter-search').value.toLowerCase().trim();

        return this.validationFixProposals.filter(f => {
            if (category !== 'all' && f.originCategory !== category) return false;
            if (ruleId !== 'all' && f.ruleId !== ruleId) return false;
            if (ifcType !== 'all' && f.ifcType !== ifcType) return false;
            if (search) {
                const hay = `${f.title} ${f.targetPath} ${f.reason} ${f.objectName} ${f.ruleId}`.toLowerCase();
                if (!hay.includes(search)) return false;
            }
            return true;
        });
    },

    renderFixList() {
        const list = document.getElementById('ifc-fix-list');
        if (!this.validationFixProposals.length) {
            list.innerHTML = '<div class="validation-empty">No fix proposals yet. Click "Propose Fixes".</div>';
            return;
        }

        const fixes = this.getFilteredFixes();
        if (!fixes.length) {
            list.innerHTML = '<div class="validation-empty">No fix proposals match current filters.</div>';
            return;
        }

        list.innerHTML = fixes.map(f => `
            <div class="validation-issue-item">
                <div class="validation-issue-head">
                    <strong>${f.title}</strong>
                    <span class="validation-badge ${f.autoApplicable ? 'info' : 'warning'}">${f.originCategory}</span>
                </div>
                <div>${f.ruleId} · ${f.operationType} · confidence ${f.confidence}</div>
                <div class="validation-fix-preview">${f.targetPath}: <code>${f.beforeValue ?? '∅'}</code> → <code>${f.afterValue ?? '∅'}</code></div>
                <div class="validation-issue-meta">${f.ifcType} #${f.expressId}${f.objectName ? ` · ${f.objectName}` : ''}</div>
                <label class="validation-fix-select"><input type="checkbox" ${f.selected ? 'checked' : ''} ${f.autoApplicable ? '' : 'disabled'} onchange="app.toggleFixSelection('${f.fixId}', this.checked)"> Apply</label>
            </div>
        `).join('');
    },

    toggleFixSelection(fixId, checked) {
        const fix = this.validationFixProposals.find(f => f.fixId === fixId);
        if (!fix || !fix.autoApplicable) return;
        fix.selected = checked;
        this.renderAutofixSummary();
    },

    renderAutofixSummary() {
        const root = document.getElementById('ifc-autofix-summary');
        if (!root) return;
        const proposals = this.validationFixProposals || [];
        const safe = proposals.filter(p => p.autoApplicable && p.originCategory !== 'guided_suggestion' && p.originCategory !== 'review_only').length;
        const guided = proposals.filter(p => p.originCategory === 'guided_suggestion').length;
        const reviewOnly = proposals.filter(p => p.originCategory === 'review_only').length;
        const selected = proposals.filter(p => p.selected && p.autoApplicable).length;
        const beforeIssues = this.validationRun?.summary?.totalIssues ?? 0;
        const afterIssues = this.validationPatchReport?.summary?.patchedIssues ?? beforeIssues;

        root.innerHTML = `
            <div class="validation-summary-item"><div class="label">SAFE proposals</div><div class="value">${safe}</div></div>
            <div class="validation-summary-item"><div class="label">Guided</div><div class="value">${guided}</div></div>
            <div class="validation-summary-item"><div class="label">Review-only</div><div class="value">${reviewOnly}</div></div>
            <div class="validation-summary-item"><div class="label">Selected SAFE</div><div class="value">${selected}</div></div>
            <div class="validation-summary-item"><div class="label">Issues before</div><div class="value">${beforeIssues}</div></div>
            <div class="validation-summary-item"><div class="label">Issues after</div><div class="value">${afterIssues}</div></div>
        `;
    },

    async applySelectedIfcFixes() {
        if (!this.validationModelOriginal || !this.validationFixProposals.length || !this.ifcAutofixAssistant) {
            this.showToast('Generate fix proposals first', 'error');
            return;
        }

        await this.ifcValidator.ensureConfigLoaded();
        const originalSummary = this.validationRun?.summary;
        const model = structuredClone(this.validationModelOriginal);
        model.objectIndex = new Map(model.objectIndex);
        model.entities = new Map(model.entities);
        model.typeByOccurrence = new Map(model.typeByOccurrence);

        const applyResult = this.ifcAutofixAssistant.applySelectedFixes(model, this.validationFixProposals);
        this.validationModelPatched = applyResult.patchedModel;
        this.validationAppliedFixes = applyResult.appliedFixes;

        this.validationRun = this.ifcValidator.validateModel(this.validationModelPatched, { fileName: this.validationIfcFile?.name || 'unknown.ifc' });
        this.renderValidationSummary();
        this.populateValidationFilters();
        this.renderValidationIssues();

        this.validationPatchReport = this.ifcAutofixAssistant.buildPatchReport({
            fileName: this.validationIfcFile?.name || 'unknown.ifc',
            originalSummary,
            patchedSummary: this.validationRun.summary,
            proposals: this.validationFixProposals,
            appliedFixes: this.validationAppliedFixes
        });
        this.renderAutofixSummary();
        this.showToast(`Applied ${applyResult.summary.totalApplied} fixes and reran validation`, 'success');
    },

    exportIfcPatchReportJson() {
        if (!this.validationPatchReport) {
            this.showToast('Apply safe fixes first to create a patch report', 'error');
            return;
        }
        const baseName = (this.validationIfcFile?.name || 'ifc').replace(/\.ifc$/i, '');
        this.downloadValidationReport(JSON.stringify(this.validationPatchReport, null, 2), `${baseName}_patch-report.json`, 'application/json');
    },

    exportIfcPatchReportCsv() {
        if (!this.validationPatchReport || !this.ifcAutofixAssistant) {
            this.showToast('Apply safe fixes first to create a patch report', 'error');
            return;
        }
        const baseName = (this.validationIfcFile?.name || 'ifc').replace(/\.ifc$/i, '');
        const csv = this.ifcAutofixAssistant.exportPatchReportCsv(this.validationPatchReport);
        this.downloadValidationReport(csv, `${baseName}_patch-report.csv`, 'text/csv');
    },

    async openValidationIfcViewer() {
        if (!this.validationIfcFile) {
            this.showToast('Select an IFC file first', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            sessionStorage.setItem('ifcFileData', e.target.result);
            sessionStorage.setItem('ifcFileName', this.validationIfcFile.name);
            this.validationViewerWindow = window.open('/ifc-viewer-basic.html', 'ifc-validation-viewer');
        };
        reader.readAsDataURL(this.validationIfcFile);
    },

    async openIssueInViewer(expressId) {
        if (!this.validationIfcFile) return;
        sessionStorage.setItem('ifcViewerSelectExpressId', String(expressId));

        if (this.validationViewerWindow && !this.validationViewerWindow.closed) {
            this.validationViewerWindow.focus();
            this.validationViewerWindow.postMessage({ type: 'ifc-select-express-id', expressId }, window.location.origin);
            return;
        }

        await this.openValidationIfcViewer();
    },

    exportIfcValidationJson() {
        if (!this.validationRun || !this.ifcValidator) {
            this.showToast('Run validation first', 'error');
            return;
        }
        const content = this.ifcValidator.exportJson(this.validationRun);
        const baseName = this.validationRun.fileName.replace(/\.ifc$/i, '');
        this.downloadValidationReport(content, `${baseName}_validation.json`, 'application/json');
    },

    exportIfcValidationCsv() {
        if (!this.validationRun || !this.ifcValidator) {
            this.showToast('Run validation first', 'error');
            return;
        }
        const content = this.ifcValidator.exportCsv(this.validationRun);
        const baseName = this.validationRun.fileName.replace(/\.ifc$/i, '');
        this.downloadValidationReport(content, `${baseName}_validation.csv`, 'text/csv');
    },

    downloadValidationReport(content, fileName, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
