import { supabase } from './database.js';

const reviewList = document.getElementById('reviewList');
const approvedList = document.getElementById('approvedList');
const reviewMessage = document.getElementById('reviewMessage');
const revisionHistory = document.getElementById('revisionHistory');

let currentAdminRole = null;

function showMessage(text, type = '') {
    reviewMessage.textContent = text;
    reviewMessage.className = `login-message ${type}`;
}

function createElement(tag, text, className = '') {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}

async function initializeReviewPage() {
    try {
        const {
            data: { session },
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
            window.location.replace('./admin.html');
            return;
        }

        const { data: admin, error: adminError } = await supabase
            .from('admin_profiles')
            .select('full_name, role')
            .eq('id', session.user.id)
            .single();

        if (adminError || !admin) {
            window.location.replace('./admin.html');
            return;
        }

        if (!['super_admin', 'content_reviewer'].includes(admin.role)) {
            showMessage(
                'You do not have permission to access content review.',
                'error'
            );

            reviewList.textContent = 'Access restricted.';
            approvedList.textContent = 'Access restricted.';
            revisionHistory.textContent = 'Access restricted.';
            return;
        }

        currentAdminRole = admin.role;

        showMessage(
            `Welcome, ${admin.full_name}. Review access granted.`,
            'success'
        );

        await loadPendingRevisions();
        await loadApprovedRevisions();

    } catch (error) {
        console.error('Review initialization error:', error);
        showMessage('Unable to initialize the review page.', 'error');
    }
}

async function getRevisions(status) {
    const { data, error } = await supabase
        .from('content_working_revisions')
        .select(`
            id,
            content_id,
            section_key,
            title,
            content,
            status,
            created_by,
            reviewed_by,
            published_by,
            created_at,
            updated_at,
            reviewed_at,
            published_at,
            base_content_updated_at
        `)
        .eq('status', status)
        .order('updated_at', { ascending: false });

    if (error) throw error;

    return data || [];
}

function createDetailsButton(revision) {
    const button = createElement(
        'button',
        'View Revision Details',
        'dashboard-action'
    );

    button.type = 'button';

    button.addEventListener('click', () => {
        showRevisionDetails(revision);
    });

    return button;
}

function createActionButton(label, action, revision) {
    const button = createElement(
        'button',
        label,
        'dashboard-action'
    );

    button.type = 'button';

    button.addEventListener('click', () => {
        action(revision, button);
    });

    return button;
}

function createRevisionCard(revision, section) {
    const card = document.createElement('article');
    card.className = 'dashboard-card';

    const heading = createElement(
        'h2',
        revision.title || revision.section_key
    );

    const sectionName = createElement(
        'p',
        `Section: ${revision.section_key}`
    );

    const status = createElement(
        'p',
        `Status: ${revision.status.replaceAll('_', ' ')}`
    );

    const created = createElement(
        'p',
        `Submitted: ${new Date(revision.created_at).toLocaleString()}`
    );

    const detailsButton = createDetailsButton(revision);

    card.append(
        heading,
        sectionName,
        status,
        created,
        detailsButton
    );

    if (currentAdminRole === 'super_admin') {

        if (section === 'pending') {

            const approveButton = createActionButton(
                'Approve Revision',
                approveRevision,
                revision
            );

            const rejectButton = createActionButton(
                'Reject Revision',
                rejectRevision,
                revision
            );

            card.append(approveButton, rejectButton);
        }

        if (section === 'approved') {

            if (!revision.base_content_updated_at) {
                const warning = createElement(
                    'p',
                    'Publishing unavailable: original content timestamp is missing.',
                    'login-message error'
                );

                card.appendChild(warning);
                return card;
            }

            const publishButton = createActionButton(
                'Publish Revision',
                publishRevision,
                revision
            );

            card.appendChild(publishButton);
        }
    }

    return card;
}

async function loadPendingRevisions() {
    reviewList.textContent = 'Loading pending revisions...';

    try {
        const revisions = await getRevisions('pending_approval');

        reviewList.replaceChildren();

        if (revisions.length === 0) {
            reviewList.textContent =
                'No working revisions are currently waiting for review.';
            return;
        }

        revisions.forEach(revision => {
            reviewList.appendChild(
                createRevisionCard(revision, 'pending')
            );
        });

    } catch (error) {
        console.error('Pending revisions error:', error);
        reviewList.textContent =
            'Unable to load pending revisions.';
    }
}

async function loadApprovedRevisions() {
    approvedList.textContent = 'Loading approved revisions...';

    try {
        const revisions = await getRevisions('approved');

        approvedList.replaceChildren();

        if (revisions.length === 0) {
            approvedList.textContent =
                'No approved revisions are waiting for publication.';
            return;
        }

        revisions.forEach(revision => {
            approvedList.appendChild(
                createRevisionCard(revision, 'approved')
            );
        });

    } catch (error) {
        console.error('Approved revisions error:', error);
        approvedList.textContent =
            'Unable to load approved revisions.';
    }
}

function showRevisionDetails(revision) {
    revisionHistory.replaceChildren();

    const details = document.createElement('article');
    details.className = 'revision-details-panel';

    const heading = createElement(
        'h3',
        revision.title || revision.section_key || 'Working Revision',
        'revision-details-title'
    );

    const fields = [
        ['Revision ID', revision.id],
        ['Canonical Content ID', revision.content_id],
        ['Section', revision.section_key],
        ['Status', revision.status.replaceAll('_', ' ')],
        ['Created By', revision.created_by],
        ['Reviewed By', revision.reviewed_by || 'Not reviewed'],
        ['Published By', revision.published_by || 'Not published'],
        [
            'Original Content Last Updated',
            revision.base_content_updated_at
                ? new Date(revision.base_content_updated_at).toLocaleString()
                : 'Not available'
        ],
        ['Created At', new Date(revision.created_at).toLocaleString()],
        ['Last Updated', new Date(revision.updated_at).toLocaleString()],
        [
            'Reviewed At',
            revision.reviewed_at
                ? new Date(revision.reviewed_at).toLocaleString()
                : 'Not reviewed'
        ],
        [
            'Published At',
            revision.published_at
                ? new Date(revision.published_at).toLocaleString()
                : 'Not published'
        ]
    ];

    const informationHeading = createElement(
        'h4',
        'Workflow details',
        'revision-section-title'
    );

    const information = document.createElement('dl');
    information.className = 'revision-meta-grid';

    fields.forEach(([label, value]) => {
        const item = document.createElement('div');
        item.className = 'revision-meta-item';

        const term = createElement('dt', label);
        const definition = createElement(
            'dd',
            String(value ?? 'Not available')
        );

        if (label === 'Status') {
            definition.classList.add('revision-status');
        }

        item.append(term, definition);
        information.appendChild(item);
    });

    const contentHeading = createElement(
        'h4',
        'Revision content',
        'revision-section-title'
    );
    const content = createRevisionContent(revision.content);

    details.append(
        heading,
        informationHeading,
        information,
        contentHeading,
        content
    );

    revisionHistory.appendChild(details);
}

function createRevisionContent(revisionContent) {
    const content = document.createElement('div');
    content.className = 'revision-content-grid';

    const entries = revisionContent &&
        typeof revisionContent === 'object' &&
        !Array.isArray(revisionContent)
        ? Object.entries(revisionContent)
        : [['Content', revisionContent]];

    if (entries.length === 0) {
        content.appendChild(
            createElement(
                'p',
                'No revision content is available.',
                'revision-content-empty'
            )
        );
        return content;
    }

    entries.forEach(([key, value]) => {
        const item = document.createElement('section');
        item.className = 'revision-content-item';

        const label = key
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replaceAll('_', ' ')
            .replace(/\b\w/g, character => character.toUpperCase());

        item.appendChild(
            createElement('h5', label, 'revision-content-label')
        );

        if (value === null || value === undefined || value === '') {
            item.appendChild(
                createElement(
                    'p',
                    'Not provided',
                    'revision-content-empty'
                )
            );
        } else if (Array.isArray(value)) {
            const list = document.createElement('ul');
            list.className = 'revision-content-list';

            value.forEach(entry => {
                const listItem = document.createElement('li');
                listItem.textContent =
                    typeof entry === 'object' && entry !== null
                        ? JSON.stringify(entry, null, 2)
                        : String(entry);
                list.appendChild(listItem);
            });

            item.appendChild(list);
        } else if (typeof value === 'object') {
            const nestedContent = document.createElement('pre');
            nestedContent.className = 'revision-content-object';
            nestedContent.textContent = JSON.stringify(value, null, 2);
            item.appendChild(nestedContent);
        } else {
            item.appendChild(
                createElement(
                    'p',
                    String(value),
                    'revision-content-value'
                )
            );
        }

        content.appendChild(item);
    });

    return content;
}

async function approveRevision(revision, button) {
    const confirmed = window.confirm(
        'Approve this working revision? It will NOT be published.'
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Approving...';

    try {
        const { data, error } = await supabase.rpc(
            'approve_working_revision',
            {
                target_revision_id: revision.id
            }
        );

        if (error) throw error;

        showMessage(data, 'success');

        await loadPendingRevisions();
        await loadApprovedRevisions();

    } catch (error) {
        console.error('Approval error:', error);
        showMessage(error.message, 'error');

        button.disabled = false;
        button.textContent = 'Approve Revision';
    }
}

async function rejectRevision(revision, button) {
    const confirmed = window.confirm(
        'Reject this working revision? It will not be published.'
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Rejecting...';

    try {
        const { data, error } = await supabase.rpc(
            'reject_working_revision',
            {
                target_revision_id: revision.id
            }
        );

        if (error) throw error;

        showMessage(data, 'success');

        await loadPendingRevisions();

    } catch (error) {
        console.error('Rejection error:', error);
        showMessage(error.message, 'error');

        button.disabled = false;
        button.textContent = 'Reject Revision';
    }
}

async function publishRevision(revision, button) {
    const confirmed = window.confirm(
        'WARNING: Publishing makes this revision public on the website. Have you verified every detail and confirmed that publication is appropriate?'
    );

    if (!confirmed) return;

    const secondConfirmation = window.confirm(
        'Final confirmation: Do you explicitly authorize public publication of this revision?'
    );

    if (!secondConfirmation) return;

    button.disabled = true;
    button.textContent = 'Publishing...';

    try {
        const { data, error } = await supabase.rpc(
            'publish_working_revision',
            {
                target_revision_id: revision.id
            }
        );

        if (error) throw error;

        showMessage(data, 'success');

        await loadApprovedRevisions();

    } catch (error) {
        console.error('Publication error:', error);
        showMessage(error.message, 'error');

        button.disabled = false;
        button.textContent = 'Publish Revision';
    }
}

initializeReviewPage();