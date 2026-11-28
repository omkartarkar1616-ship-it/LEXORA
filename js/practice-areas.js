import { supabase } from './database.js';

const form = document.getElementById('practiceForm');
const message = document.getElementById('practiceMessage');
const saveButton = document.getElementById('savePracticeDraft');
const submitButton = document.getElementById('submitPracticeForReview');
const practiceInput = document.getElementById('practiceAreas');

let currentUser = null;
let canonicalContentId = null;
let canonicalUpdatedAt = null;
let workingRevisionId = null;
let submitted = false;

function showMessage(text, type) {
    message.textContent = text;
    message.className = `login-message ${type}`;
}

function disableForm() {
    form.querySelectorAll('textarea, button').forEach(element => {
        element.disabled = true;
    });
}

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
            'You do not have permission to edit practice areas.',
            'error'
        );
        disableForm();
        return;
    }

    await loadPracticeAreas();
}

async function loadPracticeAreas() {
    const { data, error } = await supabase
        .from('site_content')
        .select('id, content, updated_at')
        .eq('section_key', 'practice_areas')
        .maybeSingle();

    if (error) {
        showMessage(error.message, 'error');
        return;
    }

    if (!data) {
        showMessage('Canonical practice areas content was not found.', 'error');
        disableForm();
        return;
    }

    canonicalContentId = data.id;
    canonicalUpdatedAt = data.updated_at;

    const { data: revisions, error: revisionError } = await supabase
        .from('content_working_revisions')
        .select('id, content, status, created_at')
        .eq('content_id', canonicalContentId)
        .eq('created_by', currentUser.id)
        .eq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(1);

    if (revisionError) {
        showMessage(revisionError.message, 'error');
        return;
    }

    if (revisions && revisions.length > 0) {
        const revision = revisions[0];

        workingRevisionId = revision.id;
        practiceInput.value = revision.content?.practiceAreas || '';

        showMessage(
            'Your existing practice areas working draft loaded successfully.',
            'success'
        );

        return;
    }

    practiceInput.value = data.content?.practiceAreas || '';

    showMessage(
        'Published practice areas loaded. Save as Draft to create a separate working revision.',
        'success'
    );
}

async function saveWorkingDraft() {
    const content = {
        practiceAreas: practiceInput.value.trim()
    };

    if (!content.practiceAreas) {
        showMessage('Please enter practice areas before saving.', 'error');
        return false;
    }

    let result;

    if (workingRevisionId) {
        result = await supabase.rpc(
            'update_content_working_revision',
            {
                target_revision_id: workingRevisionId,
                target_title: 'Practice Areas',
                target_content: content
            }
        );

    } else {
        const { data: canonical, error: canonicalError } = await supabase
            .from('site_content')
            .select('updated_at')
            .eq('id', canonicalContentId)
            .single();

        if (canonicalError) {
            throw canonicalError;
        }

        if (canonical.updated_at !== canonicalUpdatedAt) {
            showMessage(
                'Published practice areas changed since this editor was opened. Reload the page before saving.',
                'error'
            );
            return false;
        }

        result = await supabase.rpc(
            'create_content_working_revision',
            {
                target_content_id: canonicalContentId,
                target_title: 'Practice Areas',
                target_content: content
            }
        );

        if (!result.error && result.data) {
            workingRevisionId = result.data;
        }
    }

    if (result.error) {
        throw result.error;
    }

    return true;
}

// Save as Draft
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!currentUser || !canonicalContentId || submitted) {
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';

    try {
        const saved = await saveWorkingDraft();

        if (saved) {
            showMessage(
                'Practice areas working draft saved successfully. The published website has not been changed.',
                'success'
            );
        }

    } catch (error) {
        console.error('Practice areas save error:', error);
        showMessage(error.message || 'Unable to save working draft.', 'error');

    } finally {
        if (!submitted) {
            saveButton.disabled = false;
            saveButton.textContent = 'Save as Draft';
        }
    }
});

// Submit for Review
submitButton.addEventListener('click', async () => {
    if (!currentUser || !canonicalContentId || submitted) {
        return;
    }

    const confirmed = window.confirm(
        'Submit these Practice Areas for Super Admin review? You will not be able to edit this revision after submission.'
    );

    if (!confirmed) {
        return;
    }

    saveButton.disabled = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    try {
        const saved = await saveWorkingDraft();

        if (!saved) {
            return;
        }

        const { error } = await supabase.rpc(
            'submit_working_revision_for_review',
            {
                target_revision_id: workingRevisionId
            }
        );

        if (error) {
            throw error;
        }

        submitted = true;

        showMessage(
            'Practice areas working draft submitted for review successfully.',
            'success'
        );

        disableForm();

    } catch (error) {
        console.error('Practice areas submission error:', error);

        showMessage(
            error.message || 'Unable to submit practice areas for review.',
            'error'
        );

    } finally {
        if (!submitted) {
            saveButton.disabled = false;
            submitButton.disabled = false;
            saveButton.textContent = 'Save as Draft';
            submitButton.textContent = 'Submit for Review';
        }
    }
});

initializeEditor();