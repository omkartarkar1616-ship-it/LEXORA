import { supabase } from './database.js';

const adminUsersList = document.getElementById('adminUsersList');
const adminUsersMessage = document.getElementById('adminUsersMessage');

const adminRoles = [
    'super_admin',
    'content_editor',
    'content_reviewer',
    'staff_admin'
];

function showMessage(text, type) {
    adminUsersMessage.textContent = text;
    adminUsersMessage.className = `login-message ${type}`;
}

async function initializeAdminManagement() {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) {
            window.location.replace('./admin.html');
            return;
        }

        const { data: currentAdmin, error: roleError } = await supabase
            .from('admin_profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (roleError || !currentAdmin) {
            window.location.replace('./admin.html');
            return;
        }

        if (currentAdmin.role !== 'super_admin') {
            adminUsersList.textContent =
                'Access restricted. Only the Super Admin can manage administrators.';
            return;
        }

        await loadAdminUsers(user.id);

    } catch (error) {
        console.error(error);
        showMessage('Unable to load administrator management.', 'error');
    }
}

async function loadAdminUsers(currentUserId) {
    adminUsersList.textContent = 'Loading administrator accounts...';

    const { data, error } = await supabase
        .from('admin_profiles')
        .select('id, full_name, role, created_at')
        .order('created_at', { ascending: true });

    if (error) {
        console.error(error);
        adminUsersList.textContent =
            'Unable to load administrator accounts.';
        return;
    }

    adminUsersList.replaceChildren();

    if (!data || data.length === 0) {
        adminUsersList.textContent = 'No administrator accounts found.';
        return;
    }

    data.forEach(admin => {
        const card = document.createElement('article');
        card.className = 'dashboard-card';

        const name = document.createElement('h3');
        name.textContent = admin.full_name;

        const role = document.createElement('p');
        role.textContent = `Role: ${admin.role}`;

        const accountId = document.createElement('p');
        accountId.textContent = `Account ID: ${admin.id}`;

        const created = document.createElement('p');
        created.textContent =
            `Created: ${new Date(admin.created_at).toLocaleString()}`;

        const roleSelect = document.createElement('select');
        roleSelect.className = 'admin-role-select';
        roleSelect.setAttribute(
            'aria-label',
            `Role for ${admin.full_name}`
        );

        adminRoles.forEach(roleName => {
            const option = document.createElement('option');
            option.value = roleName;
            option.textContent = roleName
                .replaceAll('_', ' ')
                .replace(/\b\w/g, character => character.toUpperCase());

            if (roleName === admin.role) {
                option.selected = true;
            }

            roleSelect.appendChild(option);
        });

        const updateButton = document.createElement('button');
        updateButton.type = 'button';
        updateButton.className = 'dashboard-action admin-role-update';
        updateButton.textContent = 'Update Role';

        if (admin.id === currentUserId) {
            updateButton.disabled = true;
            roleSelect.disabled = true;
        }

        updateButton.addEventListener('click', async () => {
            const newRole = roleSelect.value;

            if (newRole === admin.role) {
                showMessage('No role changes were made.', 'error');
                return;
            }

            const confirmed = confirm(
                `Change ${admin.full_name}'s role to ${newRole.replaceAll('_', ' ')}?`
            );

            if (!confirmed) {
                roleSelect.value = admin.role;
                return;
            }

            updateButton.disabled = true;
            updateButton.textContent = 'Updating...';

            try {
                const { data, error } = await supabase.rpc(
                    'update_admin_role',
                    {
                        target_admin_id: admin.id,
                        new_role: newRole
                    }
                );

                if (error) throw error;

                showMessage(data, 'success');

                await loadAdminUsers(currentUserId);

            } catch (error) {
                console.error('Role update error:', error);

                showMessage(
                    error.message || 'Unable to update administrator role.',
                    'error'
                );

                updateButton.disabled = false;
                updateButton.textContent = 'Update Role';
            }
        });

        card.append(
            name,
            role,
            accountId,
            created,
            roleSelect,
            updateButton
        );

        adminUsersList.appendChild(card);
    });

    showMessage(
        'Administrator accounts loaded successfully.',
        'success'
    );
}

initializeAdminManagement();