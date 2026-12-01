import { supabase } from './database.js';

const contactContainer = document.getElementById('publicContact');

async function loadPublicContact() {
    if (!contactContainer) return;

    contactContainer.textContent = 'Loading contact information...';

    try {
        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'advocate_profile')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            contactContainer.textContent =
                'Professional contact information is currently unavailable.';
            return;
        }

        const profile = data.content || {};

        const contactDetails = [
            ['Chamber Address', profile.chamberAddress, 'text'],
            ['Official Email', profile.officialEmail, 'email'],
            ['Phone Number', profile.phoneNumber, 'phone']
        ];

        contactContainer.replaceChildren();

        let hasDetails = false;

        contactDetails.forEach(([label, value, type]) => {
            if (!value || !value.trim()) return;

            hasDetails = true;

            const item = document.createElement('div');
            item.className = 'profile-detail';

            const heading = document.createElement('h3');
            heading.textContent = label;

            const paragraph = document.createElement('p');

            if (type === 'email') {
                const emailLink = document.createElement('a');
                emailLink.href = `mailto:${value.trim()}`;
                emailLink.textContent = value.trim();
                paragraph.appendChild(emailLink);
            } else if (type === 'phone') {
                const phoneLink = document.createElement('a');
                const phoneNumber = value.trim();

                phoneLink.href = `tel:${phoneNumber.replace(/[^\d+]/g, '')}`;
                phoneLink.textContent = phoneNumber;

                paragraph.appendChild(phoneLink);
            } else {
                paragraph.textContent = value;
            }

            item.append(heading, paragraph);
            contactContainer.appendChild(item);
        });

        if (!hasDetails) {
            contactContainer.textContent =
                'Professional contact information is currently unavailable.';
        }
    } catch (error) {
        console.error('Public contact loading error:', error);

        contactContainer.textContent =
            'Unable to load contact information at this time.';
    }
}

loadPublicContact();