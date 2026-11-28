import { supabase } from './database.js';

const form = document.getElementById('profileForm');
const message = document.getElementById('profileMessage');
const saveButton = document.getElementById('saveDraft');
const submitButton = document.getElementById('submitProfileForReview');

let currentUser = null;
let profileRecordId = null;
let workingRevisionId = null;
let canonicalUpdatedAt = null;

// Fields stored in the database
const fields = [
    'fullName',
    'professionalTitle',
    'biography',
    'enrolmentNumber',
    'enrolmentDate',
    'stateBarCouncil',
    'qualifications',
    'barAssociation',
    'chamberAddress',
    'officialEmail',
    'phoneNumber'
];

// Display messages
function showMessage(text, type) {
    message.textContent = text;
    message.className = `login-message ${type}`;
}

// Disable editor
function disableEditor() {
    form.querySelectorAll('input, textarea, button').forEach(element => {
        element.disabled = true;
    });
}

// Read form content
function collectContent() {
    const content = {};

    fields.forEach(field => {
        const input = document.getElementById(field);

        content[field] = input ? input.value.trim() : '';
    });

    return content;
}

// Fill form
function populateForm(content) {
    fields.forEach(field => {
        const input = document.getElementById(field);

        if (input) {
            input.value = content[field] || '';
        }
    });
}

// Check administrator access
async function initializeEditor() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        window.location.replace('./admin.html');
        return;
    }

    currentUser = user;

    const { data: admin, error: adminError } = await supabase
        .from('admin_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (
        adminError ||
        !admin ||
        !['super_admin', 'content_editor'].includes(admin.role)
    ) {
        showMessage(
            'You do not have permission to edit this profile.',
            'error'
        );

        disableEditor();
        return;
    }

    await loadProfile();
}

// Load canonical profile and existing working draft
async function loadProfile() {
    const { data, error } = await supabase
        .from('site_content')
        .select('id, title, content, status, updated_at')
        .eq('section_key', 'advocate_profile')
        .maybeSingle();

    if (error) {
        showMessage(error.message, 'error');
        return;
    }

    if (!data) {
        showMessage(
            'No canonical profile record exists. Please contact the administrator.',
            'error'
        );

        disableEditor();
        return;
    }

    profileRecordId = data.id;
    canonicalUpdatedAt = data.updated_at;

    // Look for this administrator's existing working draft
    const { data: drafts, error: draftError } = await supabase
        .from('content_working_revisions')
        .select('id, title, content, status, created_at')
        .eq('content_id', profileRecordId)
        .eq('created_by', currentUser.id)
        .eq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(1);

    if (draftError) {
        showMessage(draftError.message, 'error');
        return;
    }

    if (drafts && drafts.length > 0) {
        const draft = drafts[0];

        workingRevisionId = draft.id;

        populateForm(draft.content || {});

        showMessage(
            'Your existing working draft has been loaded successfully.',
            'success'
        );

        return;
    }

    // No working draft exists: load canonical content as the starting point
    populateForm(data.content || {});

    showMessage(
        'Current profile loaded. Save your changes to create a separate working draft.',
        'success'
    );
}

// Save profile as a working draft
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!currentUser || !profileRecordId) {
        showMessage('Please sign in again and reload the editor.', 'error');
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';

    const content = collectContent();
    const title = content.fullName || 'Advocate Profile';

    try {
        let result;

        if (workingRevisionId) {
            // Update an existing working draft
            result = await supabase.rpc(
                'update_content_working_revision',
                {
                    target_revision_id: workingRevisionId,
                    target_title: title,
                    target_content: content
                }
            );

        } else {
            // Check whether canonical content changed while editor was open
            const { data: latestCanonical, error: checkError } = await supabase
                .from('site_content')
                .select('updated_at')
                .eq('id', profileRecordId)
                .single();

            if (checkError) {
                throw checkError;
            }

            if (latestCanonical.updated_at !== canonicalUpdatedAt) {
                throw new Error(
                    'The original profile changed while you were editing. Please reload the editor before creating a new draft.'
                );
            }

            // Create a separate working revision
            result = await supabase.rpc(
                'create_content_working_revision',
                {
                    target_content_id: profileRecordId,
                    target_title: title,
                    target_content: content
                }
            );

            if (!result.error) {
                workingRevisionId = result.data;
            }
        }

        if (result.error) {
            throw result.error;
        }

        showMessage(
            'Profile working draft saved successfully. The published website has not been changed.',
            'success'
        );

    } catch (error) {
        console.error('Profile save error:', error);

        showMessage(
            error.message || 'Unable to save profile. Please try again.',
            'error'
        );

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Save as Draft';
    }
});

// Submit working draft for review
submitButton.addEventListener('click', async () => {
    if (!currentUser) {
        showMessage('Please sign in again.', 'error');
        return;
    }

    if (!workingRevisionId) {
        showMessage(
            'Please save your working draft before submitting it for review.',
            'error'
        );

        return;
    }

    const confirmed = confirm(
        'Submit this working profile revision for review? You will not be able to edit it while it is under review.'
    );

    if (!confirmed) return;

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    try {
        const { data, error } = await supabase.rpc(
            'submit_working_revision_for_review',
            {
                target_revision_id: workingRevisionId
            }
        );

        if (error) {
            throw error;
        }

        showMessage(
            data || 'Profile submitted for review successfully.',
            'success'
        );

        disableEditor();

    } catch (error) {
        console.error('Profile submission error:', error);

        showMessage(
            error.message || 'Unable to submit the profile for review.',
            'error'
        );

        submitButton.disabled = false;
        submitButton.textContent = 'Submit for Review →';
    }
});

// Start editor
initializeEditor();