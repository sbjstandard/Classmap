// User Admin Module
const userAdmin = {
    users: [],
    invites: [],

    async loadUsers() {
        try {
            const response = await app.api('UserAdmin');
            if (response.success && response.data) {
                this.users = response.data;
                this.renderUsers();
                this.renderStats();
            }
        } catch (error) {
            console.error('Failed to load users:', error);
            app.showToast('Failed to load users', 'error');
        }
        await this.loadInvites();
    },

    async loadInvites() {
        try {
            const response = await app.api('UserAdmin/invites');
            if (response.success && response.data) {
                this.invites = response.data;
                this.renderInvites();
            }
        } catch (error) {
            console.error('Failed to load invites:', error);
        }
    },

    renderStats() {
        const container = document.getElementById('user-admin-stats');
        if (!container) return;

        const total = this.users.length;
        const admins = this.users.filter(u => u.role === 'Admin').length;
        const locked = this.users.filter(u => u.lockoutEnabled).length;
        const pending = this.invites.filter(i => !i.isUsed && !i.isExpired).length;

        container.innerHTML = `
            <div class="ua-stat">
                <span class="ua-stat-number">${total}</span>
                <span class="ua-stat-label">Total Users</span>
            </div>
            <div class="ua-stat">
                <span class="ua-stat-number">${admins}</span>
                <span class="ua-stat-label">Admins</span>
            </div>
            <div class="ua-stat">
                <span class="ua-stat-number">${locked}</span>
                <span class="ua-stat-label">Locked</span>
            </div>
            <div class="ua-stat">
                <span class="ua-stat-number">${pending}</span>
                <span class="ua-stat-label">Pending Invites</span>
            </div>
        `;
    },

    renderUsers() {
        const tbody = document.getElementById('user-admin-tbody');
        if (!tbody) return;

        tbody.innerHTML = this.users.map(user => {
            const created = new Date(user.dateCreated).toLocaleDateString();
            const isLocked = user.lockoutEnabled;
            const statusClass = isLocked ? 'ua-status-locked' : 'ua-status-active';
            const statusText = isLocked ? 'Locked' : 'Active';
            const roleBadge = user.role === 'Admin'
                ? '<span class="ua-role-badge ua-role-admin">Admin</span>'
                : '<span class="ua-role-badge ua-role-customer">Customer</span>';

            return `
                <tr>
                    <td>${user.id}</td>
                    <td>${this.escapeHtml(user.email)}</td>
                    <td>${roleBadge}</td>
                    <td>${created}</td>
                    <td><span class="ua-status ${statusClass}">${statusText}</span></td>
                    <td class="ua-actions">
                        <button class="btn btn-sm btn-secondary" onclick="app.userAdmin.showRoleDialog(${user.id}, '${this.escapeHtml(user.email)}', '${user.role}')" title="Change role">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>
                                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                            </svg>
                            Role
                        </button>
                        <button class="btn btn-sm ${isLocked ? 'btn-primary' : 'btn-warning'}" onclick="app.userAdmin.toggleLockout(${user.id}, ${!isLocked})" title="${isLocked ? 'Unlock' : 'Lock'} account">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                ${isLocked
                    ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
                    : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>'}
                            </svg>
                            ${isLocked ? 'Unlock' : 'Lock'}
                        </button>
                        <button class="btn btn-sm btn-secondary" onclick="app.userAdmin.showResetPasswordDialog(${user.id}, '${this.escapeHtml(user.email)}')" title="Reset password">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                            </svg>
                            Reset PW
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="app.userAdmin.confirmDelete(${user.id}, '${this.escapeHtml(user.email)}')" title="Delete user">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    showRoleDialog(userId, email, currentRole) {
        const newRole = currentRole === 'Admin' ? 'Customer' : 'Admin';
        const html = `
            <div class="smart-form">
                <p>Change role for <strong>${email}</strong></p>
                <p>Current role: <strong>${currentRole}</strong></p>
                <div class="form-field">
                    <label for="new-role">New Role</label>
                    <select id="new-role">
                        <option value="Customer" ${currentRole === 'Customer' ? 'selected' : ''}>Customer</option>
                        <option value="Admin" ${currentRole === 'Admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button class="btn btn-primary" onclick="app.userAdmin.updateRole(${userId})">Update Role</button>
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </div>
        `;
        app.showCustomModal('Change User Role', html);
    },

    async updateRole(userId) {
        const role = document.getElementById('new-role').value;
        try {
            const response = await app.api(`UserAdmin/${userId}/role`, {
                method: 'PUT',
                body: JSON.stringify({ role })
            });
            if (response.success) {
                app.showToast('Role updated successfully', 'success');
                app.closeModal();
                await this.loadUsers();
            } else {
                app.showToast(response.message || 'Failed to update role', 'error');
            }
        } catch (error) {
            app.showToast('Failed to update role', 'error');
        }
    },

    async toggleLockout(userId, locked) {
        try {
            const response = await app.api(`UserAdmin/${userId}/lockout`, {
                method: 'PUT',
                body: JSON.stringify({ locked })
            });
            if (response.success) {
                app.showToast(response.message, 'success');
                await this.loadUsers();
            } else {
                app.showToast(response.message || 'Failed to update lockout', 'error');
            }
        } catch (error) {
            app.showToast('Failed to update lockout status', 'error');
        }
    },

    showResetPasswordDialog(userId, email) {
        const html = `
            <div class="smart-form">
                <p>Reset password for <strong>${email}</strong></p>
                <div class="form-field">
                    <label for="reset-new-password">New Password</label>
                    <input type="password" id="reset-new-password" placeholder="Minimum 6 characters" minlength="6">
                </div>
                <div class="form-field">
                    <label for="reset-confirm-password">Confirm Password</label>
                    <input type="password" id="reset-confirm-password" placeholder="Re-enter password">
                </div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button class="btn btn-primary" onclick="app.userAdmin.resetPassword(${userId})">Reset Password</button>
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </div>
        `;
        app.showCustomModal('Reset User Password', html);
    },

    async resetPassword(userId) {
        const password = document.getElementById('reset-new-password').value;
        const confirm = document.getElementById('reset-confirm-password').value;

        if (password !== confirm) {
            app.showToast('Passwords do not match', 'error');
            return;
        }
        if (password.length < 6) {
            app.showToast('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            const response = await app.api(`UserAdmin/${userId}/reset-password`, {
                method: 'PUT',
                body: JSON.stringify({ newPassword: password })
            });
            if (response.success) {
                app.showToast('Password reset successfully', 'success');
                app.closeModal();
            } else {
                app.showToast(response.message || 'Failed to reset password', 'error');
            }
        } catch (error) {
            app.showToast('Failed to reset password', 'error');
        }
    },

    confirmDelete(userId, email) {
        const html = `
            <div class="smart-form">
                <p style="color: var(--danger); font-weight: 600;">⚠ Are you sure you want to delete this user?</p>
                <p>User: <strong>${email}</strong></p>
                <p>This action cannot be undone. All user data and tokens will be permanently removed.</p>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button class="btn btn-danger" onclick="app.userAdmin.deleteUser(${userId})">Delete User</button>
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </div>
        `;
        app.showCustomModal('Delete User', html);
    },

    async deleteUser(userId) {
        try {
            const response = await app.api(`UserAdmin/${userId}`, {
                method: 'DELETE'
            });
            if (response.success) {
                app.showToast('User deleted successfully', 'success');
                app.closeModal();
                await this.loadUsers();
            } else {
                app.showToast(response.message || 'Failed to delete user', 'error');
            }
        } catch (error) {
            app.showToast('Failed to delete user', 'error');
        }
    },

    // === INVITE SYSTEM ===

    showInviteDialog() {
        const html = `
            <div class="smart-form">
                <p>Generate a unique invite link to share with a new user. The link expires after 7 days.</p>
                <div class="form-field">
                    <label for="invite-email">Email Address</label>
                    <input type="email" id="invite-email" placeholder="colleague@company.com" required>
                </div>
                <div class="form-field">
                    <label for="invite-role">Role</label>
                    <select id="invite-role">
                        <option value="Customer">Customer</option>
                        <option value="Admin">Admin</option>
                    </select>
                </div>
                <div class="form-field" style="display:flex; align-items:center; gap:0.5rem;">
                    <input type="checkbox" id="invite-send-email" checked>
                    <label for="invite-send-email" style="margin:0; cursor:pointer;">Send invite via email</label>
                </div>
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button class="btn btn-primary" onclick="app.userAdmin.createInvite()">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                            <polyline points="22,6 12,13 2,6"/>
                        </svg>
                        Generate Invite
                    </button>
                    <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
                </div>
            </div>
        `;
        app.showCustomModal('Invite New User', html);
    },

    async createInvite() {
        const email = document.getElementById('invite-email').value.trim();
        const role = document.getElementById('invite-role').value;
        const sendEmail = document.getElementById('invite-send-email').checked;

        if (!email) {
            app.showToast('Please enter an email address', 'error');
            return;
        }

        try {
            const response = await app.api('UserAdmin/invites', {
                method: 'POST',
                body: JSON.stringify({ email, role, sendEmail })
            });

            if (response.success && response.data) {
                const inviteUrl = `${window.location.origin}/app?invite=${response.data.token}`;
                const emailSent = response.message && response.message.includes('email sent');
                this.showInviteLinkDialog(email, inviteUrl, response.data.expiresAt, emailSent, response.message);
                await this.loadInvites();
                this.renderStats();
            } else {
                app.showToast(response.message || 'Failed to create invite', 'error');
            }
        } catch (error) {
            app.showToast('Failed to create invite', 'error');
        }
    },

    showInviteLinkDialog(email, url, expiresAt, emailSent, statusMessage) {
        const expires = new Date(expiresAt).toLocaleDateString();

        let emailStatusHtml = '';
        if (emailSent) {
            emailStatusHtml = `
                <div class="invite-email-status invite-email-sent">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <span>Email sent successfully</span>
                </div>`;
        } else if (statusMessage && statusMessage.includes('not configured')) {
            emailStatusHtml = `
                <div class="invite-email-status invite-email-info">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="16" x2="12" y2="12"/>
                        <line x1="12" y1="8" x2="12.01" y2="8"/>
                    </svg>
                    <span>Email not configured &mdash; share the link manually</span>
                </div>`;
        } else if (statusMessage && statusMessage.includes('failed')) {
            emailStatusHtml = `
                <div class="invite-email-status invite-email-failed">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="15" y1="9" x2="9" y2="15"/>
                        <line x1="9" y1="9" x2="15" y2="15"/>
                    </svg>
                    <span>Email failed to send &mdash; share the link manually</span>
                </div>`;
        }

        const html = `
            <div class="smart-form">
                <div class="invite-success-banner">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <span>Invite created for <strong>${this.escapeHtml(email)}</strong></span>
                </div>
                ${emailStatusHtml}
                <p>Share this link with the user. They'll be taken directly to a registration form with their email pre-filled.</p>
                <div class="invite-link-box">
                    <input type="text" id="invite-link-input" value="${url}" readonly>
                    <button class="btn btn-primary btn-sm" onclick="app.userAdmin.copyInviteLink()">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        Copy
                    </button>
                </div>
                <p class="invite-expires">Expires: ${expires}</p>
                <div style="margin-top: 1.5rem;">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Done</button>
                </div>
            </div>
        `;
        app.showCustomModal('Invite Link Ready', html);
    },

    copyInviteLink() {
        const input = document.getElementById('invite-link-input');
        input.select();
        navigator.clipboard.writeText(input.value).then(() => {
            app.showToast('Invite link copied to clipboard!', 'success');
        }).catch(() => {
            document.execCommand('copy');
            app.showToast('Invite link copied!', 'success');
        });
    },

    renderInvites() {
        const container = document.getElementById('invite-list-tbody');
        if (!container) return;

        if (this.invites.length === 0) {
            container.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:2rem;">No invites yet. Click "Invite User" to create one.</td></tr>';
            return;
        }

        container.innerHTML = this.invites.map(invite => {
            const created = new Date(invite.createdAt).toLocaleDateString();
            const expires = new Date(invite.expiresAt).toLocaleDateString();
            const isExpired = new Date(invite.expiresAt) < new Date();

            let statusHtml;
            if (invite.isUsed) {
                const usedDate = new Date(invite.usedAt).toLocaleDateString();
                statusHtml = `<span class="ua-status ua-status-active">Used ${usedDate}</span>`;
            } else if (isExpired) {
                statusHtml = '<span class="ua-status ua-status-locked">Expired</span>';
            } else {
                statusHtml = '<span class="ua-status ua-invite-pending">Pending</span>';
            }

            const canRevoke = !invite.isUsed;
            const revokeBtn = canRevoke
                ? `<button class="btn btn-sm btn-danger" onclick="app.userAdmin.revokeInvite(${invite.id})" title="Revoke">Revoke</button>`
                : '';

            const canCopy = !invite.isUsed && !isExpired;
            const copyBtn = canCopy
                ? `<button class="btn btn-sm btn-secondary" onclick="app.userAdmin.copyExistingInvite('${invite.token}')" title="Copy link">Copy Link</button>`
                : '';

            const roleBadge = invite.role === 'Admin'
                ? '<span class="ua-role-badge ua-role-admin">Admin</span>'
                : '<span class="ua-role-badge ua-role-customer">Customer</span>';

            return `
                <tr>
                    <td>${this.escapeHtml(invite.email)}</td>
                    <td>${roleBadge}</td>
                    <td>${statusHtml}</td>
                    <td>${expires}</td>
                    <td class="ua-actions">${copyBtn}${revokeBtn}</td>
                </tr>
            `;
        }).join('');
    },

    copyExistingInvite(token) {
        const url = `${window.location.origin}/app?invite=${token}`;
        navigator.clipboard.writeText(url).then(() => {
            app.showToast('Invite link copied!', 'success');
        }).catch(() => {
            app.showToast('Failed to copy link', 'error');
        });
    },

    async revokeInvite(id) {
        try {
            const response = await app.api(`UserAdmin/invites/${id}`, {
                method: 'DELETE'
            });
            if (response.success) {
                app.showToast('Invite revoked', 'success');
                await this.loadInvites();
                this.renderStats();
            } else {
                app.showToast(response.message || 'Failed to revoke invite', 'error');
            }
        } catch (error) {
            app.showToast('Failed to revoke invite', 'error');
        }
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
};

// Add to app object
app.userAdmin = userAdmin;
