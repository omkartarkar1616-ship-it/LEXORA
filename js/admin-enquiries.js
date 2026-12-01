import { supabase } from './database.js';

const enquiryList = document.getElementById('enquiryList');
const enquiryDetails = document.getElementById('enquiryDetails');
const enquiryMessage = document.getElementById('enquiryMessage');

let selectedEnquiry = null;

function showMessage(text, type = '') {
    enquiryMessage.textContent = text;
    enquiryMessage.className = `login-message ${type}`;
}

function createElement(tag, text, className = '') {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}

async function initializeEnquiriesPage() {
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

        if (admin.role !== 'super_admin') {
            showMessage(
                'Access denied. Only Super Admins can view visitor enquiries.',
                'error'
            );

            enquiryList.textContent = 'Access restricted.';
            enquiryDetails.textContent = 'Access restricted.';
            return;
        }

        showMessage(
            `Welcome, ${admin.full_name}. Enquiry management access granted.`,
            'success'
        );

        await loadEnquiries();
    } catch (error) {
        console.error('Enquiry initialization error:', error);
        showMessage('Unable to initialize the enquiries page.', 'error');
    }
}

async function loadEnquiries() {
    enquiryList.textContent = 'Loading visitor enquiries...';

    try {
        const { data, error } = await supabase
            .from('public_enquiries')
            .select('id, name, email, phone, message, status, created_at')
            .order('created_at', { ascending: false });

        if (error) throw error;

        enquiryList.replaceChildren();

        if (!data || data.length === 0) {
            enquiryList.textContent = 'No visitor enquiries have been received yet.';
            return;
        }

        data.forEach(enquiry => {
            const card = document.createElement('article');
            card.className = 'dashboard-card';

            const heading = createElement('h2', enquiry.name);

            const status = createElement(
                'p',
                `Status: ${enquiry.status}`
            );

            const date = createElement(
                'p',
                `Submitted: ${new Date(enquiry.created_at).toLocaleString()}`
            );

            const button = createElement(
                'button',
                'View Enquiry Details',
                'dashboard-action'
            );

            button.type = 'button';

            button.addEventListener('click', () => {
                showEnquiryDetails(enquiry);
            });

            card.append(heading, status, date, button);
            enquiryList.appendChild(card);
        });
    } catch (error) {
        console.error('Loading enquiries error:', error);
        enquiryList.textContent = 'Unable to load visitor enquiries.';
        showMessage(error.message, 'error');
    }
}

function showEnquiryDetails(enquiry) {
    selectedEnquiry = enquiry;

    enquiryDetails.replaceChildren();

    const panel = document.createElement('article');
    panel.className = 'revision-details-panel';

    const heading = createElement(
        'h3',
        'Visitor Enquiry Details',
        'revision-details-title'
    );

    const fields = [
        ['Name', enquiry.name],
        ['Email', enquiry.email],
        ['Phone', enquiry.phone],
        ['Submitted', new Date(enquiry.created_at).toLocaleString()],
        ['Message', enquiry.message]
    ];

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

        if (label === 'Email') {
            const link = document.createElement('a');
            link.href = `mailto:${enquiry.email}`;
            link.textContent = enquiry.email;
            definition.replaceChildren(link);
        }

        if (label === 'Phone') {
            const link = document.createElement('a');
            link.href = `tel:${enquiry.phone.replace(/[^\d+]/g, '')}`;
            link.textContent = enquiry.phone;
            definition.replaceChildren(link);
        }

        item.append(term, definition);
        information.appendChild(item);
    });

    const statusHeading = createElement(
        'h4',
        'Update Enquiry Status',
        'revision-section-title'
    );

    const statusControls = document.createElement('div');
    statusControls.className = 'enquiry-status-controls';

    const statusSelect = document.createElement('select');
    statusSelect.className = 'enquiry-status-select';
    statusSelect.id = 'enquiryStatusSelect';
    statusSelect.setAttribute('aria-label', 'Enquiry status');

    ['New', 'In Progress', 'Resolved'].forEach(status => {
        const option = document.createElement('option');
        option.value = status;
        option.textContent = status;
        option.selected = status === enquiry.status;
        statusSelect.appendChild(option);
    });

    const updateButton = createElement(
        'button',
        'Update Status',
        'enquiry-status-button'
    );

    updateButton.type = 'button';

    updateButton.addEventListener('click', () => {
        updateEnquiryStatus(
            enquiry.id,
            statusSelect.value,
            updateButton
        );
    });

    statusControls.append(statusSelect, updateButton);

    panel.append(
        heading,
        information,
        statusHeading,
        statusControls
    );

    enquiryDetails.appendChild(panel);
}

async function updateEnquiryStatus(id, newStatus, button) {
    const confirmed = window.confirm(
        `Are you sure you want to change this enquiry status to "${newStatus}"?`
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Updating...';

    try {
        const { error } = await supabase
            .from('public_enquiries')
            .update({ status: newStatus })
            .eq('id', id);

        if (error) throw error;

        showMessage('Enquiry status updated successfully.', 'success');

        await loadEnquiries();

        const { data, error: fetchError } = await supabase
            .from('public_enquiries')
            .select('id, name, email, phone, message, status, created_at')
            .eq('id', id)
            .single();

        if (fetchError) throw fetchError;

        showEnquiryDetails(data);
    } catch (error) {
        console.error('Status update error:', error);
        showMessage(error.message, 'error');

        button.disabled = false;
        button.textContent = 'Update Status';
    }
}

initializeEnquiriesPage();
