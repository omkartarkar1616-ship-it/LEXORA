import { supabase } from './database.js';

const chatWidget = document.createElement('div');
chatWidget.className = 'chat-widget';

chatWidget.innerHTML = `
    <div class="chat-window" id="lexoraChatWindow">
        <div class="chat-header">
            <h3>LEXORA Enquiry Desk</h3>
            <p>General website enquiries</p>
        </div>

        <div class="chat-body">
            <div class="chat-welcome">
                Hello! Welcome to LEXORA.
                Have a general question about the website?
                Submit your enquiry below and the office can follow up.
                Please note that this chatbox does not provide legal advice.
            </div>

            <form class="chat-form" id="lexoraEnquiryForm">
                <input
                    type="text"
                    id="enquiryName"
                    placeholder="Your Full Name"
                    maxlength="100"
                    autocomplete="name"
                    required
                >

                <input
                    type="email"
                    id="enquiryEmail"
                    placeholder="Your Email Address"
                    maxlength="254"
                    autocomplete="email"
                    required
                >

                <input
                    type="tel"
                    id="enquiryPhone"
                    placeholder="Your Mobile Number"
                    maxlength="20"
                    autocomplete="tel"
                    required
                >

                <textarea
                    id="enquiryMessage"
                    placeholder="Type your question or enquiry..."
                    maxlength="2000"
                    required
                ></textarea>

                <div class="chat-privacy-notice">
                    <p>
                        <strong>Privacy Notice:</strong>
                        Your name, email and mobile number will be collected
                        to respond to your enquiry.
                    </p>

                    <p>
                        Please do not share confidential case details or upload
                        sensitive legal documents through this form.
                    </p>

                    <label>
                        <input type="checkbox" id="enquiryConsent" required>
                        I agree to the collection and use of my information
                        for responding to this enquiry.
                    </label>
                </div>

                <input
                    type="text"
                    id="websiteField"
                    name="website"
                    autocomplete="off"
                    tabindex="-1"
                    aria-hidden="true"
                    style="position:absolute;left:-9999px;">

                <button type="submit" class="chat-submit" id="enquirySubmit">
                    Submit Enquiry
                </button>
            </form>

            <div
                class="chat-status"
                id="enquiryStatus"
                role="status"
                aria-live="polite"
            ></div>
        </div>
    </div>

    <button
        type="button"
        class="chat-toggle"
        id="lexoraChatToggle"
        aria-label="Open enquiry chat"
        aria-expanded="false"
        aria-controls="lexoraChatWindow"
    >
        <svg
            class="chat-toggle-icon chat-toggle-open"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
        >
            <path
                fill="currentColor"
                d="M12 3.5c-4.694 0-8.5 3.36-8.5 7.5 0 1.68.62 3.23 1.67 4.48L4 19.5l4.38-1.76c1.09.49 2.32.76 3.62.76 4.69 0 8.5-3.36 8.5-7.5S16.69 3.5 12 3.5Z"
            />
            <circle cx="8.5" cy="11.5" r="0.9" fill="#172554" />
            <circle cx="12" cy="11.5" r="0.9" fill="#172554" />
            <circle cx="15.5" cy="11.5" r="0.9" fill="#172554" />
        </svg>
        <svg
            class="chat-toggle-icon chat-toggle-close"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
        >
            <path
                d="M6 6l12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
            />
        </svg>
    </button>
`;

document.body.appendChild(chatWidget);

const chatToggle = document.getElementById('lexoraChatToggle');
const chatWindow = document.getElementById('lexoraChatWindow');
const enquiryForm = document.getElementById('lexoraEnquiryForm');
const submitButton = document.getElementById('enquirySubmit');
const statusMessage = document.getElementById('enquiryStatus');

chatToggle.addEventListener('click', () => {
    const isOpen = chatWindow.classList.toggle('active');

    chatToggle.setAttribute('aria-expanded', String(isOpen));
    chatToggle.setAttribute(
        'aria-label',
        isOpen ? 'Close enquiry chat' : 'Open enquiry chat'
    );
});

enquiryForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    statusMessage.textContent = '';
    statusMessage.className = 'chat-status';

    const name = document.getElementById('enquiryName').value.trim();
    const email = document.getElementById('enquiryEmail').value.trim();
    const phone = document.getElementById('enquiryPhone').value.trim();
    const message = document.getElementById('enquiryMessage').value.trim();
    const consent = document.getElementById('enquiryConsent').checked;
    const website = document.getElementById('websiteField').value.trim();

    if (website) {
        statusMessage.textContent = 'Unable to submit your enquiry.';
        statusMessage.classList.add('error');
        return;
    }

    if (!consent) {
        statusMessage.textContent =
            'Please agree to the privacy notice before submitting.';
        statusMessage.classList.add('error');
        return;
    }

    if (
        name.length < 2 ||
        email.length < 5 ||
        phone.length < 7 ||
        message.length < 5
    ) {
        statusMessage.textContent =
            'Please enter valid details in all fields.';
        statusMessage.classList.add('error');
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    try {
        const { error } = await supabase
            .from('public_enquiries')
            .insert({
                name,
                email,
                phone,
                message,
                consent_at: new Date().toISOString(),
                consent_version: '2026-12-01'
            });

        if (error) throw error;

        statusMessage.textContent =
            'Thank you! Your enquiry has been submitted successfully.';
        statusMessage.classList.add('success');
        enquiryForm.reset();
    } catch (error) {
        console.error('Enquiry submission error:', error);

        statusMessage.textContent =
            'Unable to submit your enquiry. Please try again later or contact us directly.';
        statusMessage.classList.add('error');
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Submit Enquiry';
    }
});
